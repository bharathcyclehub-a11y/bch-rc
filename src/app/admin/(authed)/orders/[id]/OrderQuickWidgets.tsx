"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  Ban,
  Check,
  ChevronRight,
  Copy,
  Loader2,
  MoreHorizontal,
  RotateCcw,
  Save,
} from "lucide-react";
import {
  cancelOrder,
  refundOrderFully,
  saveTracking,
  type ActionResult,
} from "./actions";
import { cn } from "@/lib/utils";

/** One-click clipboard copy button with temporary check confirmation. */
export function CopyTextButton({
  text,
  label,
  monoLabel,
  className,
  title = "Copy to clipboard",
}: {
  text: string;
  label?: string;
  monoLabel?: string;
  className?: string;
  title?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard permission errors cleanly
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={title}
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-admin-muted hover:bg-admin-line/60 hover:text-brand-ink transition-colors cursor-pointer",
        className,
      )}
    >
      {monoLabel && <span className="font-mono text-brand-ink">{monoLabel}</span>}
      {copied ? (
        <>
          <Check size={12} className="text-tone-pos shrink-0" aria-hidden />
          <span className="text-tone-pos">{label ? "Copied" : ""}</span>
        </>
      ) : (
        <>
          <Copy size={12} className="shrink-0" aria-hidden />
          {label && <span>{label}</span>}
        </>
      )}
    </button>
  );
}

/** Compact header overflow disclosure for destructive order cancellation. */
export function HeaderCancelDisclosure({ orderId }: { orderId: string }) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    function onDocClick(ev: MouseEvent) {
      const el = detailsRef.current;
      if (!el || !el.open) return;
      if (!el.contains(ev.target as Node)) {
        el.open = false;
      }
    }
    function onKeyDown(ev: KeyboardEvent) {
      const el = detailsRef.current;
      if (ev.key === "Escape" && el?.open) {
        el.open = false;
      }
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function handleCancel() {
    if (
      !window.confirm(
        "Cancel this order? Reserved stock + coupon usage will be released. This does NOT refund money — use Refund for that.",
      )
    )
      return;
    setMsg(null);
    startTransition(async () => {
      const res: ActionResult = await cancelOrder(orderId);
      if (res.ok) {
        setMsg({ kind: "ok", text: res.message ?? "Cancelled." });
        if (detailsRef.current) detailsRef.current.open = false;
      } else {
        setMsg({ kind: "err", text: res.error });
      }
    });
  }

  return (
    <details ref={detailsRef} className="relative group">
      <summary className="inline-flex items-center gap-1 rounded-lg border border-admin-line bg-admin-subtle/70 hover:bg-admin-subtle px-2.5 py-1.5 text-xs font-medium text-brand-ink-soft hover:text-brand-ink transition-colors cursor-pointer list-none [&::-webkit-details-marker]:hidden select-none">
        <MoreHorizontal size={14} aria-hidden />
        <span>Cancel</span>
      </summary>
      <div className="absolute right-0 z-30 mt-1.5 w-72 rounded-xl border border-admin-line bg-white p-3.5 shadow-lg space-y-2.5">
        <p className="text-xs leading-relaxed text-admin-muted">
          Cancelling releases reserved stock and coupon usage. Captured online payments are not refunded automatically.
        </p>
        <button
          type="button"
          onClick={handleCancel}
          disabled={pending}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-brand-red/80 bg-brand-red-soft hover:bg-brand-red text-brand-red hover:text-white px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
        >
          {pending ? <Loader2 size={13} className="animate-spin" /> : <Ban size={13} />}
          Cancel order
        </button>
        {msg && (
          <p className={cn("text-xs", msg.kind === "ok" ? "text-tone-pos" : "text-tone-neg")}>
            {msg.text}
          </p>
        )}
      </div>
    </details>
  );
}

