"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Gamepad2,
  Tv,
  HardDrive,
  Check,
  Plus,
  Minus,
  Radio,
  Cable,
  Usb,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Truck,
  ShieldCheck,
  Banknote,
  Tag,
} from "lucide-react";
import { useCart } from "@/lib/cart-store";
import { formatINR } from "@/lib/utils";

interface OfficialEdition {
  id: string;
  slug: string;
  skuCode: string;
  variantSlug: string;
  shortName: string;
  pillLabel: string;
  gamesShort: string;
  hardwareShort: string;
  title: string;
  subtitle: string;
  popularPill?: string;
  priceINR: number;
  mrpINR: number;
  stockCount: number;
  gamesCount: string;
  emulatorsCount: string;
  outputShort: string;
  controllersDesc: string;
  storageDesc: string;
  inBoxList: string[];
  gallery: {
    src: string;
    label: string;
    isContain?: boolean;
  }[];
}

const EDITIONS: OfficialEdition[] = [
  {
    id: "s10-gamepad-520",
    slug: "s10-gamepad-520",
    skuCode: "PRC-S10-520-BLK",
    variantSlug: "black",
    shortName: "S10 Handheld",
    pillLabel: "S10 Handheld · 520 Games",
    gamesShort: "520 Classic Games",
    hardwareShort: "2.4\" LCD + TV Out",
    title: "S10 Pocket Arcade™ — 520-in-1 Handheld & TV Gamepad",
    subtitle: "Built-in 2.4\" Color Screen · Direct AV TV-Out · Rechargeable Battery",
    priceINR: 1000,
    mrpINR: 2499,
    stockCount: 40,
    gamesCount: "520 Built-In Classic 8-Bit Games",
    emulatorsCount: "Classic 8-Bit Arcade & FC Console Engine",
    outputShort: "2.4\" Color LCD Screen + AV TV-Out Cable",
    controllersDesc: "Ergonomic Dual-Grip Handheld Chassis with Front Speaker",
    storageDesc: "Built-In Flash Memory (520 Pre-Loaded Titles)",
    inBoxList: [
      "1× S10 Handheld Arcade Gamepad Console (Matte Black)",
      "1× Removable Rechargeable BL-5C Lithium-Ion Battery",
      "1× AV TV-Out Cable for Television Play",
      "1× USB Charging Cable & Retail Box",
    ],
    gallery: [
      {
        src: "/products/retro-gaming/studio/s10-podium.webp",
        label: "S10 Handheld 520-in-1 Console Studio Podium View",
      },
      {
        src: "/products/retro-gaming/studio/s10-angled-closeup.webp",
        label: "2.4\" Color LCD Screen & Arcade Controls Close-Up",
      },
      {
        src: "/products/retro-gaming/studio/s10-complete-kit.webp",
        label: "Complete Kit: S10 Console, AV TV-Out Cable, USB Cable & BL-5C Battery",
      },
    ],
  },
  {
    id: "game-stick-lite-4k",
    slug: "game-stick-lite-4k",
    skuCode: "PRC-GSL-BLK",
    variantSlug: "black",
    shortName: "Game Stick Lite",
    pillLabel: "Game Stick Lite · 10,000+ Games",
    gamesShort: "10,000+ Games",
    hardwareShort: "2× Wireless Pads",
    title: "Retro Game Stick Lite™ — Wireless TV Console (10,000+ Games)",
    subtitle: "Plug & Play HDMI TV Console · 2× 2.4GHz Wireless Dual-Shock Controllers · 9 Emulators",
    priceINR: 2000,
    mrpINR: 4999,
    stockCount: 40,
    gamesCount: "10,000+ Built-In Classic Games",
    emulatorsCount: "9 Classic Emulators (PS1, Arcade, GBA, SNES, NES, Sega)",
    outputShort: "HD HDMI 60 FPS Plug & Play Output",
    controllersDesc: "2× 2.4GHz Wireless Dual-Shock Layout Controllers (10m Range)",
    storageDesc: "64GB High-Speed MicroSD Card (Pre-Loaded)",
    inBoxList: [
      "1× Retro Game Stick Lite HDMI Console (Classic Black)",
      "2× 2.4GHz Wireless Dual-Analog Controllers",
      "1× Pre-Loaded 64GB MicroSD Card (10,000+ Classic Games)",
      "1× 2.4GHz USB Wireless Nano Receiver",
      "1× HDMI Extension Cable & USB Power Cable",
    ],
    gallery: [
      {
        src: "/products/retro-gaming/studio/lite-podium.webp",
        label: "Retro Game Stick Lite & 2× Wireless Controllers Studio View",
      },
      {
        src: "/products/retro-gaming/studio/lite-controller-closeup.webp",
        label: "2.4GHz Wireless Dual-Shock Controller Macro Close-Up",
      },
      {
        src: "/products/retro-gaming/studio/lite-dongle-cables.webp",
        label: "Game Stick Lite HDMI Console, Extender Cable, 2.4G Receiver & 64GB MicroSD",
      },
      {
        src: "/products/retro-gaming/studio/lite-lifestyle.webp",
        label: "Wireless Dual-Shock Controller in Living Room TV Setup",
      },
    ],
  },
  {
    id: "game-stick-ultra-3d",
    slug: "game-stick-ultra-3d",
    skuCode: "PRC-GSU-3D-WHT",
    variantSlug: "white",
    shortName: "RetroStick Pro 3D",
    pillLabel: "RetroStick Pro 3D · 30,000+ Games",
    gamesShort: "30,000+ Games",
    hardwareShort: "2× PS5-Style Pads · 3D",
    title: "RetroStick Pro 3D™ — Wireless TV Console (30,000+ Games)",
    subtitle: "Upgraded 3D Arcade Chip · 18 Emulators · 2× Ergonomic Wireless Controllers",
    popularPill: "Most Popular",
    priceINR: 2499,
    mrpINR: 5999,
    stockCount: 40,
    gamesCount: "30,000+ Classic & 3D Arcade Games",
    emulatorsCount: "18 Emulators (PS1 3D, PSP, N64, Arcade, NeoGeo, GBA, SNES)",
    outputShort: "HD 1080p 60 FPS HDMI Plug & Play Output",
    controllersDesc: "2× 2.4GHz Ergonomic PS5-Style Wireless Controllers (Arctic White)",
    storageDesc: "128GB High-Speed MicroSD Card (Pre-Loaded)",
    inBoxList: [
      "1× RetroStick Pro 3D HDMI TV Console (Arctic White)",
      "2× Ergonomic PS5-Style 2.4GHz Wireless Controllers",
      "1× Pre-Loaded High-Speed MicroSD Card (30,000+ Games)",
      "1× 2.4GHz USB Wireless Nano Receiver",
      "1× HDMI Extension Cable, USB Power Cable & User Manual",
    ],
    gallery: [
      {
        src: "/products/retro-gaming/studio/pro-podium.webp",
        label: "RetroStick Pro 3D & 2× Arctic White Wireless Controllers Studio View",
      },
      {
        src: "/products/retro-gaming/studio/pro-lifestyle.webp",
        label: "Arctic White Wireless Controller in Living Room TV Setup",
      },
      {
        src: "/products/retro-gaming/studio/pro-dual-flatlay.webp",
        label: "2× Arctic White PS5-Style 2.4GHz Wireless Controllers",
      },
      {
        src: "/products/retro-gaming/studio/pro-controller-closeup.webp",
        label: "Ergonomic Dual-Tone Wireless Controller Macro Close-Up",
      },
      {
        src: "/products/retro-gaming/studio/pro-dongle-cables.webp",
        label: "Game Stick Pro HDMI Console, Extender Cable, 2.4G Receiver & MicroSD",
      },
    ],
  },
];

