"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, PhoneCall, XCircle } from "lucide-react";
import { adminConfirmCod, adminRejectCod, type ActionResult } from "./actions";

/**
 * Compact top banner for a PENDING_COD_VERIFICATION order. Reuses the shared
 * /cod confirm/reject core via admin server actions.
 */
export default function CodVerifyActions({ orderId }: { orderId: string }) {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(
    null,
  );

  function run(fn: () => Promise<ActionResult>, okFallback: string) {
    setMsg(null);
    startTransition(async () => {
      const res = await fn();
      setMsg(
        res.ok
          ? { kind: "ok", text: res.message ?? okFallback }
          : { kind: "err", text: res.error },
      );
    });
  }

  function handleConfirm() {
    if (
      !window.confirm(
        "Confirm this COD order? This marks it PAID, creates the shipment, and emails/WhatsApps the customer.",
      )
    )
      return;
    run(() => adminConfirmCod(orderId), "COD confirmed.");
  }

  function handleReject() {
    if (
      !window.confirm(
        "Reject this COD order? It will be cancelled and inventory released. The customer is NOT notified.",
      )
    )
      return;
    const reason = window.prompt("Reason (optional):") ?? undefined;
    run(() => adminRejectCod(orderId, reason || undefined), "COD rejected.");
  }

  return (
    <div className="rounded-xl border border-amber-300 bg-tone-warn-bg px-4 py-3 sm:px-5 space-y-2">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-ink">
            <PhoneCall size={15} className="text-tone-warn shrink-0" />
            COD Verification Required
          </div>
          <p className="text-xs text-brand-ink-soft mt-0.5">
            Call the customer to verify address &amp; intent before confirming dispatch.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleConfirm}
            disabled={pending}
            className="inline-flex items-center justify-center gap-1.5 bg-tone-pos hover:opacity-90 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-opacity disabled:opacity-50 cursor-pointer"
          >
            {pending ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <CheckCircle2 size={13} />
            )}
            Confirm order
          </button>
          <button
            type="button"
            onClick={handleReject}
            disabled={pending}
            className="inline-flex items-center justify-center gap-1.5 border border-brand-red/60 bg-white text-brand-red hover:bg-brand-red hover:text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
          >
            {pending ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <XCircle size={13} />
            )}
            Reject
          </button>
        </div>
      </div>
      {msg && (
        <p
          className={`text-xs ${msg.kind === "ok" ? "text-tone-pos" : "text-tone-neg"}`}
        >
          {msg.text}
        </p>
      )}
    </div>
  );
}