/** Inline Razorpay refund trigger housed inside the Payment Gateway References disclosure. */
export function RefundOrderButton({
  orderId,
  refundAmountLabel,
}: {
  orderId: string;
  refundAmountLabel: string;
}) {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  function handleRefund() {
    if (
      !window.confirm(
        `Refund ${refundAmountLabel} to the customer? Razorpay can't undo this.`,
      )
    )
      return;
    setMsg(null);
    startTransition(async () => {
      const res = await refundOrderFully(orderId);
      setMsg(
        res.ok
          ? { kind: "ok", text: res.message ?? "Refund initiated." }
          : { kind: "err", text: res.error },
      );
    });
  }

  return (
    <div className="flex flex-col items-start sm:items-end gap-1">
      <button
        type="button"
        onClick={handleRefund}
        disabled={pending}
        className="inline-flex items-center gap-1.5 rounded-lg border border-brand-red/35 bg-white hover:bg-brand-red hover:text-white px-3 py-1.5 text-xs font-semibold text-brand-red transition-colors disabled:opacity-50 cursor-pointer"
      >
        {pending ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />}
        Refund {refundAmountLabel}
      </button>
      {msg && (
        <p className={cn("text-xs", msg.kind === "ok" ? "text-tone-pos" : "text-tone-neg")}>
          {msg.text}
        </p>
      )}
    </div>
  );
}

/** Progressive disclosure inside Courier & Cost tab for manual AWB/courier/URL overrides. */
export function ManualTrackingDisclosure({
  orderId,
  awbCode,
  courierName,
  trackingUrl,
}: {
  orderId: string;
  awbCode: string | null;
  courierName: string | null;
  trackingUrl: string | null;
}) {
  const [awb, setAwb] = useState(awbCode ?? "");
  const [courier, setCourier] = useState(courierName ?? "");
  const [url, setUrl] = useState(trackingUrl ?? "");
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const dirty =
    awb !== (awbCode ?? "") ||
    courier !== (courierName ?? "") ||
    url !== (trackingUrl ?? "");

  function handleSave() {
    setMsg(null);
    startTransition(async () => {
      const res = await saveTracking(orderId, awb, courier, url);
      setMsg(
        res.ok
          ? { kind: "ok", text: res.message ?? "Tracking saved." }
          : { kind: "err", text: res.error },
      );
    });
  }

  return (
    <details className="group border-t border-admin-line pt-3">
      <summary className="inline-flex items-center gap-1.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-xs font-medium text-admin-muted hover:text-brand-ink select-none">
        <ChevronRight
          size={14}
          aria-hidden
          className="shrink-0 transition-transform duration-150 group-open:rotate-90"
        />
        <span>Manual AWB / tracking override</span>
      </summary>
      <div className="mt-3 rounded-xl border border-admin-line bg-admin-subtle/50 p-3.5 space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            value={awb}
            onChange={(e) => setAwb(e.target.value.slice(0, 60))}
            placeholder="AWB / tracking number"
            className="w-full rounded-lg border border-admin-line bg-white px-3 py-1.5 text-xs sm:text-sm font-mono text-brand-ink placeholder:text-admin-muted focus:outline-none focus:border-brand-ink"
          />
          <input
            value={courier}
            onChange={(e) => setCourier(e.target.value.slice(0, 80))}
            placeholder="Courier name (e.g. Delhivery)"
            className="w-full rounded-lg border border-admin-line bg-white px-3 py-1.5 text-xs sm:text-sm text-brand-ink placeholder:text-admin-muted focus:outline-none focus:border-brand-ink"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value.slice(0, 500))}
            placeholder="Tracking URL (https://…)"
            className="flex-1 rounded-lg border border-admin-line bg-white px-3 py-1.5 text-xs sm:text-sm text-brand-ink placeholder:text-admin-muted focus:outline-none focus:border-brand-ink"
          />
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || pending}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-ink text-white px-3.5 py-1.5 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            {pending ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            Save override
          </button>
        </div>
        {msg && (
          <p className={cn("text-xs", msg.kind === "ok" ? "text-tone-pos" : "text-tone-neg")}>
            {msg.text}
          </p>
        )}
      </div>
    </details>
  );
}