const BOX_ITEMS = [
  { title: "HDMI Game Stick", sub: "Plug & Play Console", icon: Tv },
  { title: "2× Wireless Pads", sub: "2.4GHz Dual Analog", icon: Gamepad2 },
  { title: "MicroSD Library", sub: "Up to 30,000+ Games", icon: HardDrive },
  { title: "2.4G Receiver", sub: "Low-Latency Dongle", icon: Radio },
  { title: "HDMI Extender", sub: "Flexible TV Fit", icon: Cable },
  { title: "USB Power Cable", sub: "100% Pre-Tested", icon: Usb },
];

const GAME_CARDS = [
  {
    title: "Tekken 3",
    sub: "2-Player Arcade Versus",
    sys: "PS1",
    perf: "60 FPS",
    genre: "Fighting",
    img: "/products/retro-gaming/stitch-light/light-asset-4.jpg",
  },
  {
    title: "Super Mario World",
    sub: "Instant Save States",
    sys: "SNES",
    perf: "60 FPS",
    genre: "Platformer",
    img: "/products/retro-gaming/stitch-light/light-asset-5.jpg",
  },
  {
    title: "GTA: Vice City Stories",
    sub: "3D Accelerated Engine",
    sys: "PSP 3D",
    perf: "HD Output",
    genre: "Open World",
    img: "/products/retro-gaming/stitch-light/light-asset-7.jpg",
  },
  {
    title: "Street Fighter II",
    sub: "Original Arcade ROM",
    sys: "Arcade",
    perf: "60 FPS",
    genre: "Fighting",
    img: "/products/retro-gaming/stitch-light/light-asset-8.jpg",
  },
  {
    title: "Road Rash",
    sub: "Classic Soundtrack & Action",
    sys: "PS1",
    perf: "60 FPS",
    genre: "Racing",
    img: "/products/retro-gaming/stitch-light/light-asset-9.jpg",
  },
  {
    title: "Contra",
    sub: "2-Player Couch Co-Op",
    sys: "NES",
    perf: "60 FPS",
    genre: "Run & Gun",
    img: "/products/retro-gaming/stitch-light/light-asset-6.jpg",
  },
  {
    title: "Metal Slug X",
    sub: "Unlimited Arcade Credits",
    sys: "NeoGeo",
    perf: "60 FPS",
    genre: "Shooter",
    img: "/products/retro-gaming/stitch-light/light-asset-10.jpg",
  },
  {
    title: "Mortal Kombat",
    sub: "2-Player Tournament",
    sys: "Arcade",
    perf: "60 FPS",
    genre: "Fighting",
    img: "/products/retro-gaming/stitch-light/light-asset-11.jpg",
  },
];

