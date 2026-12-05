/**
 * Amazon Order Sync Engine
 *
 * Ingests orders from Amazon SP-API, resolves SKUs against internal catalog,
 * upserts customer records, creates local orders, and decrements warehouse stock.
 */

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { addresses, customers, events, inventory, orders } from "@/db/schema";
import { PRODUCTS, formatSkuCode, type Sku } from "@/lib/products";
import {
  getAmazonOrderItems,
  getAmazonOrders,
  type FetchOrdersOptions,
} from "./sp-api";
import type { AmazonOrder, AmazonOrderItem } from "./types";

export const AMAZON_SITE_ID = "prc";

/**
 * Normalizes phone numbers for database unique constraint.
 */
function normalizePhone(rawPhone?: string, fallbackId = ""): string {
  if (!rawPhone) {
    // Unique deterministic placeholder phone for Amazon orders when phone is masked/missing
    return `99000${fallbackId.replace(/[^0-9]/g, "").slice(-5).padStart(5, "0")}`;
  }
  const digits = rawPhone.replace(/[^0-9]/g, "");
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits.padEnd(10, "0");
}

export interface ResolvedSku {
  skuId: string;
  variantSlug: string;
  name: string;
  image: string;
  product?: Sku;
}

/**
 * Resolves an Amazon SellerSKU (e.g. "PRC-64-002-YLW") to an internal product variant.
 */
export function resolveAmazonSku(sellerSku: string, itemTitle?: string): ResolvedSku {
  const cleanSku = sellerSku.trim().toUpperCase();

  for (const p of PRODUCTS) {
    // 1. Direct match on parent SKU code (e.g. "PRC-64-002" or "PRC-16-001")
    if (p.skuCode.toUpperCase() === cleanSku) {
      const defaultColor = p.colors?.[0]?.slug ?? "";
      const defaultImg = p.heroImage || p.colors?.[0]?.image || "";
      return {
        skuId: p.id,
        variantSlug: defaultColor,
        name: p.name,
        image: defaultImg,
        product: p,
      };
    }

    // 2. Match on child variant SKU code (e.g. "PRC-64-002-YLW")
    if (p.colors && p.colors.length > 0) {
      for (const c of p.colors) {
        const formatted = formatSkuCode(p, c.slug).toUpperCase();
        if (formatted === cleanSku) {
          return {
            skuId: p.id,
            variantSlug: c.slug,
            name: `${p.name} - ${c.name}`,
            image: c.image || p.heroImage,
            product: p,
          };
        }
      }
    }
  }

  // Fallback for unknown / unmapped SKUs
  return {
    skuId: cleanSku.toLowerCase(),
    variantSlug: "",
    name: itemTitle || `Amazon Item (${cleanSku})`,
    image: "/products/placeholder.webp",
  };
}

export interface SyncResult {
  synced: number;
  created: number;
  updated: number;
  skipped: number;
  errors: Array<{ amazonOrderId: string; error: string }>;
}

/**
 * Synchronize a single Amazon order into the database.
 */
