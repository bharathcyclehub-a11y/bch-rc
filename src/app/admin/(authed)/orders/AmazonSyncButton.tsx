"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { buttonClass } from "@/components/admin/Button";

export function AmazonSyncButton() {
  const [syncing, setSyncing] = useState(false);
  const router = useRouter();

  async function handleSync() {
    if (syncing) return;
    setSyncing(true);

    try {
      const res = await fetch("/api/admin/amazon/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days: 14 }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(
          data.message ||
            data.error ||
            "Failed to sync Amazon orders. Check API credentials."
        );
        return;
      }

      const resText = `Amazon Sync Complete!\n• Synced: ${data.result.synced}\n• New: ${data.result.created}\n• Updated: ${data.result.updated}\n• Skipped: ${data.result.skipped}`;
      alert(resText);
      router.refresh();
    } catch (err: any) {
      alert(`Sync error: ${err.message || String(err)}`);
    } finally {
      setSyncing(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSync}
      disabled={syncing}
      title="Sync orders from Amazon India (SP-API)"
      className={buttonClass({
        variant: "secondary",
        className:
          "border-amber-500/30 text-amber-700 hover:bg-amber-500/10 dark:text-amber-400 max-md:w-11 max-md:px-0",
      })}
    >
      <RefreshCw
        size={15}
        className={syncing ? "animate-spin text-amber-600" : "text-amber-600"}
        aria-hidden
      />
      <span className="max-md:sr-only">
        {syncing ? "Syncing..." : "Sync Amazon"}
      </span>
    </button>
  );
}
