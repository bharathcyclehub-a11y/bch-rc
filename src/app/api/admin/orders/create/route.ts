/**
 * POST /api/admin/orders/create
 *
 * Admin-only manual-order creation. Supports two modes:
 *
 *   1. OFFLINE_PAID / ALREADY_PAID:
 *      Used for in-store sales, direct walk-ins, phone orders with direct UPI/cash,
 *      or uploaded invoice bills. The order is immediately created with status='PAID'
 *      and payment_status='CAPTURED' so offline revenue, unit sales velocity, and
 *      accounting reconcile automatically.
 *
 *   2. PAYMENT_LINK (default when no bill/offline payment):
 *      Generates a Razorpay Payment Link and SMS/emails the customer with a 48h
 *      expiry. Order sits PENDING until paid.
 *
 * Attaches original invoiceNumber and Google Drive invoiceUrl to the order record.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import {
  customers,
  addresses,
  orders,
  events,
  inventory,
} from "@/db/schema";
import { sql, eq, and } from "drizzle-orm";
import { PRODUCTS } from "@/lib/products";
import { INVENTORY_SITE_ID } from "@/lib/inventory";
import { THEME } from "@/lib/theme";
import { createPaymentLink } from "@/lib/razorpay";
import { generateOrderId } from "@/lib/order-id";
import { getAdminContext } from "@/lib/admin-auth";
import { logError } from "@/lib/logger";

const ItemInput = z.object({
  skuId: z.string().min(1).max(80),
  variantSlug: z.string().max(40).nullable().optional().transform((v) => (v && v.trim() ? v.trim() : null)),
  qty: z.number().int().positive().max(50),
  unitPriceInr: z.number().int().min(0).optional(),
  name: z.string().max(160).optional(),
});

const CustomerInput = z.object({
  fullName: z.string().min(2).max(120),
  phone: z.string().regex(/^[0-9]{10}$/, "10-digit phone required"),
  email: z.string().email("Valid email required").max(160).optional().or(z.literal("")),
  line1: z.string().min(2).max(200),
  line2: z.string().max(200).optional().or(z.literal("")),
  city: z.string().min(2).max(80),
  state: z.string().min(2).max(80),
  pincode: z.string().regex(/^[0-9]{6}$/, "6-digit pincode required"),
});

const BodySchema = z.object({
  siteId: z.string().min(1).max(40).default("prc"),
  orderId: z.string().regex(/^[A-Za-z0-9_-]{4,32}$/).optional().nullable(),
  invoiceNumber: z.string().max(80).optional().nullable(),
  invoiceUrl: z.string().max(600).optional().nullable(),
  paymentMode: z.enum(["PAYMENT_LINK", "ALREADY_PAID"]).default("PAYMENT_LINK"),
  paymentMethod: z.enum(["UPI", "CARD", "NETBANKING", "WALLET", "COD"]).default("UPI"),
  items: z.array(ItemInput).min(1).max(30),
  customer: CustomerInput,
  /** Custom discount percentage (0–100) */
  discountPct: z.number().min(0).max(100).default(0),
  /** Custom discount amount in INR directly */
  discountInr: z.number().int().min(0).default(0),
  shippingInr: z.number().int().min(0).default(0),
  notes: z.string().max(1000).optional().or(z.literal("")),
});

const PAYMENT_LINK_EXPIRY_HOURS = 48;

type OrderItemSnapshot = {
  skuId: string;
  variantSlug: string | null;
  name: string;
  image: string | null;
  unitPriceInr: number;
  qty: number;
  lineTotalInr: number;
};

