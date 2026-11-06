"use client";

import { useEffect, useRef, useState } from "react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import {
  DIWALI_SALE,
  formatIstTimestamp,
  getDiwaliSaleState,
  type DiwaliSaleState,
} from "@/lib/config";
import { triggerCrackerBurst, HeroCrackerFireworks } from "@/components/FestiveCrackerBurst";

/**
 * Hub hero — full-bleed Diwali Sale Hero Banner (100svh minus announcement bar).
 *
 * Strictly preserves the custom AI-generated RC car hero background images:
 *   - Desktop: `/landing/diwali-pre-desktop.webp` & `/landing/diwali-live-desktop.webp`
 *   - Mobile:  `/landing/diwali-pre-mobile.webp`  & `/landing/diwali-live-mobile.webp`
 *
 * Supports three automatic campaign states driven by `DIWALI_SALE` (Asia/Kolkata IST):
 *   - State A ("pre"):   Before 2026-11-06T09:00:00+05:30 ("DIWALI SALE STARTS IN")
 *   - State B ("live"):  2026-11-06T09:00:00+05:30 to 2026-11-16T09:00:00+05:30 ("DIWALI SALE ENDS IN")
 *   - State C ("ended"): From 2026-11-16T09:00:00+05:30 onward ("DIWALI SALE HAS ENDED")
 */

const START_LABEL_IST = formatIstTimestamp(DIWALI_SALE.startMs);
const START_LABEL_UPPER = START_LABEL_IST.toUpperCase();
const END_LABEL_UPPER = formatIstTimestamp(DIWALI_SALE.endMs).toUpperCase();

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

