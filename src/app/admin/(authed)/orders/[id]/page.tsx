import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ChevronRight,
  FileText,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orders, customers, events, notificationsOutbox, coupons, orderPackingVideos } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-auth";
import { bucketOfStatus, PAID_STATUSES, VALID_ORDER_STATUSES } from "@/lib/order-status";
import { formatINR, formatIST } from "@/lib/utils";
import { OrderStatusBadge } from "@/components/admin/Badge";
import { AdminBackLink } from "@/components/admin/AdminNav";
import { OFFERS, bundleDiscountInr, bundleTierLabel } from "@/lib/config";
import { orderConfirmationWaLink } from "@/lib/wa";
import { courierBookingRef } from "@/lib/couriers";
import { readRoutingState } from "@/lib/couriers/routing-state";
import { ShipButton } from "./ShipButton";
import OrderActions from "./OrderActions";
import CodVerifyActions from "./CodVerifyActions";
import FulfillmentPanel from "./FulfillmentPanel";
import { OrderShippingCard } from "./TrackingPanel";
import { CourierPanel } from "./CourierPanel";
import {
  CopyTextButton,
  HeaderCancelDisclosure,
  ManualTrackingDisclosure,
  RefundOrderButton,
} from "./OrderQuickWidgets";
import type { FulfillmentTarget } from "./actions";

/** Forward-only fulfilment targets still available from the current status. */
const FULFILLMENT_RANK: Record<string, number> = {
  PAID: 1,
  PACKED: 2,
  SHIPPED: 3,
  DELIVERED: 4,
};
const ALL_TARGETS: { target: FulfillmentTarget; rank: number }[] = [
  { target: "PACKED", rank: 2 },
  { target: "SHIPPED", rank: 3 },
  { target: "DELIVERED", rank: 4 },
];
const CANCELLABLE_STATUSES = [
  "PENDING",
  "PENDING_COD_VERIFICATION",
  "PAID",
  "PACKED",
];

type OrderItem = {
  skuId: string;
  variantSlug: string | null;
  name: string;
  image: string | null;
  unitPriceInr: number;
  qty: number;
  lineTotalInr: number;
};