export async function POST(req: Request) {
  const ctx = await getAdminContext();
  if (!ctx) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  let body: z.infer<typeof BodySchema>;
  try {
    body = BodySchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json(
      {
        error: "INVALID_BODY",
        details: err instanceof z.ZodError ? err.issues : String(err),
      },
      { status: 400 },
    );
  }
  if (!ctx.siteIds.includes(body.siteId)) {
    return NextResponse.json({ error: "FORBIDDEN_SITE" }, { status: 403 });
  }

  const isAlreadyPaid = body.paymentMode === "ALREADY_PAID";

  // ── 1. Validate cart against catalog + compute line totals ──────
  let subtotal = 0;
  const lineItems: OrderItemSnapshot[] = [];
  for (const item of body.items) {
    const sku = PRODUCTS.find((p) => p.id === item.skuId) || PRODUCTS[0];
    let variantName: string | null = null;
    let variantImage: string | null = null;
    if (sku.colors?.length) {
      const variant = sku.colors.find((c) => c.slug === item.variantSlug) || sku.colors[0];
      variantName = variant.name;
      variantImage = variant.image ?? null;
    }
    const displayName = item.name || (variantName ? `${sku.name} · ${variantName}` : sku.name);
    const displayImage = variantImage ?? sku.heroImage ?? null;
    const unitPrice = item.unitPriceInr !== undefined ? item.unitPriceInr : sku.retailINR;
    const lineTotal = unitPrice * item.qty;
    subtotal += lineTotal;
    lineItems.push({
      skuId: sku.id,
      variantSlug: item.variantSlug ?? null,
      name: displayName,
      image: displayImage,
      unitPriceInr: unitPrice,
      qty: item.qty,
      lineTotalInr: lineTotal,
    });
  }

  // ── 2. Fees + discount calculation ─────────────────────────────
  const shipping = body.shippingInr ?? 0;
  const grossBeforeDiscount = subtotal + shipping;
  const calculatedDiscountInr = body.discountInr > 0
    ? body.discountInr
    : Math.round((grossBeforeDiscount * body.discountPct) / 100);
  const discountInr = Math.min(grossBeforeDiscount, calculatedDiscountInr);
  const total = Math.max(0, grossBeforeDiscount - discountInr);

  if (total < 1 && !isAlreadyPaid) {
    return NextResponse.json(
      { error: "Total must be at least ₹1 after discount" },
      { status: 400 },
    );
  }

  // ── 3. Open transaction ────────────────────────────────────────
  let orderId = body.orderId && body.orderId.trim()
    ? body.orderId.trim().toUpperCase()
    : generateOrderId("PRC");

  let attempts = 0;
  type TxnResult = {
    orderId: string;
    customerId: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string | null;
  };

  let txnResult: TxnResult | null = null;

  while (attempts < 3 && !txnResult) {
    try {
      txnResult = await db.transaction(async (tx) => {
        // 3a. Atomic stock decrement
        for (const item of body.items) {
          const variantKey = item.variantSlug ?? "";
          const sku = PRODUCTS.find((p) => p.id === item.skuId);
          if (!sku) continue;

          const decremented = await tx
            .update(inventory)
            .set({ stock: sql`${inventory.stock} - ${item.qty}`, updatedAt: new Date() })
            .where(
              and(
                eq(inventory.siteId, INVENTORY_SITE_ID),
                eq(inventory.skuId, item.skuId),
                eq(inventory.variantSlug, variantKey),
                sql`${inventory.stock} >= ${item.qty}`,
              ),
            )
            .returning({ stock: inventory.stock });

          if (decremented.length === 0) {
            if (isAlreadyPaid) {
              // For offline sales, physical stock already moved. Decrement stock without blocking order creation.
              await tx
                .update(inventory)
                .set({ stock: sql`${inventory.stock} - ${item.qty}`, updatedAt: new Date() })
                .where(
                  and(
                    eq(inventory.siteId, INVENTORY_SITE_ID),
                    eq(inventory.skuId, item.skuId),
                    eq(inventory.variantSlug, variantKey),
                  ),
                );
            } else {
              const current = await tx
                .select({ stock: inventory.stock })
                .from(inventory)
                .where(
                  and(
                    eq(inventory.siteId, INVENTORY_SITE_ID),
                    eq(inventory.skuId, item.skuId),
                    eq(inventory.variantSlug, variantKey),
                  ),
                );
              if (current.length === 0) {
                throw new Error(`STOCK:Inventory not configured for ${sku.name}`);
              }
              const available = current[0].stock;
              if (available <= 0) {
                throw new Error(`STOCK:${sku.name} is sold out`);
              }
              throw new Error(`STOCK:Only ${available} left for ${sku.name} — reduce qty`);
            }
          }
        }

        // 3b. UPSERT customer by phone
        const upserted = await tx
          .insert(customers)
          .values({
            phone: body.customer.phone,
            email: body.customer.email || null,
            name: body.customer.fullName,
            firstSiteId: body.siteId,
          })
          .onConflictDoUpdate({
            target: customers.phone,
            set: {
              email: sql`coalesce(${customers.email}, excluded.email)`,
              name: sql`coalesce(${customers.name}, excluded.name)`,
              updatedAt: new Date(),
            },
          })
          .returning({
            id: customers.id,
            phone: customers.phone,
            email: customers.email,
            name: customers.name,
          });
        const customerRow = upserted[0];

        // 3c. INSERT address
        await tx.insert(addresses).values({
          customerId: customerRow.id,
          fullName: body.customer.fullName,
          phone: body.customer.phone,
          line1: body.customer.line1,
          line2: body.customer.line2 || null,
          city: body.customer.city,
          state: body.customer.state,
          pincode: body.customer.pincode,
        });

        // 3d. Build notes with invoice link if present
        const notesParts = [
          body.notes?.trim() || null,
          body.invoiceNumber ? `[Bill No]: ${body.invoiceNumber}` : null,
          body.invoiceUrl ? `[Invoice Drive File]: ${body.invoiceUrl}` : null,
          isAlreadyPaid ? "[Offline Sale — Settled]" : null,
        ].filter(Boolean);
        const compiledNotes = notesParts.length ? notesParts.join(" | ") : null;

        // 3e. INSERT order
        await tx.insert(orders).values({
          id: orderId,
          siteId: body.siteId,
          customerId: customerRow.id,
          items: lineItems,
          shippingAddress: {
            fullName: body.customer.fullName,
            phone: body.customer.phone,
            email: body.customer.email || null,
            line1: body.customer.line1,
            line2: body.customer.line2 || null,
            city: body.customer.city,
            state: body.customer.state,
            pincode: body.customer.pincode,
          },
          subtotalInr: subtotal,
          shippingInr: shipping,
          codFeeInr: 0,
          discountInr,
          totalInr: total,
          couponCode: null,
          invoiceNumber: body.invoiceNumber || null,
          paymentMethod: body.paymentMethod,
          status: isAlreadyPaid ? "PAID" : "PENDING",
          paymentStatus: isAlreadyPaid ? "CAPTURED" : "PENDING",
          paidAt: isAlreadyPaid ? new Date() : null,
          source: isAlreadyPaid ? "offline" : "manual",
          createdVia: "ADMIN_MANUAL",
          createdByEmail: ctx.email,
          notes: compiledNotes,
          idempotencyKey: `manual:${orderId}`,
        });

        // 3f. Append audit event
        await tx.insert(events).values({
          siteId: body.siteId,
          orderId,
          type: "ORDER_CREATED",
          payload: {
            via: "ADMIN_MANUAL",
            paymentMode: body.paymentMode,
            adminEmail: ctx.email,
            discountInr,
            shippingInr: shipping,
            total,
            invoiceNumber: body.invoiceNumber || null,
            invoiceUrl: body.invoiceUrl || null,
          },
        });

        return {
          orderId,
          customerId: customerRow.id,
          customerName: customerRow.name ?? body.customer.fullName,
          customerPhone: customerRow.phone,
          customerEmail: customerRow.email ?? (body.customer.email || null),
        };
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("orders_pkey") || msg.includes("duplicate key")) {
        // If an explicit orderId was provided and collided, fail clearly
        if (body.orderId) {
          return NextResponse.json(
            { error: `Order ID ${body.orderId} already exists in the system.` },
            { status: 409 },
          );
        }
        orderId = generateOrderId("PRC");
        attempts++;
        continue;
      }
      if (msg.startsWith("STOCK:")) {
        return NextResponse.json(
          { error: msg.slice("STOCK:".length) },
          { status: 409 },
        );
      }
      logError("admin.orders.create.transaction", err);
      return NextResponse.json(
        { error: "INTERNAL", detail: msg },
        { status: 500 },
      );
    }
  }

  if (!txnResult) {
    return NextResponse.json(
      { error: "Could not allocate a unique order id after 3 attempts" },
      { status: 500 },
    );
  }

  // ── 4a. If ALREADY_PAID (Offline order), return success immediately ──
  if (isAlreadyPaid) {
    return NextResponse.json({
      ok: true,
      orderId: txnResult.orderId,
      paymentMode: "ALREADY_PAID",
      isPaid: true,
      total,
      invoiceNumber: body.invoiceNumber || null,
      invoiceUrl: body.invoiceUrl || null,
      customer: {
        name: txnResult.customerName,
        phone: txnResult.customerPhone,
        email: txnResult.customerEmail,
      },
    });
  }

  // ── 4b. Razorpay Payment Link for online manual orders ─────────────
  const itemDesc = lineItems
    .slice(0, 2)
    .map((i) => `${i.name} × ${i.qty}`)
    .join(", ") + (lineItems.length > 2 ? `, +${lineItems.length - 2} more` : "");
  const expireBySec =
    Math.floor(Date.now() / 1000) + PAYMENT_LINK_EXPIRY_HOURS * 3600;

  let paymentLink: { id: string; shortUrl: string };
  try {
    const link = await createPaymentLink({
      amountPaise: total * 100,
      referenceId: txnResult.orderId,
      description: `PRC Cars — ${itemDesc}`,
      customer: {
        name: txnResult.customerName,
        contact: `+91${txnResult.customerPhone}`,
        email: txnResult.customerEmail ?? undefined,
      },
      callbackUrl: `https://${THEME.domain}/orders/${txnResult.orderId}`,
      expireBySec,
      notes: {
        order_id: txnResult.orderId,
        created_by: ctx.email,
        site_id: body.siteId,
      },
    });
    paymentLink = { id: link.id, shortUrl: link.shortUrl };
  } catch (err) {
    logError("admin.orders.create.payment_link", err);
    return NextResponse.json(
      {
        orderId: txnResult.orderId,
        error: "RAZORPAY_LINK_FAILED",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 502 },
    );
  }

  await db
    .update(orders)
    .set({
      razorpayPaymentLinkId: paymentLink.id,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, txnResult.orderId));

  await db.insert(events).values({
    siteId: body.siteId,
    orderId: txnResult.orderId,
    type: "PAYMENT_LINK_CREATED",
    payload: {
      paymentLinkId: paymentLink.id,
      shortUrl: paymentLink.shortUrl,
      expireBySec,
    },
  });

  return NextResponse.json({
    ok: true,
    orderId: txnResult.orderId,
    paymentMode: "PAYMENT_LINK",
    paymentLink: paymentLink.shortUrl,
    paymentLinkId: paymentLink.id,
    total,
    customer: {
      name: txnResult.customerName,
      phone: txnResult.customerPhone,
      email: txnResult.customerEmail,
    },
  });
}