function MotorsportCountdownStrip({
  phase,
  nowMs,
  hasMounted,
}: {
  phase: DiwaliSaleState;
  nowMs: number;
  hasMounted: boolean;
}) {
  const isPre = phase === "pre";
  const isLive = phase === "live";
  const isEnded = phase === "ended";

  const targetMs = isPre
    ? DIWALI_SALE.startMs
    : isLive
      ? DIWALI_SALE.endMs
      : 0;

  const remainingMs =
    !hasMounted || isEnded ? 0 : Math.max(0, targetMs - nowMs);

  const days = Math.floor(remainingMs / 86_400_000);
  const hours = Math.floor((remainingMs % 86_400_000) / 3_600_000);
  const mins = Math.floor((remainingMs % 3_600_000) / 60_000);
  const secs = Math.floor((remainingMs % 60_000) / 1_000);

  const units = [
    { label: "DAYS", value: days, isSeconds: false },
    { label: "HOURS", value: hours, isSeconds: false },
    { label: "MINS", value: mins, isSeconds: false },
    { label: "SECS", value: secs, isSeconds: true },
  ] as const;

  const headingText = isPre
    ? "DIWALI SALE STARTS IN"
    : isLive
      ? "DIWALI SALE ENDS IN"
      : "DIWALI SALE HAS ENDED";

  // Accessible label avoids announcing every second tick to screen readers
  const accessibleSummary = isEnded
    ? "Diwali Sale has ended"
    : `${headingText}: ${days} days, ${hours} hours, ${mins} minutes remaining`;

  return (
    <div
      role="timer"
      aria-label={accessibleSummary}
      aria-live="off"
      aria-atomic="true"
      data-sale-state={phase}
      className="mt-3 w-full max-w-[340px] sm:mt-4 sm:max-w-[400px]"
    >
      {/* Status Overline (Completely Unboxed — Crisp text directly on hero) */}
      <div className="flex items-center justify-between gap-1.5 pb-1 sm:gap-2 sm:pb-1.5">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          {isPre && (
            <span
              aria-hidden
              className="h-2 w-2 shrink-0 rounded-full bg-brand-red animate-pulse motion-reduce:animate-none"
            />
          )}
          {isLive && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-red px-2 py-0.5 font-sans text-[8px] font-extrabold uppercase leading-none tracking-[0.1em] text-white sm:text-[9px] sm:tracking-[0.12em]">
              <span
                aria-hidden
                className="h-1.5 w-1.5 rounded-full bg-white animate-pulse motion-reduce:animate-none"
              />
              SALE LIVE
            </span>
          )}
          {isEnded && (
            <span
              aria-hidden
              className="h-2 w-2 shrink-0 rounded-full bg-white/40"
            />
          )}
          <span className="truncate font-sans text-[10px] font-extrabold uppercase tracking-[0.12em] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] sm:text-[11px] sm:tracking-[0.14em]">
            {headingText}
          </span>
        </div>

        <span
          className={`shrink-0 rounded-full px-2 py-0.5 font-sans text-[8px] font-bold uppercase tracking-wider tabular-nums sm:text-[10px] ${
            isLive ? "hidden min-[400px]:inline-block" : "inline-block"
          } ${
            isEnded
              ? "bg-white/15 text-white/60"
              : "bg-brand-red/25 border border-brand-red/50 text-white font-semibold"
          }`}
        >
          {isPre
            ? START_LABEL_UPPER
            : isLive
              ? END_LABEL_UPPER
              : "OFFER CLOSED"}
        </span>
      </div>

      {/* 4 Unboxed Countdown Digit Columns with Colons (NO white box card) */}
      <div className="flex items-center gap-2 pt-1 sm:gap-3 sm:pt-1.5">
        {units.map((u, idx) => {
          const isActiveSecs = u.isSeconds && !isEnded;
          const nextIsActiveSecs = idx === 2 && !isEnded;

          return (
            <div key={u.label} className="contents">
              <div className="flex flex-1 flex-col items-center text-center">
                <span
                  className={`block min-w-[2ch] font-display text-3xl font-black leading-none tracking-tight tabular-nums drop-shadow-[0_3px_12px_rgba(0,0,0,0.9)] sm:text-5xl ${
                    isEnded
                      ? "text-white/40"
                      : isActiveSecs
                        ? "text-brand-red drop-shadow-[0_0_16px_rgba(225,29,42,0.6)]"
                        : "text-white"
                  }`}
                >
                  {hasMounted ? pad2(u.value) : "00"}
                </span>

                <span
                  className={`mt-1 block font-sans text-[8px] uppercase tracking-[0.18em] drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] sm:text-[10px] ${
                    isEnded
                      ? "font-semibold text-white/40"
                      : isActiveSecs
                        ? "font-extrabold text-brand-red"
                        : "font-bold text-white/75"
                  }`}
                >
                  {u.label}
                </span>
              </div>

              {idx < units.length - 1 && (
                <div
                  aria-hidden
                  className={`select-none pb-3 font-display text-xl font-bold sm:pb-4 sm:text-3xl ${
                    isEnded
                      ? "text-white/20"
                      : nextIsActiveSecs
                        ? "text-brand-red animate-pulse motion-reduce:animate-none"
                        : "text-white/40"
                  }`}
                >
                  :
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function HubHero() {
  const [hasMounted, setHasMounted] = useState(false);
  const [nowMs, setNowMs] = useState<number>(DIWALI_SALE.startMs);
  const [devOverrideState, setDevOverrideState] =
    useState<DiwaliSaleState | null>(null);
  const [showDevControls, setShowDevControls] = useState(false);

  const simOffsetRef = useRef<number>(0);

  useEffect(() => {
    let initialOffset = 0;

    if (process.env.NODE_ENV === "development" && typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const qSale = params.get("sale");
      if (qSale === "pre" || qSale === "live" || qSale === "ended") {
        setDevOverrideState(qSale);
      }

      const qSimNow = params.get("simNow");
      if (qSimNow) {
        const parsed = Number.isNaN(Number(qSimNow))
          ? new Date(qSimNow).getTime()
          : Number(qSimNow);
        if (!Number.isNaN(parsed) && parsed > 0) {
          initialOffset = parsed - Date.now();
        }
      }

      if (params.get("devControls") === "1") {
        setShowDevControls(true);
      }
    }

    simOffsetRef.current = initialOffset;
    setNowMs(Date.now() + simOffsetRef.current);
    setHasMounted(true);

    const tick = () => {
      setNowMs(Date.now() + simOffsetRef.current);
    };

    const id = window.setInterval(tick, 250);
    const onVisibility = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", tick);

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", tick);
    };
  }, []);

  // Compute effective timestamp and campaign state.
  // When devOverrideState is set in development, map it to an active ticking clock
  // inside that state's window so the preview ticks realistically every second.
  const effectiveNowMs = (() => {
    if (!devOverrideState) return nowMs;
    if (devOverrideState === "pre") {
      if (nowMs < DIWALI_SALE.startMs) return nowMs;
      const intoDay = nowMs % 86_400_000;
      return DIWALI_SALE.startMs - (86_400_000 - intoDay);
    }
    if (devOverrideState === "live") {
      if (nowMs >= DIWALI_SALE.startMs && nowMs < DIWALI_SALE.endMs) {
        return nowMs;
      }
      const elapsedInDay =
        ((nowMs - DIWALI_SALE.startMs) % 86_400_000 + 86_400_000) % 86_400_000;
      return DIWALI_SALE.startMs + elapsedInDay;
    }
    return DIWALI_SALE.endMs + 1_000;
  })();

  const activePhase: DiwaliSaleState = hasMounted
    ? devOverrideState ?? getDiwaliSaleState(effectiveNowMs)
    : "pre";

  const isPre = activePhase === "pre";
  const isLive = activePhase === "live";
  const isEnded = activePhase === "ended";

  const desktopSrc = isLive
    ? "/landing/diwali-live-desktop.webp"
    : "/landing/diwali-pre-desktop.webp";
  const mobileSrc = isLive
    ? "/landing/diwali-live-mobile.webp"
    : "/landing/diwali-pre-mobile.webp";

  const alt = isPre
    ? `Diwali Mega RC Sale starts ${START_LABEL_IST} — 70% to 79% Off All Products`
    : isLive
      ? "Diwali Mega RC Sale Live Now — 70% to 79% Off All Products"
      : "Pocket RC Cars — Die-Cast Mini Drift, Monster Trucks & 1:16 Pro Drift Lineup";

  const mobileImgProps = getImageProps({
    src: mobileSrc,
    alt,
    width: 1054,
    height: 1492,
    sizes: "100vw",
  }).props;

  const desktopImgProps = getImageProps({
    src: desktopSrc,
    alt,
    width: 1672,
    height: 941,
    sizes: "100vw",
  }).props;

  return (
    <section
      aria-label="Diwali Sale & Featured RC Cars"
      className="relative bg-zinc-950"
    >
      <link
        rel="preload"
        as="image"
        href={mobileImgProps.src}
        imageSrcSet={mobileImgProps.srcSet}
        imageSizes={mobileImgProps.sizes}
        media="(max-width: 639px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href={desktopImgProps.src}
        imageSrcSet={desktopImgProps.srcSet}
        imageSizes={desktopImgProps.sizes}
        media="(min-width: 640px)"
        fetchPriority="high"
      />

      {/* Top scrim — keeps the transparent white header legible */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-24 bg-gradient-to-b from-black/60 to-transparent" />

      {/* Development-only state switcher (hidden on public production page & unless ?devControls=1) */}
      {process.env.NODE_ENV === "development" && showDevControls && (
        <div className="fixed bottom-4 left-14 z-50 flex items-center gap-1 rounded-full border border-white/20 bg-black/90 p-1 text-[11px] font-mono font-bold text-white shadow-xl backdrop-blur-md">
          {(["pre", "live", "ended"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setDevOverrideState(st)}
              className={`rounded-full px-2.5 py-1 uppercase transition cursor-pointer ${
                activePhase === st
                  ? "bg-brand-red text-white"
                  : "text-white/70 hover:text-white"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      )}

      <div className="relative h-[calc(100svh-2rem)] min-h-[540px] w-full overflow-hidden bg-zinc-950">
        {/* Mobile Hero Background (< 640px) — Strictly preserved */}
        <Image
          src={mobileSrc}
          alt={alt}
          width={1054}
          height={1492}
          sizes="100vw"
          priority
          fetchPriority="high"
          className="h-full w-full object-cover object-center sm:hidden"
        />

        {/* Desktop Hero Background (>= 640px) — Strictly preserved */}
        <Image
          src={desktopSrc}
          alt={alt}
          width={1672}
          height={941}
          sizes="100vw"
          priority
          fetchPriority="high"
          className="hidden h-full w-full object-cover object-center sm:block"
        />

        {/* Subtle gradient scrim for crisp text legibility without obscuring the RC cars */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/80 via-black/35 to-black/25 sm:bg-gradient-to-r sm:from-black/85 sm:via-black/45 sm:to-transparent"
        />

        {/* Atmospheric Diwali Cracker Fireworks bursting in the night sky */}
        <HeroCrackerFireworks />

        {/* Single Unified Content Overlay & Motorsport Countdown Strip */}
        <div className="absolute inset-x-0 top-14 z-20 mx-auto flex max-w-7xl items-start px-3.5 min-[375px]:px-5 sm:inset-0 sm:items-center sm:px-8 lg:px-14">
          <div className="relative w-full max-w-md text-left sm:max-w-xl">
            {/* Ambient Festive Floating Sparkles (Pure CSS composited, respects reduced-motion) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-8 -left-4 sm:-top-10 sm:-left-8 text-amber-300"
            >
              <span className="festive-twinkle inline-block opacity-75">✦</span>
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 right-8 sm:-top-8 sm:right-16 text-amber-400"
            >
              <span className="festive-twinkle-delay-1 inline-block text-xs opacity-60">✨</span>
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-28 -right-4 sm:top-24 sm:-right-8 text-amber-300"
            >
              <span className="festive-twinkle-delay-2 inline-block text-xs opacity-70">✦</span>
            </div>

            {/* 1. Diwali Sale Promotional Headline (White + Red RC + Yellow SALE) */}
            <h1 className="font-display text-[24px] min-[375px]:text-[28px] font-black uppercase leading-[0.98] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)] sm:text-5xl lg:text-6xl">
              {isLive ? (
                <>
                  10-DAY DIWALI{" "}
                  <span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-500 bg-clip-text text-transparent">
                    CLEARANCE
                  </span>
                </>
              ) : (
                <>
                  DIWALI MEGA <span className="text-brand-red">RC</span>{" "}
                  <span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-500 bg-clip-text text-transparent">
                    SALE
                  </span>
                </>
              )}
            </h1>

            {/* 2. Discount Headline Badge (Clean dark glass + Brand Red tag + Diya accent) */}
            <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-black/60 px-3 py-1 text-white shadow-md backdrop-blur-md sm:mt-3.5 sm:px-4 sm:py-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-red px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white sm:text-xs">
                <span aria-hidden className="text-[11px] leading-none">🪔</span>
                {isEnded ? "FROM ₹999" : "70% – 79% OFF"}
              </span>
              <span className="text-[11px] min-[375px]:text-xs font-extrabold uppercase tracking-wider text-white sm:text-sm">
                {isEnded ? "DIE-CAST & PRO DRIFT RC" : "ALL PRODUCTS"}
              </span>
              <span aria-hidden className="text-[9px] text-amber-300/80 font-bold uppercase tracking-wider hidden min-[420px]:inline-block">
                · FESTIVE EDITION
              </span>
            </div>

            {/* 3. Pure Unboxed Motorsport Countdown Strip (Zero White Box) */}
            <MotorsportCountdownStrip
              phase={activePhase}
              nowMs={effectiveNowMs}
              hasMounted={hasMounted}
            />

            {/* 4. Main Red CTA Button (Festive glow pulse + Smooth scroll to store section) */}
            <div className="mt-3 flex items-center sm:mt-5">
              <a
                href="#hub-shop"
                onClick={(e) => {
                  e.preventDefault();
                  triggerCrackerBurst(e.clientX, e.clientY);
                  const el = document.getElementById("hub-shop");
                  if (el) {
                    el.scrollIntoView({ behavior: "smooth", block: "start" });
                    window.history.pushState(null, "", "#hub-shop");
                  } else {
                    window.location.hash = "hub-shop";
                  }
                }}
                className="group relative inline-flex items-center gap-2 rounded-full bg-brand-red px-5 py-2.5 text-xs min-[375px]:text-sm font-bold text-white shadow-[0_8px_24px_rgba(225,29,42,0.45)] transition-all hover:bg-brand-red-hover sm:px-7 sm:py-3.5 sm:text-base cursor-pointer festive-glow-pulse"
              >
                {/* Subtle corner cracker sparkle on hover */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-1.5 -right-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 text-amber-300"
                >
                  ✨
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1 -left-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100 text-amber-300 text-[10px]"
                >
                  ✦
                </span>

                <span>
                  {isPre
                    ? "Explore Diwali Deals · From ₹999"
                    : isLive
                      ? "Shop Diwali Sale · 79% OFF"
                      : "Shop All RC Cars · From ₹999"}
                </span>
                <span
                  aria-hidden
                  className="transition-transform group-hover:translate-x-1"
                >
                  →
                </span>
              </a>
            </div>
          </div>
        </div>

        {/* Subtle Diwali Anaar / Sparkler Embers rising from the diya glow */}
        <div aria-hidden className="pointer-events-none absolute bottom-10 right-16 hidden lg:block z-20">
          <span className="festive-ember absolute -left-4 bottom-0 block h-2 w-2 rounded-full bg-amber-300" style={{ ["--drift" as string]: "16px", ["--duration" as string]: "2.8s", ["--delay" as string]: "0.2s" }} />
          <span className="festive-ember absolute left-4 bottom-2 block h-1.5 w-1.5 rounded-full bg-orange-400" style={{ ["--drift" as string]: "-12px", ["--duration" as string]: "2.2s", ["--delay" as string]: "0.9s" }} />
          <span className="festive-ember absolute left-10 bottom-0 block h-2 w-2 rounded-full bg-yellow-300" style={{ ["--drift" as string]: "10px", ["--duration" as string]: "3.1s", ["--delay" as string]: "1.5s" }} />
          <span className="festive-ember absolute left-16 bottom-3 block h-1.5 w-1.5 rounded-full bg-amber-400" style={{ ["--drift" as string]: "-18px", ["--duration" as string]: "2.5s", ["--delay" as string]: "2.0s" }} />
        </div>
      </div>
    </section>
  );
}
