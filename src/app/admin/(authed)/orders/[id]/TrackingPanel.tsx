import type { ReactNode } from "react";
import { AlertTriangle, ChevronRight, ExternalLink } from "lucide-react";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { deliveryExceptions, orders, shipmentTracking, shipmentTrackingEvents } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-auth";
import { requestTime } from "@/lib/admin/format";
import { can } from "@/lib/admin/permissions";
import { logError } from "@/lib/logger";
import type { Assessment } from "@/lib/tracking/assess";
import { DEFAULT_TRACKING_CONFIG } from "@/lib/tracking/config";
import { assessRow, loadOrderForEstimate } from "@/lib/tracking/exceptions";
import { loadTrackingConfig } from "@/lib/tracking/sync";
import { formatIstDate, formatIstDateTime } from "@/lib/tracking/time";
import { asCourierProvider, COURIER_PROVIDER_LABEL } from "@/lib/couriers";
import { readRoutingState } from "@/lib/couriers/routing-state";
import { Badge, Tag } from "@/components/admin/Badge";
import { KeyValue, Panel, PanelBody, PanelHeader } from "@/components/admin/Panel";
import { ExceptionActions } from "../../support/exceptions/ExceptionActions";
import {
  ago,
  exceptionLabel,
  exceptionTone,
  lastCheckOf,
  redactSyncError,
  trackingStatusMeta,
} from "../../support/exceptions/format";
import { ResyncButton } from "./ResyncButton";
import { OrderLogisticsTabs } from "./OrderLogisticsTabs";
import { CopyTextButton } from "./OrderQuickWidgets";

const TIMELINE_MAX = 30;
const TIMELINE_VISIBLE = 5;

/**
 * Unified Shipping, Courier & Activity tabbed card used on the redesigned
 * Order Detail page. Collapses the old Fulfillment card, CourierPanel,
 * TrackingPanel, Notifications card, and Event log into one progressive-disclosure
 * workspace with Find-in-Page (`hidden="until-found"`) support.
 */