export default async function AdminOrderDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireAdmin();
  const { id } = await params;

  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  if (!order || !ctx.siteIds.includes(order.siteId)) notFound();

  const [customer, customerOrderRows, orderEvents, packingVideos, notifs, couponRow] =
    await Promise.all([
      db
        .select()
        .from(customers)
        .where(eq(customers.id, order.customerId))
        .then((r) => r[0]),
      db
        .select({ status: orders.status, totalInr: orders.totalInr })
        .from(orders)
        .where(and(eq(orders.customerId, order.customerId), inArray(orders.siteId, ctx.siteIds))),
      db
        .select()
        .from(events)
        .where(eq(events.orderId, id))
        .orderBy(desc(events.createdAt)),
      db
        .select()
        .from(orderPackingVideos)
        .where(eq(orderPackingVideos.orderId, id))
        .orderBy(asc(orderPackingVideos.createdAt))
        .catch(() => []),
      db
        .select({
          template: notificationsOutbox.template,
          channel: notificationsOutbox.channel,
          deliveryStatus: notificationsOutbox.deliveryStatus,
          sentAt: notificationsOutbox.sentAt,
        })
        .from(notificationsOutbox)
        .where(eq(notificationsOutbox.orderId, id))
        .orderBy(desc(notificationsOutbox.createdAt)),
      order.couponCode
        ? db
            .select({ constraintSkuId: coupons.constraintSkuId })
            .from(coupons)
            .where(eq(coupons.code, order.couponCode))
            .then((r) => r[0])
        : Promise.resolve(undefined),
    ]);

  const validSet = new Set<string>(VALID_ORDER_STATUSES);
  const paidSet = new Set<string>(PAID_STATUSES);
  const liveCustomerOrders = customerOrderRows.filter((o) => validSet.has(o.status)).length;

  const driveInvoiceUrl = order.notes?.match(/https:\/\/drive\.google\.com\/[^\s|]+/)?.[0] ?? null;
  const liveCustomerLtv = customerOrderRows
    .filter((o) => paidSet.has(o.status))
    .reduce((sum, o) => sum + o.totalInr, 0);

  const isBargainOrder = couponRow?.constraintSkuId != null;
  const items = order.items as OrderItem[];
  const totalUnits = items.reduce((n, i) => n + i.qty, 0);
  const addr = (order.shippingAddress ?? {}) as Record<string, string>;
  const bookingRef = courierBookingRef(order);

  const currentRank = FULFILLMENT_RANK[order.status] ?? 0;
  const nextTargets: FulfillmentTarget[] =
    currentRank > 0
      ? ALL_TARGETS.filter((t) => t.rank > currentRank).map((t) => t.target)
      : [];
  const canCancel = CANCELLABLE_STATUSES.includes(order.status);
  const isCodPending = order.status === "PENDING_COD_VERIFICATION";
  const terminal =
    order.status === "CANCELLED" ||
    order.status === "REFUNDED" ||
    !!order.cancelledAt;

  const notifBounced = notifs.some(
    (n) => n.deliveryStatus === "bounced" || n.deliveryStatus === "complained",
  );

  const canRefund =
    !!order.razorpayPaymentId &&
    order.paymentStatus !== "REFUNDED" &&
    order.status !== "REFUNDED";
  const onlineCapturedInr =
    order.paymentMethod === "COD" && order.confirmationFeeInr > 0
      ? order.confirmationFeeInr
      : order.totalInr;

  const orderBucket = bucketOfStatus(order.status);
  const fallbackOrdersHref =
    orderBucket === "failed"
      ? "/admin/orders?view=failed"
      : orderBucket === "pending"
        ? "/admin/orders?view=pending"
        : "/admin/orders";
  const fallbackOrdersLabel =
    orderBucket === "failed"
      ? "Failed orders"
      : orderBucket === "pending"
        ? "Pending orders"
        : "Orders";

  // Smart payment summary pill
  const paymentSummaryText = (() => {
    if (order.paymentMethod === "COD" && order.confirmationFeeInr > 0) {
      const dueInr = Math.max(0, order.totalInr - order.confirmationFeeInr);
      return order.paymentStatus === "CAPTURED"
        ? `COD · ${formatINR(order.confirmationFeeInr)} Paid / ${formatINR(dueInr)} Due`
        : `COD · ${order.paymentStatus} · ${formatINR(order.totalInr)}`;
    }
    if (order.paymentMethod === "COD") {
      return order.status === "DELIVERED"
        ? `COD · ${formatINR(order.totalInr)} Collected`
        : `COD · ${formatINR(order.totalInr)} Due`;
    }
    return `${order.paymentMethod} · ${order.paymentStatus === "CAPTURED" ? "Paid" : order.paymentStatus}`;
  })();

  const canShowShipButton =
    (order.status === "PAID" || (order.status === "PACKED" && !order.awbCode)) &&
    !readRoutingState(order.courierRouting).held;

  // Customer contact helpers
  const displayCustomerName = customer?.name ?? addr.fullName ?? "Customer";
  const displayPhone = customer?.phone ?? addr.phone ?? "";
  const rawPhoneDigits = displayPhone.replace(/\D/g, "");
  const cleanWaPhone =
    rawPhoneDigits.length === 10
      ? `91${rawPhoneDigits}`
      : rawPhoneDigits.length >= 11
        ? rawPhoneDigits
        : "";
  const directWaHref = cleanWaPhone ? `https://wa.me/${cleanWaPhone}` : null;
  const confirmWaHref = orderConfirmationWaLink(order, displayPhone, displayCustomerName);
  const initials = getInitials(displayCustomerName);
  const copyAddressText = [
    addr.fullName,
    addr.line1,
    addr.line2,
    [addr.city, addr.state, addr.pincode].filter(Boolean).join(", "),
    addr.phone ? `Phone: ${addr.phone}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  // Pre-build Courier & Activity tabs for the unified Shipping & Live Tracking card
  const courierTabNode = (
    <CourierPanel
      order={order}
      embedded
      manualTrackingSlot={
        <ManualTrackingDisclosure
          orderId={order.id}
          awbCode={order.awbCode}
          courierName={order.courierName}
          trackingUrl={order.trackingUrl}
        />
      }
    />
  );

  const activityTabNode = (
    <div className="space-y-4">
      {notifs.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-admin-muted">
            Customer Notifications
          </div>
          <ul className="divide-y divide-admin-line rounded-xl border border-admin-line bg-admin-subtle/40 px-3.5">
            {notifs.map((n, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2 text-xs sm:text-[13px]">
                <span className="text-brand-ink">
                  {n.template}{" "}
                  <span className="font-mono text-[11px] uppercase text-admin-muted">
                    · {n.channel}
                  </span>
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {n.sentAt && (
                    <span className="hidden sm:inline font-mono text-[11px] text-admin-muted tabular-nums">
                      {formatIST(n.sentAt)}
                    </span>
                  )}
                  <DeliveryBadge status={n.deliveryStatus} />
                </div>
              </li>
            ))}
          </ul>
          {notifBounced && (
            <p className="rounded-lg bg-tone-neg-bg border border-red-200 px-3 py-2 text-xs text-tone-neg font-medium">
              A confirmation message bounced or failed delivery — please follow up via WhatsApp or phone.
            </p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-admin-muted">
          Audit &amp; Event Log ({orderEvents.length})
        </div>
        {orderEvents.length === 0 ? (
          <p className="text-xs text-admin-muted">No order events recorded yet.</p>
        ) : (
          <ul className="space-y-2 text-xs">
            {orderEvents.map((e) => (
              <li
                key={e.id}
                className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-3 rounded-lg border border-admin-line bg-admin-subtle/35 px-3 py-2"
              >
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-ink shrink-0">
                    {e.type}
                  </span>
                  <span className="text-admin-muted truncate">
                    {summarizeEventPayload(e.payload)}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-admin-muted tabular-nums shrink-0">
                  {formatIST(e.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. COMPACT STITCH HEADER BAR */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <AdminBackLink
            fallbackHref={fallbackOrdersHref}
            fallbackLabel={fallbackOrdersLabel}
            className="mb-0"
          />
          <span className="font-mono text-xs text-admin-muted">
            Placed {formatIST(order.placedAt)}
            <span className="hidden sm:inline"> · Site: {order.siteId}</span>
          </span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 min-w-0">
            <h1 className="font-mono text-xl sm:text-2xl font-bold tracking-tight text-brand-ink break-all">
              {order.id}
            </h1>
            <OrderStatusBadge status={order.status} />
            <span className="inline-flex items-center rounded-full bg-admin-subtle border border-admin-line px-2.5 py-0.5 font-mono text-[11px] font-medium text-brand-ink">
              {paymentSummaryText}
            </span>

            {/* Inline Horizontal Stepper Pill */}
            <InlineStepperPill order={order} terminal={terminal} />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {driveInvoiceUrl && (
              <a
                href={driveInvoiceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100/70 px-3 py-1.5 text-xs font-semibold text-indigo-900 transition-colors"
              >
                <FileText size={13} aria-hidden />
                Original Bill (Drive) ↗
              </a>
            )}
            <Link
              href={`/admin/orders/${order.id}/invoice`}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1.5 rounded-lg border border-admin-line bg-white hover:border-brand-ink px-3 py-1.5 text-xs font-semibold text-brand-ink transition-colors"
            >
              <FileText size={13} aria-hidden />
              Print invoice
            </Link>
            {canCancel && <HeaderCancelDisclosure orderId={order.id} />}
          </div>
        </div>
      </div>

      {/* Conditional COD Verification Top Banner */}
      {isCodPending && <CodVerifyActions orderId={order.id} />}

      {/* 2. 12-COLUMN WORKSPACE (Left Primary 8 cols / Right Sticky Rail 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* ── LEFT PRIMARY COLUMN ── */}
        <div className="lg:col-span-8 space-y-4 sm:space-y-5 min-w-0">
          {/* CARD 1: Order Summary & Payment */}
          <section className="rounded-xl border border-admin-line bg-white p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold leading-5 text-brand-ink">
                Order Summary &amp; Payment
              </h2>
              <span className="font-mono text-xs text-admin-muted">
                {totalUnits} item{totalUnits === 1 ? "" : "s"}
              </span>
            </div>

            {/* Line Items */}
            <ul className="space-y-2">
              {items.map((item, idx) => (
                <li
                  key={`${item.skuId}-${item.variantSlug ?? "default"}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-admin-subtle/65 border border-admin-line/80 p-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.image && (
                      <div className="relative w-[52px] h-[52px] shrink-0 rounded-lg overflow-hidden border border-admin-line bg-white">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="52px"
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-medium text-brand-ink text-sm truncate">
                        {item.name}
                      </div>
                      <div className="font-mono text-xs text-admin-muted mt-0.5 truncate">
                        {item.skuId}
                        {item.variantSlug ? ` · ${item.variantSlug}` : ""} · Qty {item.qty} ×{" "}
                        {formatINR(item.unitPriceInr)}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-semibold text-brand-ink tabular-nums shrink-0">
                    {formatINR(item.lineTotalInr)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Financial Breakdown */}
            <div className="space-y-1.5 pt-1 text-[13px] text-brand-ink">
              <Row label="Subtotal" value={formatINR(order.subtotalInr)} />
              <Row
                label="Shipping"
                value={order.shippingInr === 0 ? "FREE" : formatINR(order.shippingInr)}
                green={order.shippingInr === 0}
              />
              {order.codFeeInr > 0 && <Row label="COD Fee" value={formatINR(order.codFeeInr)} />}
              {order.discountInr > 0 &&
                (() => {
                  const prepaidBonus = isBargainOrder
                    ? 0
                    : order.paymentMethod !== "COD"
                      ? OFFERS.prepaidDiscountINR
                      : 0;
                  const bundleBonus = isBargainOrder
                    ? 0
                    : bundleDiscountInr(totalUnits, order.subtotalInr);
                  const bundleName = bundleTierLabel(totalUnits);
                  const couponBonus = Math.max(0, order.discountInr - prepaidBonus - bundleBonus);
                  return (
                    <>
                      {bundleBonus > 0 && (
                        <Row
                          label={`Bundle offer${bundleName ? ` (${bundleName})` : ""}`}
                          value={`-${formatINR(bundleBonus)}`}
                          green
                        />
                      )}
                      {prepaidBonus > 0 && (
                        <Row
                          label="Prepaid (pay-online) discount"
                          value={`-${formatINR(prepaidBonus)}`}
                          green
                        />
                      )}
                      {couponBonus > 0 && (
                        <Row
                          label={
                            order.couponCode
                              ? `Coupon (${order.couponCode})${isBargainOrder ? " · negotiated price" : ""}`
                              : "Coupon"
                          }
                          value={`-${formatINR(couponBonus)}`}
                          green
                        />
                      )}
                    </>
                  );
                })()}

              <div className="flex items-center justify-between rounded-lg bg-admin-subtle/80 px-3.5 py-2.5 mt-2">
                <span className="text-sm font-semibold text-brand-ink">Total</span>
                <span className="font-mono text-base font-bold text-brand-ink tabular-nums">
                  {formatINR(order.totalInr)}
                </span>
              </div>
            </div>

            {/* Inline COD Split Pills */}
            {order.paymentMethod === "COD" && order.confirmationFeeInr > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-medium border ${
                    order.paymentStatus === "CAPTURED"
                      ? "bg-tone-pos-bg text-tone-pos border-emerald-200/80"
                      : "bg-admin-subtle text-brand-ink-soft border-admin-line"
                  }`}
                >
                  Paid online: {formatINR(order.confirmationFeeInr)}
                  {order.paymentStatus === "CAPTURED" ? " ✓" : ` (${order.paymentStatus})`}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-tone-warn-bg text-tone-warn border border-amber-200/80 px-3 py-1 font-mono text-xs font-semibold">
                  Collect on delivery: {formatINR(order.totalInr - order.confirmationFeeInr)}
                </span>
              </div>
            )}

            {/* Offline Bill Proof & Notes */}
            {(order.invoiceNumber || order.notes) && (
              <div className="rounded-xl border border-admin-line bg-admin-subtle/50 p-3 space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2 font-medium text-brand-ink">
                  <div className="flex items-center gap-1.5">
                    <FileText size={13} className="text-admin-muted" />
                    <span>
                      {order.invoiceNumber ? `Bill #${order.invoiceNumber}` : "Order Notes & Bill Proof"}
                      {order.source === "offline" ? " · Offline Sale" : ""}
                    </span>
                  </div>
                  {driveInvoiceUrl && (
                    <a
                      href={driveInvoiceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:text-indigo-800 font-semibold underline"
                    >
                      View in Drive ↗
                    </a>
                  )}
                </div>
                {order.notes && (
                  <p className="text-admin-muted text-[11px] leading-relaxed break-words">
                    {order.notes}
                  </p>
                )}
              </div>
            )}

            {/* Progressive Disclosure: Payment Gateway References + Refund */}
            <details className="group pt-0.5">
              <summary className="inline-flex items-center gap-1.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-xs font-medium text-admin-muted hover:text-brand-ink select-none">
                <ChevronRight
                  size={14}
                  aria-hidden
                  className="shrink-0 transition-transform duration-150 group-open:rotate-90"
                />
                <span>Payment gateway references</span>
              </summary>
              <div className="mt-2.5 rounded-xl bg-admin-subtle/65 border border-admin-line p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-xs">
                  <Field label="Method" value={order.paymentMethod} />
                  <Field label="Status" value={order.paymentStatus} />
                  <Field label="Razorpay Order" value={order.razorpayOrderId} mono />
                  <Field label="Payment ID" value={order.razorpayPaymentId} mono />
                </dl>
                {canRefund && (
                  <RefundOrderButton
                    orderId={order.id}
                    refundAmountLabel={formatINR(onlineCapturedInr)}
                  />
                )}
              </div>
            </details>
          </section>

          {/* CARD 2: Fulfilment & QC Packing Proof */}
          <FulfillmentPanel
            orderId={order.id}
            nextTargets={nextTargets}
            initialVideos={packingVideos}
            customerPhone={displayPhone || null}
            customerName={displayCustomerName}
            shipAction={
              canShowShipButton ? (
                <ShipButton orderId={order.id} hasShipment={!!bookingRef} />
              ) : undefined
            }
          />

          {/* CARD 3: Unified Shipping, Courier & Activity Tabs */}
          <OrderShippingCard
            order={order}
            courierTab={courierTabNode}
            activityTab={activityTabNode}
            activityCount={notifs.length + orderEvents.length}
            hasBouncedNotif={notifBounced}
          />
        </div>

        {/* ── RIGHT STICKY RAIL ── */}
        <aside className="lg:col-span-4 lg:sticky lg:top-[4.5rem] space-y-4 sm:space-y-5 min-w-0">
          {/* CARD 4: Customer & Delivery Address */}
          <section className="rounded-xl border border-admin-line bg-white p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-3 min-w-0">
              <div
                aria-hidden
                className="w-10 h-10 rounded-full bg-admin-subtle border border-admin-line flex items-center justify-center font-semibold text-sm text-brand-ink shrink-0"
              >
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-brand-ink text-sm truncate">
                  {displayCustomerName}
                </div>
                {customer ? (
                  <Link
                    href={`/admin/customers/${customer.id}`}
                    className="block font-mono text-xs text-brand-red hover:underline truncate mt-0.5"
                  >
                    {liveCustomerOrders} order{liveCustomerOrders === 1 ? "" : "s"} ·{" "}
                    {formatINR(liveCustomerLtv)} lifetime →
                  </Link>
                ) : (
                  <span className="block text-xs text-admin-muted">{displayPhone}</span>
                )}
                {customer?.email && (
                  <div className="text-xs text-admin-muted truncate mt-0.5">
                    {customer.email}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Contact Action Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {displayPhone && (
                <a
                  href={`tel:${displayPhone}`}
                  className="inline-flex items-center gap-1 rounded-full bg-admin-subtle border border-admin-line hover:border-brand-ink px-3 py-1 text-xs font-medium text-brand-ink transition-colors"
                >
                  <Phone size={12} aria-hidden />
                  Call
                </a>
              )}
              {directWaHref && (
                <a
                  href={directWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-tone-pos-bg border border-emerald-200/80 hover:opacity-90 px-3 py-1 text-xs font-semibold text-tone-pos transition-opacity"
                >
                  <MessageCircle size={12} aria-hidden />
                  WhatsApp
                </a>
              )}
              {confirmWaHref && (
                <a
                  href={confirmWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-admin-subtle border border-admin-line hover:border-brand-ink px-3 py-1 text-xs font-medium text-brand-ink transition-colors"
                >
                  <Send size={11} aria-hidden />
                  Send Confirmation
                </a>
              )}
            </div>

            {/* SHIP TO Address Sub-box with Copy Button */}
            <div className="rounded-xl bg-admin-subtle/75 border border-admin-line p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-admin-muted">
                  Ship To
                </span>
                <CopyTextButton
                  text={copyAddressText}
                  label="Copy"
                  title="Copy full delivery address"
                />
              </div>
              <div className="text-[13px] text-brand-ink leading-relaxed">
                <span className="font-semibold">{addr.fullName}</span>
                {addr.line1 && (
                  <>
                    <br />
                    {addr.line1}
                  </>
                )}
                {addr.line2 && (
                  <>
                    <br />
                    {addr.line2}
                  </>
                )}
                <br />
                {[addr.city, addr.state].filter(Boolean).join(", ")}{" "}
                <span className="font-mono">{addr.pincode}</span>
                {addr.phone && (
                  <>
                    <br />
                    <span className="font-mono text-xs text-brand-ink-soft">{addr.phone}</span>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* CARD 5: Operator Notes */}
          <OrderActions orderId={order.id} initialNotes={order.notes} />
        </aside>
      </div>
    </div>
  );
}

/** Compact inline horizontal stepper pill replacing the old 110px progress box. */
function InlineStepperPill({
  order,
  terminal,
}: {
  order: {
    status: string;
    placedAt: Date | null;
    paidAt: Date | null;
    packedAt: Date | null;
    shippedAt: Date | null;
    deliveredAt: Date | null;
    cancelledAt: Date | null;
  };
  terminal: boolean;
}) {
  const steps = [
    { key: "PLACED", label: "Placed", at: order.placedAt },
    { key: "PAID", label: "Paid", at: order.paidAt },
    { key: "PACKED", label: "Packed", at: order.packedAt },
    { key: "SHIPPED", label: "Shipped", at: order.shippedAt },
    { key: "DELIVERED", label: "Delivered", at: order.deliveredAt },
  ];

  // Find the furthest completed step index so we can highlight it as active when not delivered/terminal
  let lastDoneIdx = -1;
  steps.forEach((s, idx) => {
    if (s.at) lastDoneIdx = idx;
  });

  return (
    <div className="inline-flex items-center gap-1.5 overflow-x-auto no-scrollbar rounded-full bg-admin-subtle/85 border border-admin-line px-3 py-1 text-[11px]">
      {steps.map((s, i) => {
        const done = !!s.at;
        const isCurrentActive =
          !terminal && done && i === lastDoneIdx && order.status !== "DELIVERED";
        const titleText = s.at ? `${s.label}: ${formatIST(s.at)}` : s.label;

        return (
          <span key={s.key} className="inline-flex items-center gap-1.5 shrink-0" title={titleText}>
            {i > 0 && <span className="text-admin-line-strong" aria-hidden>→</span>}
            {isCurrentActive ? (
              <span className="inline-flex items-center gap-1 font-semibold text-brand-ink">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-red" aria-hidden />
                {s.label}
              </span>
            ) : done ? (
              <span className="font-medium text-tone-pos">{s.label} ✓</span>
            ) : (
              <span className="text-admin-muted">{s.label}</span>
            )}
          </span>
        );
      })}
      {terminal && (
        <>
          <span className="text-admin-line-strong" aria-hidden>·</span>
          <span className="font-semibold text-tone-neg shrink-0">
            {order.status === "REFUNDED"
              ? "Refunded"
              : `Cancelled${order.cancelledAt ? ` (${formatIST(order.cancelledAt, { day: "2-digit", month: "short" })})` : ""}`}
          </span>
        </>
      )}
    </div>
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function summarizeEventPayload(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const rec = payload as Record<string, unknown>;
  const pairs: string[] = [];
  for (const [k, v] of Object.entries(rec)) {
    if (v == null || v === "") continue;
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
      pairs.push(`${k}: ${String(v)}`);
    }
  }
  if (pairs.length > 0) return pairs.join(" · ").slice(0, 120);
  return JSON.stringify(payload).slice(0, 100);
}

function DeliveryBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; fg: string; label: string }> = {
    delivered: { bg: "bg-tone-pos-bg", fg: "text-tone-pos", label: "Delivered" },
    sent: { bg: "bg-tone-info-bg", fg: "text-tone-info", label: "Sent" },
    delayed: { bg: "bg-tone-warn-bg", fg: "text-tone-warn", label: "Delayed" },
    bounced: { bg: "bg-tone-neg-bg", fg: "text-tone-neg", label: "Bounced" },
    complained: { bg: "bg-tone-neg-bg", fg: "text-tone-neg", label: "Spam" },
    pending: { bg: "bg-admin-subtle", fg: "text-admin-muted", label: "Pending" },
  };
  const s = map[status] ?? map.pending;
  return (
    <span className={`text-[10px] font-mono font-bold uppercase tracking-widest px-1.5 py-0.5 rounded ${s.bg} ${s.fg}`}>
      {s.label}
    </span>
  );
}

function Row({ label, value, green }: { label: string; value: string; green?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-brand-ink-soft">{label}</span>
      <span className={`font-mono tabular-nums ${green ? "text-tone-pos font-medium" : "text-brand-ink"}`}>
        {value}
      </span>
    </div>
  );
}

function Field({
  label,
  value,
  mono,
}: {
  label: string;
  value: string | null;
  mono?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between sm:justify-start gap-2 min-w-0">
      <dt className="text-admin-muted shrink-0">{label}:</dt>
      <dd className={`text-brand-ink truncate ${mono ? "font-mono" : "font-medium"}`}>
        {value ?? "—"}
      </dd>
    </div>
  );
}