export default function RetroGamingShowcase() {
  const [editionIdx, setEditionIdx] = useState<number>(2);
  const [activeThumb, setActiveThumb] = useState<number>(0);
  const [qty, setQty] = useState<number>(1);
  const [addedToast, setAddedToast] = useState<boolean>(false);
  const [showStickyBar, setShowStickyBar] = useState<boolean>(false);
  const gamesRailRef = useRef<HTMLDivElement>(null);
  const mainGalleryRef = useRef<HTMLDivElement>(null);
  const thumbStripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setShowStickyBar(window.scrollY > 620);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const addItem = useCart((s) => s.add);
  const openCart = useCart((s) => s.open);
  const router = useRouter();

  const edition = EDITIONS[editionIdx];
  const savingsINR = edition.mrpINR - edition.priceINR;
  const offPct = Math.round((savingsINR / edition.mrpINR) * 100);

  const syncThumbStrip = (idx: number) => {
    const strip = thumbStripRef.current;
    if (!strip) return;
    const btn = strip.children[idx] as HTMLElement | undefined;
    if (!btn) return;
    const targetLeft = btn.offsetLeft - strip.clientWidth / 2 + btn.clientWidth / 2;
    strip.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
  };

  const goToGallerySlide = (idx: number) => {
    const len = edition.gallery.length;
    const nextIdx = ((idx % len) + len) % len;
    setActiveThumb(nextIdx);
    const track = mainGalleryRef.current;
    if (track && track.clientWidth > 0) {
      track.scrollTo({ left: nextIdx * track.clientWidth, behavior: "smooth" });
    }
    syncThumbStrip(nextIdx);
  };

  const handleMainGalleryScroll = () => {
    const track = mainGalleryRef.current;
    if (!track || track.clientWidth === 0) return;
    const idx = Math.round(track.scrollLeft / track.clientWidth);
    if (idx >= 0 && idx < edition.gallery.length && idx !== activeThumb) {
      setActiveThumb(idx);
      syncThumbStrip(idx);
    }
  };

  const selectEdition = (idx: number) => {
    setEditionIdx(idx);
    setActiveThumb(0);
    if (mainGalleryRef.current) {
      mainGalleryRef.current.scrollTo({ left: 0, behavior: "instant" as ScrollBehavior });
    }
    if (thumbStripRef.current) {
      thumbStripRef.current.scrollTo({ left: 0, behavior: "instant" as ScrollBehavior });
    }
  };

  const handleAddToCart = () => {
    addItem(edition.id, edition.variantSlug, qty, edition.stockCount);
    setAddedToast(true);
    openCart();
    setTimeout(() => setAddedToast(false), 1800);
  };

  const handleBuyNow = (targetEdition: OfficialEdition = edition, quantity: number = qty) => {
    addItem(targetEdition.id, targetEdition.variantSlug, quantity, targetEdition.stockCount);
    router.push("/checkout");
  };

  const scrollGamesRail = (dir: -1 | 1) => {
    const rail = gamesRailRef.current;
    if (!rail) return;
    rail.scrollBy({ left: dir * 300, behavior: "smooth" });
  };

  return (
    <div className="w-full bg-white text-[#151515] pb-10 sm:pb-16">
      {/* ── 1. ABOVE THE FOLD: CLEAN MINIMALIST STUDIO GALLERY & BUY-BOX ── */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-4 pb-8 sm:pt-8 sm:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-start">
          {/* Left Column (6 Cols): Clean 12px Rounded Studio Podium Gallery + Minimal Pagination + Thumbnail Strip */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 flex flex-col gap-3">
            <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-[#F7F5F0] shadow-xs">
              <div
                ref={mainGalleryRef}
                onScroll={handleMainGalleryScroll}
                tabIndex={0}
                role="region"
                aria-roledescription="carousel"
                aria-label={`${edition.shortName} product gallery`}
                style={{
                  overscrollBehaviorX: "contain",
                  touchAction: "manipulation",
                }}
                className="no-scrollbar flex w-full h-full overflow-x-auto snap-x snap-mandatory"
              >
                {edition.gallery.map((img, i) => (
                  <div
                    key={img.src + i}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`${i + 1} of ${edition.gallery.length}`}
                    className="relative w-full h-full flex-[0_0_100%] snap-center"
                  >
                    <Image
                      src={img.src}
                      alt={img.label}
                      fill
                      sizes="(max-width: 1024px) 100vw, 560px"
                      className={img.isContain ? "object-contain p-4" : "object-cover"}
                      priority={i === 0}
                      fetchPriority={i === 0 ? "high" : "low"}
                      loading={i === 0 ? undefined : "lazy"}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Minimal Centered Pagination Bar (<  1 / 8  >) inspired by RetroGoods */}
            <div className="flex items-center justify-center gap-5 py-0.5 text-xs text-[#5C5C5C]">
              <button
                type="button"
                onClick={() => goToGallerySlide(activeThumb - 1)}
                aria-label="Previous image"
                className="p-1.5 rounded-full hover:bg-[#F7F5F0] text-[#151515] transition-colors cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="font-medium tabular-nums tracking-widest">
                {activeThumb + 1} / {edition.gallery.length}
              </span>
              <button
                type="button"
                onClick={() => goToGallerySlide(activeThumb + 1)}
                aria-label="Next image"
                className="p-1.5 rounded-full hover:bg-[#F7F5F0] text-[#151515] transition-colors cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Clean Rounded Thumbnail Strip */}
            <div
              ref={thumbStripRef}
              style={{ overscrollBehaviorX: "contain", touchAction: "manipulation" }}
              className="no-scrollbar flex gap-2.5 overflow-x-auto snap-x py-1 px-0.5"
            >
              {edition.gallery.map((img, i) => {
                const isSelected = activeThumb === i;
                return (
                  <button
                    key={img.src + i}
                    type="button"
                    onClick={() => goToGallerySlide(i)}
                    aria-label={`View photo ${i + 1}: ${img.label}`}
                    aria-current={isSelected ? "true" : undefined}
                    className={`relative w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-lg bg-[#F7F5F0] shrink-0 snap-start transition-all cursor-pointer overflow-hidden ${
                      isSelected
                        ? "ring-2 ring-[#151515] ring-offset-2 opacity-100"
                        : "opacity-65 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={img.src}
                      alt={img.label}
                      fill
                      sizes="72px"
                      className="object-cover"
                      fetchPriority="low"
                      loading="lazy"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column (6 Cols): Clean Editorial Buy-Box */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            {/* Micro-Eyebrow + Title + Star Rating */}
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#737373] font-semibold">
                <span className="h-2 w-2 rounded-full bg-[#E89B3C]" />
                <span>POCKET RC CARS · RETRO GAMING</span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-[32px] font-bold tracking-tight text-[#151515] leading-[1.2]">
                {edition.title}
              </h1>

              <p className="text-xs sm:text-sm text-[#5C5C5C] leading-relaxed">
                {edition.subtitle}
              </p>

              <div className="flex items-center gap-2 pt-0.5">
                <span className="text-[#E89B3C] text-sm tracking-tight" aria-hidden="true">
                  ★★★★★
                </span>
                <span className="text-xs sm:text-sm font-semibold text-[#151515]">4.9</span>
                <span className="text-xs sm:text-sm text-[#737373]">(128+ Verified Buyers)</span>
              </div>
            </div>

            {/* Price Line + Plum "Sale" Pill + Tax/Shipping Note */}
            <div className="space-y-1.5 pb-4 border-b border-[#E5E5E0]">
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <span className="text-sm sm:text-base text-[#737373] line-through tabular-nums">
                  MRP {formatINR(edition.mrpINR)}
                </span>
                <span className="text-2xl sm:text-3xl font-bold text-[#151515] tabular-nums tracking-tight">
                  {formatINR(edition.priceINR)}
                </span>
                <span className="inline-flex items-center bg-[#5E3653] text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full tracking-wide">
                  Sale · Save {offPct}%
                </span>
              </div>
              <p className="text-xs text-[#5C5C5C]">
                Taxes included. Free Express Shipping &amp; Cash on Delivery across India.
              </p>
            </div>

            {/* Clean Single-Line Offer Callouts */}
            <div className="space-y-1.5 text-xs sm:text-[13px] text-[#333333]">
              <div className="flex items-center gap-2">
                <Tag size={14} className="text-[#E89B3C] shrink-0" />
                <span>Plug &amp; Play on any TV in 60 seconds — zero downloads or Wi-Fi required</span>
              </div>
              <div className="flex items-center gap-2">
                <Tag size={14} className="text-[#E89B3C] shrink-0" />
                <span>100% QC Tested in our Bangalore Warehouse before dispatch</span>
              </div>
            </div>

            {/* Pill-Style Edition Selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#5C5C5C]">
                  Edition
                </span>
                <span className="text-xs font-medium text-[#151515]">
                  {edition.shortName} · {edition.gamesShort}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {EDITIONS.map((ed, idx) => {
                  const active = editionIdx === idx;
                  return (
                    <button
                      key={ed.id}
                      type="button"
                      onClick={() => selectEdition(idx)}
                      aria-pressed={active}
                      className={`relative w-full overflow-hidden text-left p-3 rounded-xl border transition-all cursor-pointer flex sm:flex-col items-center sm:items-stretch justify-between gap-3 sm:gap-2.5 ${
                        active
                          ? "bg-[#151515] text-white border-[#151515] shadow-sm"
                          : "bg-white text-[#151515] border-[#D6D3CD] hover:border-[#151515]"
                      }`}
                    >
                      {/* Mobile + Desktop Top Row: Thumbnail on left, Popular badge / Check indicator on right */}
                      <div className="flex items-center sm:justify-between gap-2.5 min-w-0 sm:w-full">
                        <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-[#F7F5F0] shrink-0">
                          <Image
                            src={ed.gallery[0].src}
                            alt={ed.shortName}
                            fill
                            sizes="40px"
                            className="object-cover"
                            fetchPriority="low"
                            loading="lazy"
                          />
                        </div>

                        {/* On mobile, title & games sit next to thumbnail */}
                        <div className="min-w-0 sm:hidden">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-xs font-semibold leading-snug truncate ${
                                active ? "text-white" : "text-[#151515]"
                              }`}
                            >
                              {ed.shortName}
                            </span>
                            {ed.popularPill && (
                              <span className="inline-flex items-center bg-[#E89B3C] text-[#151515] px-1.5 py-0.5 rounded-full text-[9px] font-bold tracking-wide shrink-0">
                                {ed.popularPill}
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-[11px] leading-tight truncate ${
                              active ? "text-neutral-300" : "text-[#737373]"
                            }`}
                          >
                            {ed.gamesShort}
                          </div>
                        </div>

                        {/* Top-right badge or radio check on desktop */}
                        {ed.popularPill ? (
                          <span className="hidden sm:inline-flex items-center bg-[#E89B3C] text-[#151515] px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide shrink-0">
                            {ed.popularPill}
                          </span>
                        ) : (
                          <span
                            className={`hidden sm:inline-flex w-4 h-4 rounded-full border items-center justify-center shrink-0 ${
                              active
                                ? "border-white bg-white text-[#151515]"
                                : "border-[#D6D3CD] bg-transparent text-transparent"
                            }`}
                          >
                            <Check size={10} strokeWidth={3} />
                          </span>
                        )}
                      </div>

                      {/* On desktop (sm+), title & games span full card width so text never clips or overflows */}
                      <div className="hidden sm:block w-full min-w-0">
                        <div
                          className={`text-[13px] font-semibold leading-snug truncate ${
                            active ? "text-white" : "text-[#151515]"
                          }`}
                        >
                          {ed.shortName}
                        </div>
                        <div
                          className={`text-[11px] leading-tight truncate mt-0.5 ${
                            active ? "text-neutral-300" : "text-[#737373]"
                          }`}
                        >
                          {ed.gamesShort}
                        </div>
                      </div>

                      <div className="flex items-baseline gap-1.5 sm:pt-1.5 sm:border-t sm:border-current/10 sm:w-full sm:justify-between shrink-0">
                        <span
                          className={`text-sm font-bold tabular-nums ${
                            active ? "text-white" : "text-[#151515]"
                          }`}
                        >
                          {formatINR(ed.priceINR)}
                        </span>
                        <span
                          className={`text-[11px] line-through tabular-nums ${
                            active ? "text-neutral-400" : "text-[#8C8C8C]"
                          }`}
                        >
                          {formatINR(ed.mrpINR)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity Pill + Low Stock Indicator */}
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#5C5C5C] block">
                Quantity
              </span>
              <div className="flex flex-wrap items-center gap-4">
                <div className="inline-flex items-center rounded-full border border-[#D6D3CD] bg-white px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[#151515] hover:bg-[#F7F5F0] cursor-pointer transition-colors"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-9 text-center text-sm font-semibold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(10, q + 1))}
                    className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[#151515] hover:bg-[#F7F5F0] cursor-pointer transition-colors"
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5C5C]">
                  <span className="h-2 w-2 rounded-full bg-[#E89B3C] animate-pulse" />
                  <span>In Stock · Dispatches in 24 Hours from Bangalore</span>
                </div>
              </div>
            </div>

            {/* Clean Full-Width Outlined Add to Cart + Solid Black Buy Now Stack */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleAddToCart}
                className="w-full py-3.5 px-6 rounded-full border border-[#151515] bg-white hover:bg-[#F7F5F0] text-[#151515] font-semibold text-sm tracking-wide transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                {addedToast ? (
                  <>
                    <Check size={16} strokeWidth={2.5} />
                    <span>Added to cart</span>
                  </>
                ) : (
                  <span>Add to cart</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleBuyNow(edition, qty)}
                className="w-full py-3.5 px-6 rounded-full bg-[#151515] hover:bg-[#2A2A2A] text-white font-semibold text-sm tracking-wide transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs"
              >
                <span>
                  Buy Now — {formatINR(edition.priceINR * qty)} (Cash on Delivery / UPI)
                </span>
              </button>
            </div>

            {/* Soft Cream Trust Strip */}
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F7F5F0] p-3 text-center">
              <div className="flex flex-col items-center gap-1">
                <ShieldCheck size={16} className="text-[#151515]" />
                <span className="text-[11px] font-semibold text-[#151515]">100% QC Tested</span>
              </div>
              <div className="flex flex-col items-center gap-1 border-x border-[#E5E5E0]">
                <Truck size={16} className="text-[#151515]" />
                <span className="text-[11px] font-semibold text-[#151515]">24-Hr Dispatch</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Banknote size={16} className="text-[#151515]" />
                <span className="text-[11px] font-semibold text-[#151515]">Free Express COD</span>
              </div>
            </div>

            {/* Native <details> Accordions for Specifications, Box Contents, Shipping & Promise */}
            <section
              aria-label="Product specifications and policies"
              className="divide-y divide-[#E5E5E0] border-y border-[#E5E5E0] mt-1"
            >
              <details open className="group py-3.5">
                <summary className="list-none [&::-webkit-details-marker]:hidden flex items-center gap-2.5 text-sm font-semibold text-[#151515] cursor-pointer select-none">
                  <ChevronDown
                    size={16}
                    className="text-[#5C5C5C] shrink-0 transition-transform duration-200 -rotate-90 group-open:rotate-0"
                  />
                  <span>Specifications &amp; What&apos;s in the Box</span>
                </summary>
                <div className="pt-3 pl-6 space-y-3 text-xs sm:text-[13px] text-[#4A4A4A]">
                  <ul className="space-y-1.5 list-disc pl-4">
                    <li>
                      <strong className="text-[#151515]">Pre-Loaded Games:</strong>{" "}
                      {edition.gamesCount}
                    </li>
                    <li>
                      <strong className="text-[#151515]">Supported Systems:</strong>{" "}
                      {edition.emulatorsCount}
                    </li>
                    <li>
                      <strong className="text-[#151515]">Controllers:</strong>{" "}
                      {edition.controllersDesc}
                    </li>
                    <li>
                      <strong className="text-[#151515]">Display / Output:</strong>{" "}
                      {edition.outputShort}
                    </li>
                    <li>
                      <strong className="text-[#151515]">Storage:</strong> {edition.storageDesc}
                    </li>
                    <li>
                      <strong className="text-[#151515]">Save States:</strong> Save and resume game
                      progress anytime
                    </li>
                  </ul>
                  <div className="pt-1">
                    <div className="font-semibold text-[#151515] mb-1">Included in the Box:</div>
                    <ul className="space-y-1 list-disc pl-4">
                      {edition.inBoxList.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </details>

              <details className="group py-3.5">
                <summary className="list-none [&::-webkit-details-marker]:hidden flex items-center gap-2.5 text-sm font-semibold text-[#151515] cursor-pointer select-none">
                  <ChevronDown
                    size={16}
                    className="text-[#5C5C5C] shrink-0 transition-transform duration-200 -rotate-90 group-open:rotate-0"
                  />
                  <span>Shipping &amp; Delivery Time</span>
                </summary>
                <div className="pt-2.5 pl-6 text-xs sm:text-[13px] text-[#5C5C5C] leading-relaxed">
                  Orders are pre-tested and dispatched within 24 hours from our Bangalore warehouse.
                  Express delivery across India takes 2–5 business days with live tracking via
                  WhatsApp and SMS.
                </div>
              </details>

              <details className="group py-3.5">
                <summary className="list-none [&::-webkit-details-marker]:hidden flex items-center gap-2.5 text-sm font-semibold text-[#151515] cursor-pointer select-none">
                  <ChevronDown
                    size={16}
                    className="text-[#5C5C5C] shrink-0 transition-transform duration-200 -rotate-90 group-open:rotate-0"
                  />
                  <span>Our Quality Promise</span>
                </summary>
                <div className="pt-2.5 pl-6 text-xs sm:text-[13px] text-[#5C5C5C] leading-relaxed">
                  Every console kit is individually connected to a test monitor in our Bangalore
                  facility to verify controller pairing, game card reading, and video output before
                  sealing. Backed by responsive WhatsApp customer support.
                </div>
              </details>
            </section>
          </div>
        </div>
      </section>

      {/* ── 2. WARM CREAM EDITORIAL BANNER ("BRING BACK THE CLASSICS") ── */}
      <section className="w-full bg-[#F7F5F0] py-10 sm:py-14 border-y border-[#E5E5E0]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#5C5C5C]">
                <span className="h-2 w-2 rounded-full bg-[#E89B3C]" />
                <span>RETRO GAMING IS BACK</span>
              </div>

              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#151515] leading-tight">
                Bring Back{" "}
                <span className="underline decoration-[#E89B3C] decoration-4 underline-offset-4">
                  The Classics.
                </span>
              </h2>

              <p className="text-sm sm:text-base text-[#5C5C5C] leading-relaxed">
                Relive golden-era arcade and console favorites with friends and family right from
                your couch. Plug the console into your TV, pick up the wireless controllers, and
                jump straight into timeless 2-player battles — with zero setup or downloads.
              </p>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="bg-white rounded-xl p-3.5 border border-[#E5E5E0]">
                  <div className="text-lg sm:text-xl font-bold text-[#151515]">30,000+</div>
                  <div className="text-[11px] sm:text-xs text-[#5C5C5C] mt-0.5">
                    Built-In Classics
                  </div>
                </div>
                <div className="bg-white rounded-xl p-3.5 border border-[#E5E5E0]">
                  <div className="text-lg sm:text-xl font-bold text-[#151515]">2 Players</div>
                  <div className="text-[11px] sm:text-xs text-[#5C5C5C] mt-0.5">
                    Wireless Co-Op
                  </div>
                </div>
                <div className="bg-white rounded-xl p-3.5 border border-[#E5E5E0]">
                  <div className="text-lg sm:text-xl font-bold text-[#151515]">60 Seconds</div>
                  <div className="text-[11px] sm:text-xs text-[#5C5C5C] mt-0.5">
                    Plug &amp; Play Setup
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-square sm:aspect-[4/3] w-full rounded-2xl overflow-hidden bg-white shadow-sm">
                <Image
                  src="/products/retro-gaming/studio/pro-lifestyle.webp"
                  alt="Wireless retro controller in living room with classic arcade game on TV"
                  fill
                  sizes="(max-width: 1024px) 100vw, 540px"
                  className="object-cover"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. PRELOADED CLASSICS CAROUSEL ── */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#737373] mb-1">
              <span className="h-2 w-2 rounded-full bg-[#E89B3C]" />
              <span>PRE-LOADED LIBRARY</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#151515]">
              Iconic Hits Ready to Play Out of the Box
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollGamesRail(-1)}
              aria-label="Scroll games left"
              className="w-9 h-9 rounded-full border border-[#D6D3CD] bg-white hover:bg-[#F7F5F0] flex items-center justify-center text-[#151515] cursor-pointer transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => scrollGamesRail(1)}
              aria-label="Scroll games right"
              className="w-9 h-9 rounded-full border border-[#D6D3CD] bg-white hover:bg-[#F7F5F0] flex items-center justify-center text-[#151515] cursor-pointer transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div
          ref={gamesRailRef}
          className="no-scrollbar flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2"
        >
          {GAME_CARDS.map((g) => (
            <div
              key={g.title}
              className="w-[230px] sm:w-[260px] shrink-0 snap-start rounded-xl bg-white border border-[#E5E5E0] overflow-hidden shadow-2xs flex flex-col"
            >
              <div
                className="relative w-full bg-[#151515]"
                style={{ aspectRatio: "16 / 10", overflow: "clip" }}
              >
                <Image
                  src={g.img}
                  alt={g.title}
                  fill
                  sizes="260px"
                  className="object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20" />
                <span className="absolute top-2.5 left-2.5 bg-[#151515]/85 backdrop-blur-xs text-white px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wide">
                  {g.sys}
                </span>
                <span className="absolute top-2.5 right-2.5 bg-white/90 text-[#151515] px-2 py-0.5 rounded-full text-[10px] font-semibold">
                  {g.perf}
                </span>
              </div>

              <div className="p-3.5">
                <div className="font-semibold text-sm text-[#151515] truncate">{g.title}</div>
                <div className="text-xs text-[#737373] truncate mt-0.5">
                  {g.genre} · {g.sub}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── 4. COMPLETE KIT HIGHLIGHTS GRID ── */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-4">
        <div className="rounded-2xl bg-[#F7F5F0] border border-[#E5E5E0] p-5 sm:p-8">
          <div className="text-center max-w-xl mx-auto mb-6">
            <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-[#151515]">
              Everything Included for Instant TV Gaming
            </h2>
            <p className="text-xs sm:text-sm text-[#5C5C5C] mt-1">
              Every package arrives complete and pre-tested from our Bangalore hub.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {BOX_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-white rounded-xl p-3.5 border border-[#E5E5E0] flex flex-col items-center text-center"
                >
                  <div className="w-9 h-9 rounded-full bg-[#F7F5F0] flex items-center justify-center mb-2 text-[#151515]">
                    <Icon size={17} strokeWidth={1.8} />
                  </div>
                  <div className="font-semibold text-xs text-[#151515] leading-snug">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-[#737373] mt-0.5 leading-tight">
                    {item.sub}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 5. CLEAN FLOATING STICKY MINI-BAR ── */}
      {showStickyBar && (
        <aside className="fixed bottom-3 sm:bottom-4 right-3 sm:right-4 left-3 sm:left-auto z-40 bg-white/95 backdrop-blur-md border border-[#D6D3CD] shadow-lg rounded-2xl p-2.5 sm:p-3 sm:px-4 flex items-center justify-between gap-3 max-w-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-11 h-11 rounded-lg bg-[#F7F5F0] shrink-0 overflow-hidden">
              <Image
                src={edition.gallery[0].src}
                alt={edition.pillLabel}
                fill
                sizes="44px"
                className="object-cover"
                loading="lazy"
              />
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-xs sm:text-sm text-[#151515] truncate">
                {edition.shortName}
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-bold text-xs sm:text-sm text-[#151515] tabular-nums">
                  {formatINR(edition.priceINR)}
                </span>
                <span className="text-[11px] text-[#737373] line-through tabular-nums">
                  {formatINR(edition.mrpINR)}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            className="px-4 py-2.5 rounded-full bg-[#151515] hover:bg-[#2A2A2A] text-white font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            Add to cart
          </button>
        </aside>
      )}
    </div>
  );
}