export async function OrderShippingCard({
  order,
  courierTab,
  activityTab,
  activityCount,
  hasBouncedNotif = false,
}: {
  order: typeof orders.$inferSelect;
  courierTab: ReactNode;
  activityTab: ReactNode;
  activityCount: number;
  hasBouncedNotif?: boolean;
}) {
  const ctx = await requireAdmin();
  const now = new Date(requestTime());
  const canResync = can(ctx.role, "tracking.resync");
  const canManage = can(ctx.role, "exceptions.manage");
  const routingState = readRoutingState(order.courierRouting);

  let data: Awaited<ReturnType<typeof loadTracking>> | null = null;
  let loadFailedMsg: string | null = null;
  try {
    data = await loadTracking(order.id, now);
  } catch (err) {
    const missing = isMissingTable(err);
    if (!missing) logError("admin:order-shipping-card", err, { orderId: order.id });
    loadFailedMsg = missing
      ? "Shipment tracking isn't set up yet — apply the 2026-10-09_shipment_tracking.sql migration."
      : "Couldn't load courier tracking right now. Reload to try again.";
  }

  const forward = data?.forward ?? null;
  const others = data?.others ?? [];
  const events = data?.events ?? [];
  const exceptions = data?.exceptions ?? [];
  const assessment = data?.assessment ?? null;
  const hasShipment = data?.hasShipment ?? !!order.awbCode;

  const providerLabel = order.courierProvider
    ? COURIER_PROVIDER_LABEL[asCourierProvider(order.courierProvider)]
    : null;
  const courierDisplay =
    forward?.courierName?.trim() ||
    order.courierName?.trim() ||
    providerLabel ||
    "Unbooked";
  const awb = forward?.awbCode ?? order.awbCode ?? null;

  const summaryStrip = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-lg bg-admin-subtle border border-admin-line px-2.5 py-1 text-xs font-semibold text-brand-ink">
          {courierDisplay}
        </span>

        {awb && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-admin-subtle/60 border border-admin-line pl-2.5 pr-1 py-0.5">
            {order.trackingUrl ? (
              <a
                href={order.trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-xs font-medium text-brand-ink hover:text-brand-red"
                title="Open live carrier tracking page"
              >
                {awb}
                <ExternalLink size={11} className="text-admin-muted" aria-hidden />
              </a>
            ) : (
              <span className="font-mono text-xs font-medium text-brand-ink">{awb}</span>
            )}
            <CopyTextButton text={awb} title="Copy AWB" className="px-1.5 py-0.5" />
          </span>
        )}

        {forward ? (
          <StatusBadge status={forward.status} />
        ) : (
          <Badge tone="neutral">{hasShipment ? "Awaiting first scan" : "No shipment yet"}</Badge>
        )}

        {forward?.statusLabel && (
          <span
            className="max-w-[240px] truncate text-xs text-admin-muted"
            title={forward.statusLabel}
          >
            {forward.statusLabel}
          </span>
        )}

        {assessment?.estimate.arrivingToday && <Tag>Arriving today</Tag>}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {assessment && (
          <span className="font-mono text-xs text-admin-muted">
            <InlineEstimateSummary estimate={assessment.estimate} />
          </span>
        )}
        {canResync && (forward || hasShipment) && (
          <ResyncButton orderId={order.id} compact />
        )}
      </div>
    </div>
  );

  const trackingTab = loadFailedMsg ? (
    <p className="text-[13px] text-admin-muted">{loadFailedMsg}</p>
  ) : (
    <div className="space-y-4">
      {exceptions.length > 0 && (
        <div className="space-y-2">
          {exceptions.map((e) => (
            <div
              key={e.id}
              className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-300/80 bg-tone-warn-bg px-3.5 py-3"
            >
              <div className="min-w-0 flex-1 basis-56">
                <div className="flex flex-wrap items-center gap-1.5">
                  <AlertTriangle size={14} className="text-tone-warn shrink-0" aria-hidden />
                  <Badge tone={exceptionTone(e.status, e.severity)}>{exceptionLabel(e.type)}</Badge>
                  {e.status === "ACKNOWLEDGED" && <Tag>Acknowledged</Tag>}
                  {e.escalatedAt && <Tag>Escalated</Tag>}
                </div>
                {e.detail && <p className="mt-1 text-xs leading-4 text-brand-ink">{e.detail}</p>}
                <p className="mt-0.5 text-[11px] font-mono tabular-nums text-admin-muted">
                  Opened {formatIstDateTime(e.openedAt)} · {ago(e.openedAt, now)}
                </p>
              </div>
              <ExceptionActions
                layout="inline"
                id={e.id}
                orderId={order.id}
                trackingId={e.trackingId}
                status={e.status}
                awb={null}
                canResync={false}
                canManage={canManage}
              />
            </div>
          ))}
        </div>
      )}

      {!forward && (
        <p className="text-[13px] text-admin-muted">
          {hasShipment
            ? "Shipment booked — click Resync above to pull the first courier scan."
            : "No courier shipment booked yet. Open the Courier & Cost tab or create a shipment above once packed."}
        </p>
      )}

      {forward && assessment && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl bg-admin-subtle/55 border border-admin-line p-3 text-xs">
          <div>
            <span className="block text-[11px] text-admin-muted">Last courier update</span>
            <div className="mt-0.5 font-medium text-brand-ink">
              <LastUpdate row={forward} now={now} />
            </div>
          </div>
          <div>
            <span className="block text-[11px] text-admin-muted">Last sync check</span>
            <div className="mt-0.5 font-medium text-brand-ink">
              <Moment
                at={lastCheckOf(forward.lastSyncSuccessAt, forward.lastWebhookAt)}
                now={now}
                empty="Never"
              />
            </div>
          </div>
          <div>
            <span className="block text-[11px] text-admin-muted">Sync health</span>
            <div className="mt-0.5 font-medium text-brand-ink">
              <SyncHealth
                failures={forward.consecutiveFailures}
                error={redactSyncError(forward.lastSyncError)}
                healthy={assessment.sync.healthy}
                failingSince={assessment.sync.failingSince}
                now={now}
              />
            </div>
          </div>
        </div>
      )}

      {events.length > 0 && (
        <div className="space-y-3">
          <ol className="space-y-2.5 pl-1">
            {events.slice(0, TIMELINE_VISIBLE).map((ev, i) => (
              <StitchTimelineItem key={ev.id} event={ev} latest={i === 0} />
            ))}
          </ol>

          {events.length > TIMELINE_VISIBLE && (
            <details className="group">
              <summary className="inline-flex items-center gap-1 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-xs font-semibold text-brand-red hover:underline select-none">
                <ChevronRight
                  size={13}
                  aria-hidden
                  className="shrink-0 transition-transform duration-150 group-open:rotate-90"
                />
                <span className="group-open:hidden">
                  Show {events.length - TIMELINE_VISIBLE} earlier scan{events.length - TIMELINE_VISIBLE === 1 ? "" : "s"}
                </span>
                <span className="hidden group-open:inline">Show fewer scans</span>
              </summary>
              <ol className="mt-2.5 space-y-2.5 pl-1">
                {events.slice(TIMELINE_VISIBLE).map((ev) => (
                  <StitchTimelineItem key={ev.id} event={ev} />
                ))}
              </ol>
            </details>
          )}
        </div>
      )}

      {others.length > 0 && (
        <div className="border-t border-admin-line pt-3">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-admin-muted mb-1.5">
            Return &amp; Replacement Shipments
          </div>
          <ul className="divide-y divide-admin-line">
            {others.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2 text-[13px]">
                <Tag>{r.kind === "RETURN" ? "Return" : r.kind === "REPLACEMENT" ? "Replacement" : r.kind}</Tag>
                <StatusBadge status={r.status} receivedByUs={r.kind === "RETURN"} />
                <span className="min-w-0 truncate text-brand-ink-soft">
                  {r.courierName ?? "—"} · <span className="font-mono text-xs">{r.awbCode ?? "No AWB"}</span>
                </span>
                <span className="ml-auto text-xs tabular-nums text-admin-muted">
                  {r.lastEventAt ? `Scan ${formatIstDateTime(r.lastEventAt)}` : "No scan yet"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  return (
    <OrderLogisticsTabs
      summaryStrip={summaryStrip}
      trackingTab={trackingTab}
      courierTab={courierTab}
      activityTab={activityTab}
      scanCount={events.length}
      activityCount={activityCount}
      hasOpenException={exceptions.length > 0}
      courierNeedsAttention={!!routingState.held}
      hasBouncedNotif={hasBouncedNotif}
    />
  );
}

/**
 * Standalone Courier Tracking panel (kept backward-compatible for Support Ticket Detail).
 */
export async function TrackingPanel({ orderId }: { orderId: string }) {
  const ctx = await requireAdmin();
  const now = new Date(requestTime());
  const canResync = can(ctx.role, "tracking.resync");
  const canManage = can(ctx.role, "exceptions.manage");

  let data: Awaited<ReturnType<typeof loadTracking>>;
  try {
    data = await loadTracking(orderId, now);
  } catch (err) {
    const missing = isMissingTable(err);
    if (!missing) logError("admin:tracking-panel", err, { orderId });
    return (
      <Panel>
        <PanelHeader title="Courier tracking" />
        <PanelBody>
          <p className="text-[13px] text-admin-muted">
            {missing
              ? "Shipment tracking isn't set up yet — apply the 2026-10-09_shipment_tracking.sql migration."
              : "Couldn't load courier tracking right now. Reload to try again."}
          </p>
        </PanelBody>
      </Panel>
    );
  }

  const { forward, others, events, exceptions, assessment, hasShipment } = data;
  const resync = canResync && (forward || hasShipment) ? <ResyncButton orderId={orderId} /> : undefined;
  const courier = forward?.courierName ?? data.orderCourier;

  return (
    <Panel>
      <PanelHeader
        title="Courier tracking"
        description={forward ? `Forward shipment${courier ? ` · ${courier}` : ""}` : undefined}
        actions={resync}
      />

      {!forward && (
        <PanelBody>
          <p className="text-[13px] text-admin-muted">
            {hasShipment
              ? "Not tracked yet. Resync now to start tracking this shipment."
              : "No courier shipment yet."}
          </p>
        </PanelBody>
      )}

      {forward && assessment && (
        <>
          <div className="flex flex-wrap items-center gap-2 px-4 pt-3.5 sm:px-5">
            <StatusBadge status={forward.status} />
            {forward.statusLabel && (
              <span className="min-w-0 truncate text-xs text-admin-muted" title={forward.statusLabel}>
                Courier: “{forward.statusLabel}”
              </span>
            )}
            {assessment.estimate.arrivingToday && <Tag>Arriving today</Tag>}
            {!forward.active && <Tag>Tracking closed</Tag>}
          </div>
          <div className="mt-2">
            <KeyValue
              items={[
                {
                  label: "Courier / AWB",
                  value: (
                    <>
                      {courier ?? "—"} · <span className="font-mono text-xs">{forward.awbCode ?? "No AWB"}</span>
                    </>
                  ),
                },
                { label: "Last courier update", value: <LastUpdate row={forward} now={now} /> },
                { label: "Last check", value: <Moment at={lastCheckOf(forward.lastSyncSuccessAt, forward.lastWebhookAt)} now={now} empty="Never" /> },
                { label: "Estimate", value: <EstimateValue estimate={assessment.estimate} /> },
                {
                  label: "Sync health",
                  value: (
                    <SyncHealth
                      failures={forward.consecutiveFailures}
                      error={redactSyncError(forward.lastSyncError)}
                      healthy={assessment.sync.healthy}
                      failingSince={assessment.sync.failingSince}
                      now={now}
                    />
                  ),
                },
              ]}
            />
          </div>
        </>
      )}

      {exceptions.length > 0 && (
        <section className="border-t border-admin-line">
          <h3 className="px-4 pt-3.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-admin-muted sm:px-5">
            Open exceptions
          </h3>
          <ul className="divide-y divide-admin-line">
            {exceptions.map((e) => (
              <li key={e.id} className="flex flex-wrap items-start gap-x-3 gap-y-2 px-4 py-3 sm:px-5">
                <div className="min-w-0 flex-1 basis-56">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={exceptionTone(e.status, e.severity)}>{exceptionLabel(e.type)}</Badge>
                    {e.status === "ACKNOWLEDGED" && <Tag>Acknowledged</Tag>}
                    {e.escalatedAt && <Tag>Escalated</Tag>}
                  </div>
                  {e.detail && <p className="mt-1 text-xs leading-4 text-brand-ink-soft">{e.detail}</p>}
                  <p className="mt-0.5 text-xs tabular-nums text-admin-muted">
                    Opened {formatIstDateTime(e.openedAt)} · {ago(e.openedAt, now)}
                  </p>
                </div>
                <ExceptionActions
                  layout="inline"
                  id={e.id}
                  orderId={orderId}
                  trackingId={e.trackingId}
                  status={e.status}
                  awb={null}
                  canResync={false}
                  canManage={canManage}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {events.length > 0 && (
        <section className="border-t border-admin-line px-4 py-3.5 sm:px-5">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-admin-muted">
            Courier timeline
            <span className="ml-1.5 font-normal normal-case tracking-normal">
              · {events.length === TIMELINE_MAX ? `latest ${TIMELINE_MAX}` : events.length} scans
            </span>
          </h3>
          <ol className="mt-3 space-y-3">
            {events.slice(0, TIMELINE_VISIBLE).map((ev, i) => (
              <TimelineItem key={ev.id} event={ev} latest={i === 0} />
            ))}
          </ol>
          {events.length > TIMELINE_VISIBLE && (
            <details className="group mt-3">
              <summary className="inline-flex items-center gap-1 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-xs font-semibold text-brand-ink-soft hover:text-brand-ink">
                <ChevronRight
                  size={13}
                  aria-hidden
                  className="shrink-0 transition-transform duration-150 group-open:rotate-90"
                />
                <span className="group-open:hidden">Show {events.length - TIMELINE_VISIBLE} earlier scans</span>
                <span className="hidden group-open:inline">Hide earlier scans</span>
              </summary>
              <ol className="mt-3 space-y-3">
                {events.slice(TIMELINE_VISIBLE).map((ev) => (
                  <TimelineItem key={ev.id} event={ev} />
                ))}
              </ol>
            </details>
          )}
        </section>
      )}

      {others.length > 0 && (
        <section className="border-t border-admin-line px-4 py-3.5 sm:px-5">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-admin-muted">Other shipments</h3>
          <ul className="mt-1 divide-y divide-admin-line">
            {others.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2.5 text-[13px]">
                <Tag>{r.kind === "RETURN" ? "Return" : r.kind === "REPLACEMENT" ? "Replacement" : r.kind}</Tag>
                <StatusBadge status={r.status} receivedByUs={r.kind === "RETURN"} />
                <span className="min-w-0 truncate text-brand-ink-soft">
                  {r.courierName ?? "—"} · <span className="font-mono text-xs">{r.awbCode ?? "No AWB"}</span>
                </span>
                <span className="ml-auto text-xs tabular-nums text-admin-muted">
                  {r.lastEventAt ? `Scan ${formatIstDateTime(r.lastEventAt)}` : "No scan yet"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Panel>
  );
}

// ── Data ────────────────────────────────────────────────────────────────────

async function loadTracking(orderId: string, now: Date) {
  const [[order], rows] = await Promise.all([
    db
      .select({ awbCode: orders.awbCode, shipmentId: orders.shiprocketShipmentId, courierName: orders.courierName })
      .from(orders)
      .where(eq(orders.id, orderId)),
    db.select().from(shipmentTracking).where(eq(shipmentTracking.orderId, orderId)).orderBy(asc(shipmentTracking.createdAt)),
  ]);
  const forward = rows.find((r) => r.kind === "FORWARD") ?? null;

  const [events, exceptions, cfg, estimateOrder] = await Promise.all([
    forward
      ? db
          .select({
            id: shipmentTrackingEvents.id,
            eventAt: shipmentTrackingEvents.eventAt,
            status: shipmentTrackingEvents.status,
            carrierStatusLabel: shipmentTrackingEvents.carrierStatusLabel,
            activity: shipmentTrackingEvents.activity,
            location: shipmentTrackingEvents.location,
          })
          .from(shipmentTrackingEvents)
          .where(eq(shipmentTrackingEvents.trackingId, forward.id))
          .orderBy(desc(shipmentTrackingEvents.eventAt), desc(shipmentTrackingEvents.receivedAt))
          .limit(TIMELINE_MAX)
      : Promise.resolve([]),
    db
      .select({
        id: deliveryExceptions.id,
        type: deliveryExceptions.type,
        status: deliveryExceptions.status,
        severity: deliveryExceptions.severity,
        detail: deliveryExceptions.detail,
        openedAt: deliveryExceptions.openedAt,
        escalatedAt: deliveryExceptions.escalatedAt,
        trackingId: deliveryExceptions.trackingId,
      })
      .from(deliveryExceptions)
      .where(and(eq(deliveryExceptions.orderId, orderId), ne(deliveryExceptions.status, "RESOLVED")))
      .orderBy(asc(deliveryExceptions.openedAt)),
    loadTrackingConfig().catch(() => DEFAULT_TRACKING_CONFIG),
    forward ? loadOrderForEstimate(orderId) : Promise.resolve(null),
  ]);

  const shipmentId = order?.shipmentId && order.shipmentId !== "undefined" ? order.shipmentId : null;
  return {
    forward,
    others: rows.filter((r) => r.kind !== "FORWARD"),
    events,
    exceptions,
    assessment: forward ? assessRow(forward, estimateOrder, now, cfg) : null,
    hasShipment: !!(order?.awbCode || shipmentId),
    orderCourier: order?.courierName?.trim() || null,
  };
}

type TrackingData = Awaited<ReturnType<typeof loadTracking>>;
type ForwardRow = NonNullable<TrackingData["forward"]>;
type TimelineEvent = TrackingData["events"][number];

// ── Pieces ──────────────────────────────────────────────────────────────────

function InlineEstimateSummary({ estimate: e }: { estimate: Assessment["estimate"] }) {
  switch (e.state) {
    case "COURIER":
    case "STORE_ESTIMATE":
      return (
        <>
          ETA: <strong className="text-brand-ink">{e.date ? formatIstDate(e.date) : "—"}</strong>
        </>
      );
    case "EXPIRED":
      return (
        <span className="text-tone-warn">
          ETA expired ({e.expiredDate ? formatIstDate(e.expiredDate) : "—"})
        </span>
      );
    case "DELIVERED":
      return (
        <span className="text-tone-pos font-medium">
          {e.date ? `Delivered ${formatIstDate(e.date)}` : "Delivered"}
        </span>
      );
    default:
      return <span>ETA: —</span>;
  }
}

function StatusBadge({ status, receivedByUs }: { status: string; receivedByUs?: boolean }) {
  const m = trackingStatusMeta(status);
  return <Badge tone={m.tone}>{receivedByUs && status === "DELIVERED" ? "Received by PRC" : m.label}</Badge>;
}

function Muted({ children }: { children: ReactNode }) {
  return <span className="block text-xs font-normal tabular-nums text-admin-muted">{children}</span>;
}

function Moment({ at, now, empty }: { at: Date | null; now: Date; empty: string }) {
  if (!at) return <span className="font-normal text-admin-muted">{empty}</span>;
  return (
    <>
      <span className="tabular-nums">{formatIstDateTime(at)}</span>
      <Muted>{ago(at, now)}</Muted>
    </>
  );
}

function LastUpdate({ row, now }: { row: ForwardRow; now: Date }) {
  if (!row.lastEventAt) return <span className="font-normal text-admin-muted">No courier scan yet</span>;
  const what = [row.lastEventActivity, row.lastEventLocation].filter(Boolean).join(" · ");
  return (
    <>
      <span className="block break-words">{what || "Courier scan"}</span>
      <Muted>
        {formatIstDateTime(row.lastEventAt)} · {ago(row.lastEventAt, now)}
      </Muted>
    </>
  );
}

function EstimateValue({ estimate: e }: { estimate: Assessment["estimate"] }) {
  const source = e.source === "COURIER" ? "courier" : "PRC estimate";
  switch (e.state) {
    case "COURIER":
    case "STORE_ESTIMATE":
      return (
        <>
          <span className="tabular-nums">{e.date ? formatIstDate(e.date) : "—"}</span>
          <Muted>{source}</Muted>
        </>
      );
    case "EXPIRED":
      return (
        <>
          <span className="tabular-nums text-tone-warn">{e.expiredDate ? formatIstDate(e.expiredDate) : "—"}</span>
          <span className="block text-xs font-medium text-tone-warn">expired · {source}</span>
        </>
      );
    case "DELIVERED":
      return <span className="text-tone-pos">{e.date ? `Delivered ${formatIstDate(e.date)}` : "Delivered"}</span>;
    case "UNAVAILABLE":
      return <span className="font-normal text-admin-muted">No estimate from the courier yet</span>;
    default:
      return <span className="font-normal text-admin-muted">—</span>;
  }
}

function SyncHealth({
  failures,
  error,
  healthy,
  failingSince,
  now,
}: {
  failures: number;
  error: string | null;
  healthy: boolean;
  failingSince: Date | null;
  now: Date;
}) {
  return (
    <>
      {failures > 0 ? (
        <span className="text-tone-neg">
          {failures} failed {failures === 1 ? "check" : "checks"} in a row
        </span>
      ) : healthy ? (
        <span className="text-tone-pos">Healthy</span>
      ) : (
        <span className="text-tone-warn">Stale</span>
      )}
      {!healthy && failingSince && <Muted>No successful check for {ago(failingSince, now).replace(/ ago$/, "")}</Muted>}
      {failures > 0 && error && (
        <span className="block max-w-72 break-words text-xs font-normal text-admin-muted">{error}</span>
      )}
    </>
  );
}

function StitchTimelineItem({ event: ev, latest }: { event: TimelineEvent; latest?: boolean }) {
  const meta = trackingStatusMeta(ev.status);
  const label = ev.carrierStatusLabel?.trim() || meta.label;
  const dotClass =
    meta.tone === "positive"
      ? "bg-tone-pos"
      : meta.tone === "attention"
        ? "bg-tone-warn"
        : meta.tone === "negative"
          ? "bg-tone-neg"
          : latest
            ? "bg-brand-ink"
            : "bg-admin-line-strong";

  const extraActivity = ev.activity && ev.activity.trim() !== label ? ev.activity.trim() : null;
  const fullDesc = [
    label,
    extraActivity,
    ev.location ? `(${ev.location})` : null,
  ]
    .filter(Boolean)
    .join(" — ");

  return (
    <li className="flex items-start gap-3">
      <span className={`mt-1.5 h-2.5 w-2.5 rounded-full shrink-0 ${dotClass}`} aria-hidden />
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between w-full gap-1 min-w-0">
        <span className={`text-[13px] leading-snug ${latest ? "font-medium text-brand-ink" : "text-brand-ink-soft"}`}>
          {fullDesc}
        </span>
        <span className="font-mono text-xs tabular-nums text-admin-muted shrink-0">
          {formatIstDateTime(ev.eventAt)}
        </span>
      </div>
    </li>
  );
}

function TimelineItem({ event: ev, latest }: { event: TimelineEvent; latest?: boolean }) {
  const label = ev.carrierStatusLabel?.trim() || trackingStatusMeta(ev.status).label;
  return (
    <li className={`border-l-2 pl-3 ${latest ? "border-brand-ink" : "border-admin-line"}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-[13px] font-medium text-brand-ink">{label}</span>
        <span className="text-xs tabular-nums text-admin-muted">{formatIstDateTime(ev.eventAt)}</span>
      </div>
      {ev.activity && ev.activity.trim() !== label && <p className="text-xs leading-4 text-brand-ink-soft">{ev.activity}</p>}
      {ev.location && <p className="text-xs leading-4 text-admin-muted">{ev.location}</p>}
    </li>
  );
}

function isMissingTable(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } } | undefined;
  const code = e?.code ?? e?.cause?.code;
  return code === "42P01" || code === "42703";
}
