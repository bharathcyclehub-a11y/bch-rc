"use client";

import { useEffect, useState } from "react";
import {
  DIWALI_SALE,
  formatIstTimestamp,
  getDiwaliSaleState,
  type DiwaliSaleState,
} from "@/lib/config";
import { SparkleStar } from "@/components/FestiveIcons";

const LAUNCH_LABEL_UPPER = formatIstTimestamp(DIWALI_SALE.startMs).toUpperCase();

function getFestiveAnnouncements(state: DiwaliSaleState) {
  const headline =
    state === "pre"
      ? `🪔 DIWALI SALE LAUNCHES ${LAUNCH_LABEL_UPPER} — Gift-Ready RC Cars · 70%–79% OFF · From ₹999`
      : state === "live"
        ? "🪔 DIWALI MEGA SALE LIVE NOW — Gift-Ready RC Cars · 70%–79% OFF · From ₹999"
        : "🪔 Diwali Celebration — Handpicked Gift-Ready RC Cars & Bundles";

  return [
    { emoji: "🪔", text: headline },
    { emoji: "🎁", text: "Buy for ₹10K+ & Win ₹5,000 Gifts — Only 10 Lucky Customers!" },
    { emoji: "🏎️", text: "Festive Gifting & Family Race Bundles · Extra 15% OFF on Multi-Car Packs" },
    { emoji: "⚡", text: "Pay Online with UPI → Extra ₹100 Bonus Discount · Free Express Shipping" },
    { emoji: "📦", text: "Pan-India COD Available · 7-Day Replacement · Real WhatsApp Support" },
  ];
}

function Track({ state }: { state: DiwaliSaleState }) {
  const items = getFestiveAnnouncements(state);

  return (
    <>
      {items.map((a, i) => (
        <span
          key={i}
          className="inline-flex items-center gap-1.5 shrink-0 text-white font-medium"
        >
          {a.emoji && <span aria-hidden className="text-amber-300">{a.emoji}</span>}
          <span>{a.text}</span>
          {i < items.length - 1 && (
            <span aria-hidden className="inline-flex items-center mx-4 text-amber-300/70">
              <SparkleStar size={10} className="festive-twinkle" />
            </span>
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
      aria-label="Festive Diwali announcements and offers"
      className="relative z-40 bg-gradient-to-r from-[#991b1b] via-brand-red to-[#991b1b] border-b border-amber-400/30 text-white text-[12px] sm:text-[13px] font-medium tracking-wide overflow-hidden shadow-sm"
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
