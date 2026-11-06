"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Gift } from "lucide-react";
import {
  DIWALI_SALE,
  formatIstTimestamp,
  getDiwaliSaleState,
  type DiwaliSaleState,
} from "@/lib/config";
import { triggerCrackerBurst, HeroCrackerFireworks } from "@/components/FestiveCrackerBurst";
import { SparkleStar, DiyaIcon } from "@/components/FestiveIcons";

/**
 * Hub hero — full-bleed Diwali Side-Scrolling Hero Banner (100svh minus announcement bar).
 *
 * Supports horizontal swipe / side-scroll between 2 festive promotional banners:
 *   - Slide 0: Diwali Mega RC Sale & Countdown Timer (starts Nov 7, 70%–79% off)
 *   - Slide 1: Diwali ₹5,000 Gift Hamper Lucky Draw ("Buy for ₹10K+ & Win ₹5K Gifts - 10 Lucky Winners")
 *
 * Side scroll type:
 *   - Native 60fps CSS scroll-snap on mobile and desktop
 *   - Auto-rolls smoothly every 6.5 seconds (pauses on hover/touch)
 *   - Clean bottom indicator pills + desktop left/right chevrons
 *   - Fully accessible with prefers-reduced-motion support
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
      className="mt-2.5 w-full max-w-[340px] sm:mt-3.5 sm:max-w-[400px]"
    >
      {/* Status Overline */}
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

      {/* 4 Digit Columns with Colons */}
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
  const [activeSlide, setActiveSlide] = useState(0);
  const [devOverrideState, setDevOverrideState] =
    useState<DiwaliSaleState | null>(null);
  const [showDevControls, setShowDevControls] = useState(false);

  const carouselRef = useRef<HTMLDivElement>(null);
  const simOffsetRef = useRef<number>(0);

  // Smooth slide navigation
  const scrollToSlide = useCallback((index: number) => {
    const el = carouselRef.current;
    if (!el) return;
    const targetIdx = (index + 2) % 2;
    el.scrollTo({ left: targetIdx * el.clientWidth, behavior: "smooth" });
    setActiveSlide(targetIdx);
  }, []);

  // Horizontal Side-Scroll Auto-Roll (6.5s interval, pauses on touch/pointerdown)
  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let paused = false;
    const pause = () => (paused = true);
    const resume = () => (paused = false);
    const evPause = ["pointerdown", "mouseenter", "touchstart"] as const;
    const evResume = ["pointerup", "pointercancel", "mouseleave", "touchend"] as const;
    evPause.forEach((e) => el.addEventListener(e, pause, { passive: true }));
    evResume.forEach((e) => el.addEventListener(e, resume, { passive: true }));

    const onScroll = () => {
      const w = el.clientWidth;
      if (w) {
        const idx = Math.round(el.scrollLeft / w);
        setActiveSlide(idx);
      }
    };
    el.addEventListener("scroll", onScroll, { passive: true });

    const timer = setInterval(() => {
      if (paused) return;
      const w = el.clientWidth;
      if (!w) return;
      const cur = Math.round(el.scrollLeft / w);
      const next = (cur + 1) % 2;
      el.scrollTo({ left: next * w, behavior: "smooth" });
    }, 6500);

    return () => {
      clearInterval(timer);
      el.removeEventListener("scroll", onScroll);
      evPause.forEach((e) => el.removeEventListener(e, pause));
      evResume.forEach((e) => el.removeEventListener(e, resume));
    };
  }, []);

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

  const handleCtaClick = (e: React.MouseEvent) => {
    e.preventDefault();
    triggerCrackerBurst(e.clientX, e.clientY);
    const el = document.getElementById("hub-shop");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.pushState(null, "", "#hub-shop");
    } else {
      window.location.hash = "hub-shop";
    }
  };

  return (
    <section
      aria-label="Diwali Sale & Festive Offers"
      className="relative bg-zinc-950 group/hero select-none"
    >
      {/* High-priority asset preloads for both slides */}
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

      {/* Top scrim — keeps the transparent white header legible over both slides */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-24 bg-gradient-to-b from-black/65 to-transparent" />

      {/* Development-only state switcher */}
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

      {/* Side Scroll Chevron Arrows (Desktop md+ only, touch screens use native swipe) */}
      <button
        type="button"
        aria-label="Previous Slide"
        onClick={() => scrollToSlide(activeSlide - 1)}
        className="absolute left-3 top-1/2 -translate-y-1/2 z-30 hidden md:flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-md transition-all hover:border-amber-400 hover:bg-black/80 hover:text-amber-300 hover:scale-105 active:scale-95 cursor-pointer shadow-lg"
      >
        <ChevronLeft size={22} strokeWidth={2.5} />
      </button>

      <button
        type="button"
        aria-label="Next Slide"
        onClick={() => scrollToSlide(activeSlide + 1)}
        className="absolute right-3 top-1/2 -translate-y-1/2 z-30 hidden md:flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-md transition-all hover:border-amber-400 hover:bg-black/80 hover:text-amber-300 hover:scale-105 active:scale-95 cursor-pointer shadow-lg"
      >
        <ChevronRight size={22} strokeWidth={2.5} />
      </button>

      {/* =========================================================================
          HORIZONTAL SIDE-SCROLL RAIL (2 Full-Bleed Snap Slides)
          ========================================================================= */}
      <div
        ref={carouselRef}
        className="no-scrollbar flex w-full h-[calc(100svh-2rem)] min-h-[540px] snap-x snap-mandatory overflow-x-auto overflow-y-hidden scroll-smooth"
      >
        {/* =====================================================================
            SLIDE 0: DIWALI MEGA RC SALE COUNTDOWN BANNER
            ===================================================================== */}
        <div className="relative h-full w-full shrink-0 snap-center overflow-hidden bg-zinc-950">
          {/* Mobile Background */}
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

          {/* Desktop Background */}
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

          {/* Subtle gradient scrim */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/80 via-black/35 to-black/25 sm:bg-gradient-to-r sm:from-black/85 sm:via-black/45 sm:to-transparent"
          />

          {/* Atmospheric Fireworks */}
          <HeroCrackerFireworks />

          {/* Content Overlay */}
          <div className="absolute inset-x-0 top-14 z-20 mx-auto flex max-w-7xl items-start px-3.5 min-[375px]:px-5 sm:inset-0 sm:items-center sm:px-8 lg:px-14">
            <div className="relative w-full max-w-md text-left sm:max-w-xl">
              {/* Ambient Sparkles */}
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

              {/* 1. Headline */}
              <h1 className="font-display text-[24px] min-[375px]:text-[28px] font-black uppercase leading-[0.98] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)] sm:text-5xl lg:text-6xl">
                {isLive ? (
                  <>
                    DIWALI MEGA{" "}
                    <span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-500 bg-clip-text text-transparent">
                      CELEBRATION SALE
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

              {/* 2. Discount Badge */}
              <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-black/60 px-3 py-1 text-white shadow-md backdrop-blur-md sm:mt-3 sm:px-4 sm:py-1.5">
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

              {/* 3. Countdown Strip */}
              <MotorsportCountdownStrip
                phase={activePhase}
                nowMs={effectiveNowMs}
                hasMounted={hasMounted}
              />

              {/* 4. CTA Button */}
              <div className="mt-3 flex items-center sm:mt-5">
                <a
                  href="#hub-shop"
                  onClick={handleCtaClick}
                  className="group relative inline-flex items-center gap-2 rounded-full bg-brand-red px-5 py-2.5 text-xs min-[375px]:text-sm font-bold text-white shadow-[0_8px_24px_rgba(225,29,42,0.45)] transition-all hover:bg-brand-red-hover sm:px-7 sm:py-3.5 sm:text-base cursor-pointer festive-glow-pulse"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-1.5 -right-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 text-amber-300"
                  >
                    ✨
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

          {/* Sparkler Embers */}
          <div aria-hidden className="pointer-events-none absolute bottom-12 right-16 hidden lg:block z-20">
            <span className="festive-ember absolute -left-4 bottom-0 block h-2 w-2 rounded-full bg-amber-300" style={{ ["--drift" as string]: "16px", ["--duration" as string]: "2.8s", ["--delay" as string]: "0.2s" }} />
            <span className="festive-ember absolute left-4 bottom-2 block h-1.5 w-1.5 rounded-full bg-orange-400" style={{ ["--drift" as string]: "-12px", ["--duration" as string]: "2.2s", ["--delay" as string]: "0.9s" }} />
            <span className="festive-ember absolute left-10 bottom-0 block h-2 w-2 rounded-full bg-yellow-300" style={{ ["--drift" as string]: "10px", ["--duration" as string]: "3.1s", ["--delay" as string]: "1.5s" }} />
          </div>
        </div>

        {/* =====================================================================
            SLIDE 1: DIWALI ₹5,000 GIFT HAMPER LUCKY DRAW BANNER (BUY 10K+ OFFER)
            ===================================================================== */}
        <div className="relative h-full w-full shrink-0 snap-center overflow-hidden bg-zinc-950">
          {/* Mobile Background */}
          <Image
            src="/landing/diwali-gift10k-mobile.webp"
            alt="Diwali Special Offer: Buy for more than ₹10,000 and get a chance to win ₹5,000 worth gifts. Only 10 lucky customers!"
            width={1080}
            height={1920}
            sizes="100vw"
            loading="lazy"
            className="h-full w-full object-cover object-center sm:hidden"
          />

          {/* Desktop Background */}
          <Image
            src="/landing/diwali-gift10k-desktop.webp"
            alt="Diwali Special Offer: Buy for more than ₹10,000 and get a chance to win ₹5,000 worth gifts. Only 10 lucky customers!"
            width={1920}
            height={1080}
            sizes="100vw"
            loading="lazy"
            className="hidden h-full w-full object-cover object-center sm:block"
          />

          {/* Subtle gradient scrim */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/85 via-black/45 to-black/30 sm:bg-gradient-to-r sm:from-black/90 sm:via-black/55 sm:to-transparent"
          />

          {/* Atmospheric Fireworks */}
          <HeroCrackerFireworks />

          {/* Content Overlay */}
          <div className="absolute inset-x-0 top-14 z-20 mx-auto flex max-w-7xl items-start px-3.5 min-[375px]:px-5 sm:inset-0 sm:items-center sm:px-8 lg:px-14">
            <div className="relative w-full max-w-md text-left sm:max-w-xl">
              {/* Top Festive Badge */}
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-black/70 px-3 py-1 text-white shadow-lg backdrop-blur-md mb-2 sm:mb-3">
                <Gift size={13} className="text-amber-400" />
                <span className="font-sans text-[10px] font-extrabold uppercase tracking-wider text-amber-300 sm:text-xs">
                  DIWALI DHAMAKA LUCKY DRAW
                </span>
                <span className="text-[9px] font-bold text-white/70 uppercase tracking-wider hidden min-[400px]:inline-block">
                  · 10 WINNERS ONLY
                </span>
              </div>

              {/* Main Headline */}
              <h2 className="font-display text-[24px] min-[375px]:text-[28px] font-black uppercase leading-[0.98] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)] sm:text-5xl lg:text-6xl">
                BUY FOR <span className="text-brand-red">₹10,000+</span>
                <br />
                <span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 bg-clip-text text-transparent">
                  WIN ₹5,000 GIFTS!
                </span>
              </h2>

              {/* Offer Key Highlights */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 sm:mt-3.5 sm:gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 backdrop-blur-sm sm:px-3 sm:py-1 sm:text-xs">
                  <SparkleStar size={11} className="festive-twinkle" />
                  <span>10 Lucky Customers</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/60 px-2.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm sm:px-3 sm:py-1 sm:text-xs">
                  <span>🎁 ₹5K RC Gift Hamper</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/60 px-2.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm sm:px-3 sm:py-1 sm:text-xs hidden min-[400px]:inline-flex">
                  <span>Auto-Entered on Checkout</span>
                </span>
              </div>

              {/* Explanatory Copy */}
              <p className="mt-2.5 max-w-md text-xs leading-relaxed text-white/85 sm:mt-3 sm:text-sm lg:text-base drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
                Shop gift-ready RC cars, pro drift racers, or bundles above ₹10,000. 10 lucky customers will be randomly selected to win a luxury ₹5,000 Diwali RC gift pack!
              </p>

              {/* Trust Sub-strip */}
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-white/70 sm:text-xs">
                <span>⚡ Bangalore 24-hr dispatch</span>
                <span>•</span>
                <span>📦 Pan-India COD</span>
                <span>•</span>
                <span>🛡️ 7-Day Replacement</span>
              </div>

              {/* Action Button */}
              <div className="mt-3.5 flex items-center sm:mt-5">
                <a
                  href="#hub-shop"
                  onClick={handleCtaClick}
                  className="group relative inline-flex items-center gap-2 rounded-full bg-brand-red px-5 py-2.5 text-xs min-[375px]:text-sm font-bold text-white shadow-[0_8px_24px_rgba(225,29,42,0.45)] transition-all hover:bg-brand-red-hover sm:px-7 sm:py-3.5 sm:text-base cursor-pointer festive-glow-pulse"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-1.5 -right-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 text-amber-300"
                  >
                    ✨
                  </span>
                  <span>Shop & Qualify for ₹5K Gift</span>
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
        </div>
      </div>

      {/* =========================================================================
          BOTTOM SLIDE INDICATORS (DIWALI SALE | WIN ₹5K GIFTS)
          ========================================================================= */}
      <div className="absolute bottom-4 sm:bottom-6 inset-x-0 z-30 flex items-center justify-center gap-2 px-4 pointer-events-auto">
        <button
          type="button"
          onClick={() => scrollToSlide(0)}
          aria-label="View Diwali Mega Sale Slide"
          className={`group flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all cursor-pointer backdrop-blur-md ${
            activeSlide === 0
              ? "bg-brand-red text-white shadow-[0_0_16px_rgba(225,29,42,0.6)] border border-brand-red scale-105"
              : "bg-black/60 text-white/70 border border-white/20 hover:text-white hover:border-white/40"
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${activeSlide === 0 ? "bg-white animate-pulse" : "bg-white/40"}`} />
          <span>Diwali Sale</span>
        </button>

        <button
          type="button"
          onClick={() => scrollToSlide(1)}
          aria-label="View Win ₹5,000 Gifts Lucky Draw Slide"
          className={`group flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all cursor-pointer backdrop-blur-md ${
            activeSlide === 1
              ? "bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-[0_0_16px_rgba(245,158,11,0.6)] border border-amber-300 scale-105"
              : "bg-black/60 text-white/70 border border-white/20 hover:text-white hover:border-amber-400/40"
          }`}
        >
          <Gift size={12} className={activeSlide === 1 ? "text-amber-100" : "text-amber-400"} />
          <span>Win ₹5K Gifts</span>
          <span className="hidden min-[400px]:inline-block rounded-full bg-white/20 px-1.5 py-0.2 text-[8px] font-black">
            10K+
          </span>
        </button>
      </div>
    </section>
  );
}