export async function syncSingleAmazonOrder(
  order: AmazonOrder,
  itemsOverride?: AmazonOrderItem[]
): Promise<"created" | "updated" | "skipped"> {
  const internalOrderId = `AMZ-${order.AmazonOrderId}`;

  // Check if order already exists in our database
  const [existingOrder] = await db
    .select({
      id: orders.id,
      status: orders.status,
      paymentStatus: orders.paymentStatus,
    })
    .from(orders)
    .where(eq(orders.id, internalOrderId))
    .limit(1);

  // Map Amazon status to internal order status
  let mappedStatus: "PENDING" | "PAID" | "SHIPPED" | "CANCELLED" | "PENDING_COD_VERIFICATION" = "PAID";
  let mappedPaymentStatus: "PENDING" | "CAPTURED" | "FAILED" = "CAPTURED";
  const isCod = order.PaymentMethod === "COD";

  if (order.OrderStatus === "Canceled") {
    mappedStatus = "CANCELLED";
    mappedPaymentStatus = "FAILED";
  } else if (order.OrderStatus === "Shipped") {
    mappedStatus = "SHIPPED";
  } else if (order.OrderStatus === "Pending") {
    mappedStatus = "PENDING";
    mappedPaymentStatus = "PENDING";
  } else if (isCod && order.OrderStatus === "Unshipped") {
    mappedStatus = "PENDING_COD_VERIFICATION";
    mappedPaymentStatus = "PENDING";
  } else {
    mappedStatus = "PAID";
    mappedPaymentStatus = "CAPTURED";
  }

  // If already exists, update status if changed
  if (existingOrder) {
    if (existingOrder.status !== mappedStatus || existingOrder.paymentStatus !== mappedPaymentStatus) {
      await db
        .update(orders)
        .set({
          status: mappedStatus,
          paymentStatus: mappedPaymentStatus,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, internalOrderId));
      return "updated";
    }
    return "skipped";
  }

  // Fetch line items if not provided
  const rawItems = itemsOverride || (await getAmazonOrderItems(order.AmazonOrderId));

  if (!rawItems || rawItems.length === 0) {
    throw new Error(`No line items found for Amazon Order ${order.AmazonOrderId}`);
  }

  // Map line items to internal format
  const lineItems = rawItems.map((item) => {
    const resolved = resolveAmazonSku(item.SellerSKU, item.Title);
    const itemPriceInr = item.ItemPrice?.Amount ? Math.round(parseFloat(item.ItemPrice.Amount)) : 0;
    return {
      skuId: resolved.skuId,
      variantSlug: resolved.variantSlug,
      name: resolved.name,
      quantity: item.QuantityOrdered,
      priceInr: itemPriceInr,
      image: resolved.image,
      sellerSku: item.SellerSKU,
      asin: item.ASIN,
      orderItemId: item.OrderItemId,
    };
  });

  const parsedTotal = order.OrderTotal?.Amount
    ? Math.round(parseFloat(order.OrderTotal.Amount))
    : lineItems.reduce((acc, it) => acc + it.priceInr * it.quantity, 0);

  const customerName =
    order.ShippingAddress?.Name || order.BuyerInfo?.BuyerName || "Amazon Customer";
  const customerEmail =
    order.BuyerInfo?.BuyerEmail || `amazon-${order.AmazonOrderId}@marketplace.amazon.in`;
  const customerPhone = normalizePhone(order.ShippingAddress?.Phone, order.AmazonOrderId);

  // Execute database transaction
  await db.transaction(async (tx) => {
    // 1. Upsert Customer
    let [customerRow] = await tx
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.phone, customerPhone))
      .limit(1);

    if (!customerRow) {
      const [inserted] = await tx
        .insert(customers)
        .values({
          phone: customerPhone,
          name: customerName,
          email: customerEmail,
          firstSiteId: AMAZON_SITE_ID,
          totalOrders: 1,
          totalSpentInr: parsedTotal,
          notes: `Created via Amazon SP-API for Order ${order.AmazonOrderId}`,
        })
        .returning({ id: customers.id });
      customerRow = inserted;
    } else {
      await tx
        .update(customers)
        .set({
          totalOrders: sql`${customers.totalOrders} + 1`,
          totalSpentInr: sql`${customers.totalSpentInr} + ${parsedTotal}`,
          updatedAt: new Date(),
        })
        .where(eq(customers.id, customerRow.id));
    }

    // 2. Insert Address
    const line1 =
      order.ShippingAddress?.AddressLine1 ||
      order.ShippingAddress?.AddressLine2 ||
      "Amazon Customer Address";
    const line2 = order.ShippingAddress?.AddressLine2
      ? order.ShippingAddress.AddressLine3 || null
      : null;
    const city = order.ShippingAddress?.City || "Bengaluru";
    const state = order.ShippingAddress?.StateOrRegion || "Karnataka";
    const pincode = order.ShippingAddress?.PostalCode || "560001";

    await tx.insert(addresses).values({
      customerId: customerRow.id,
      fullName: customerName,
      phone: customerPhone,
      line1,
      line2,
      city,
      state,
      pincode,
    });

    // 3. Insert Order
    await tx.insert(orders).values({
      id: internalOrderId,
      siteId: AMAZON_SITE_ID,
      customerId: customerRow.id,
      items: lineItems,
      shippingAddress: {
        fullName: customerName,
        phone: customerPhone,
        email: customerEmail,
        line1,
        line2,
        city,
        state,
        pincode,
      },
      subtotalInr: parsedTotal,
      shippingInr: 0,
      codFeeInr: 0,
      discountInr: 0,
      totalInr: parsedTotal,
      paymentMethod: isCod ? "COD" : "UPI",
      status: mappedStatus,
      paymentStatus: mappedPaymentStatus,
      paidAt: mappedPaymentStatus === "CAPTURED" ? new Date(order.PurchaseDate) : null,
      placedAt: new Date(order.PurchaseDate),
      source: "amazon",
      createdVia: "ADMIN_MANUAL",
      idempotencyKey: `amazon:${order.AmazonOrderId}`,
      notes: `[Amazon Order ID]: ${order.AmazonOrderId} | SalesChannel: ${order.SalesChannel || "Amazon.in"} | EasyShip: ${order.EasyShipShipmentStatus || "N/A"}`,
    });

    // 4. Decrement Warehouse Inventory for mapped SKUs
    for (const item of lineItems) {
      if (item.skuId) {
        await tx
          .update(inventory)
          .set({
            stock: sql`GREATEST(0, ${inventory.stock} - ${item.quantity})`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(inventory.siteId, AMAZON_SITE_ID),
              eq(inventory.skuId, item.skuId),
              eq(inventory.variantSlug, item.variantSlug)
            )
          );
      }
    }

    // 5. Audit Event
    await tx.insert(events).values({
      siteId: AMAZON_SITE_ID,
      orderId: internalOrderId,
      type: "ORDER_CREATED",
      payload: {
        via: "AMAZON_SP_API",
        amazonOrderId: order.AmazonOrderId,
        orderStatus: order.OrderStatus,
        totalInr: parsedTotal,
        paymentMethod: order.PaymentMethod,
      },
    });
  });

  return "created";
}

/**
 * Sync recent Amazon orders within a date range or status set.
 */
export async function syncAmazonOrders(
  options: FetchOrdersOptions = {}
): Promise<SyncResult> {
  const result: SyncResult = {
    synced: 0,
    created: 0,
    updated: 0,
    skipped: 0,
    errors: [],
  };

  const { orders: amazonOrders } = await getAmazonOrders(options);

  for (const order of amazonOrders) {
    try {
      const outcome = await syncSingleAmazonOrder(order);
      result.synced++;
      if (outcome === "created") result.created++;
      else if (outcome === "updated") result.updated++;
      else if (outcome === "skipped") result.skipped++;
    } catch (err: any) {
      result.errors.push({
        amazonOrderId: order.AmazonOrderId,
        error: err.message || String(err),
      });
    }
  }

  return result;
}
