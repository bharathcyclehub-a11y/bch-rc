"use client";

import { useEffect, useState } from "react";
import { ANNOUNCEMENTS } from "@/lib/copy";
import {
  DIWALI_SALE,
  formatIstTimestamp,
  getDiwaliSaleState,
  type DiwaliSaleState,
} from "@/lib/config";

const LAUNCH_LABEL_UPPER = formatIstTimestamp(DIWALI_SALE.startMs).toUpperCase();

function getHeadlineAnnouncement(state: DiwaliSaleState): string {
  if (state === "pre") {
    return `🪔 DIWALI SALE LAUNCHES ${LAUNCH_LABEL_UPPER} — All Products 70%–79% OFF · Mini RC from ₹999 · 1:16 Pro Drift ₹1,989`;
  }
  if (state === "live") {
    return "🪔 DIWALI SALE LIVE NOW — All Products 70%–79% OFF · Mini RC from ₹999 · 1:16 Pro Drift ₹1,989";
  }
  return "Dispatched within 24 hrs from Bangalore · Mini RC from ₹999 · 1:16 Pro Drift ₹1,989";
}

function Track({ state }: { state: DiwaliSaleState }) {
  const headline = getHeadlineAnnouncement(state);
  const items = ANNOUNCEMENTS.filter((a) => a.tag !== "CODE").map((a, idx) =>
    idx === 0 ? { ...a, text: headline } : a,
  );

  return (
    <>
      {items.map((a, i) => (
        <span
          key={i}
          className="inline-flex items-center gap-1.5 shrink-0 text-white"
        >
          {a.emoji && <span aria-hidden>{a.emoji}</span>}
          <span>{a.text}</span>
          {i < items.length - 1 && (
            <span aria-hidden className="text-white/40 ml-4">·</span>
          )}
        </span>
      ))}
    </>
  );
}

export function AnnouncementBar() {
  const [state, setState] = useState<DiwaliSaleState>("pre");

  useEffect(() => {
    const computeState = (): DiwaliSaleState => {
      if (process.env.NODE_ENV === "development" && typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const qSale = params.get("sale");
        if (qSale === "pre" || qSale === "live" || qSale === "ended") {
          return qSale;
        }
      }
      return getDiwaliSaleState(Date.now());
    };

    const sync = () => setState(computeState());
    sync();
    const id = window.setInterval(sync, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Site announcements"
      className="relative z-40 bg-brand-red text-white text-[12px] sm:text-[13px] font-medium tracking-wide overflow-hidden"
    >
      <div className="h-8 flex items-center">
        <div className="flex shrink-0 gap-4 whitespace-nowrap pr-4 animate-marquee motion-reduce:animate-none">
          <Track state={state} />
          <span aria-hidden className="inline-flex">
            <Track state={state} />
          </span>
        </div>
      </div>
    </div>
  );
}
