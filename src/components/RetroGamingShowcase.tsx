"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Minus,
  Plus,
  Search as ZoomIcon,
  Check,
  Truck,
  PackageCheck,
  Gamepad2,
  Tv,
  HardDrive,
  Usb,
  Cable,
  Radio,
  ChevronLeft,
  ChevronRight,
  Zap,
  ShoppingCart,
  ShieldCheck,
  Banknote,
} from "lucide-react";
import { useCart } from "@/lib/cart-store";
import { formatINR } from "@/lib/utils";

export interface OfficialEdition {
  id: "s10-gamepad-520" | "game-stick-lite-4k" | "game-stick-ultra-3d";
  slug: string;
  skuCode: string;
  variantSlug: string;
  shortName: string;
  pillLabel: string;
  gamesShort: string;
  hardwareShort: string;
  memoryLabel: string;
  controllerPill: string;
  title: string;
  badge: string;
  badgeColor: string;
  popularPill?: string;
  priceINR: number;
  mrpINR: number;
  stockCount: number;
  gamesCount: string;
  emulatorsCount: string;
  cpu: string;
  output: string;
  outputShort: string;
  sdCard: string;
  sdShort: string;
  controllers: string;
  controllersShort: string;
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
    pillLabel: "S10 Handheld Gamepad · 520 Games",
    gamesShort: "520 Classic Games",
    hardwareShort: "2.4\" Color LCD + TV Out",
    memoryLabel: "Built-In Flash (520 Retro 8-Bit Hits)",
    controllerPill: "Handheld 2.4\" LCD Screen + AV TV-Out + BL-5C Battery",
    title: "S10 Digital Controller Gamepad — 520 Classic Games (Handheld + TV Out)",
    badge: "POCKET HANDHELD",
    badgeColor: "bg-emerald-600 text-white",
    priceINR: 1000,
    mrpINR: 2499,
    stockCount: 40,
    gamesCount: "520 Built-In Classic 8-Bit Games",
    emulatorsCount: "Classic 8-Bit Arcade & FC Console Engine (Mario, Contra, Tank 1990 & more)",
    cpu: "Dedicated 8-Bit Retro Gaming SoC",
    output: "Built-In 2.4\" Full-Color LCD Screen + Direct AV TV-Out",
    outputShort: "2.4\" Color LCD + AV TV-Out",
    sdCard: "On-Board Non-Volatile Flash Memory (520 Games Pre-Loaded)",
    sdShort: "520 Built-In 8-Bit Hits (No SD Needed)",
    controllers: "Ergonomic Dual-Grip Handheld Controller with Dual Front Speakers",
    controllersShort: "Handheld Dual-Grip + Speakers",
    gallery: [
      {
        src: "/products/retro-gaming/live/gamepad-1000/2-IMG_1832.jpg",
        label: "Live Warehouse Photo · S10 Gamepad Powered On with Retail Box",
      },
      {
        src: "/products/retro-gaming/live/gamepad-1000/3-IMG_1833.jpg",
        label: "Live Warehouse Photo · 2.4\" Color LCD Screen & Arcade Controls",
      },
      {
        src: "/products/retro-gaming/live/gamepad-1000/1-IMG_1831.jpg",
        label: "Live Warehouse Photo · S10 Retail Box (520 Classic Games)",
      },
      {
        src: "/products/retro-gaming/live/gamepad-1000/4-IMG_1834.jpg",
        label: "Live Warehouse Photo · Top AV TV-Out Jack, USB Charging & Power Switch",
      },
      {
        src: "/products/retro-gaming/live/gamepad-1000/6-IMG_1836.jpg",
        label: "Live Warehouse Photo · Removable Rechargeable BL-5C Lithium Battery",
      },
      {
        src: "/products/retro-gaming/live/gamepad-1000/5-IMG_1835.jpg",
        label: "Live Warehouse Photo · Ergonomic Back Grip & BIS Certified Label",
      },
    ],
  },
  {
    id: "game-stick-lite-4k",
    slug: "game-stick-lite-4k",
    skuCode: "PRC-GSL-4K-BLK",
    variantSlug: "black",
    shortName: "4K Stick Lite",
    pillLabel: "4K Game Stick Lite · 10,000+ Games",
    gamesShort: "10,000+ Games",
    hardwareShort: "Dual Core · 9 Emus",
    memoryLabel: "64GB MicroSD (10,000+ Games)",
    controllerPill: "2× Classic Dual-Shock Wireless Pads (9 Emulators)",
    title: "4K Retro Game Stick Lite — Classic Black (10,000+ Games & 2× Wireless Pads)",
    badge: "BESTSELLER",
    badgeColor: "bg-[#E11D2A] text-white",
    priceINR: 2000,
    mrpINR: 4999,
    stockCount: 40,
    gamesCount: "10,000+ Built-In Classic Games",
    emulatorsCount: "9 Emulators (PS1, MAME Arcade, GBA, GBC, GB, Sega MD, SNES, NES, Atari)",
    cpu: "Dual-Core Cortex Arcade Processor",
    output: "4K / 1080p HD HDMI Output (60 FPS)",
    outputShort: "4K HDMI 60FPS UHD Plug & Play",
    sdCard: "64GB High-Speed MicroSD Card (Pre-Installed)",
    sdShort: "64GB High-Speed TF Card (10,000+ Titles)",
    controllers: "2× 2.4GHz Wireless Dual-Shock Gamepads (10m Range)",
    controllersShort: "2× 2.4GHz Zero-Lag Wireless Gamepads",
    gallery: [
      {
        src: "/products/retro-gaming/live/lite-2000/1-IMG_1838.jpg",
        label: "Live Warehouse Photo · 4K Game Stick Lite Retail Box",
      },
      {
        src: "/products/retro-gaming/live/lite-2000/3-IMG_1841.jpg",
        label: "Live Warehouse Photo · 2× 2.4GHz Wireless Dual-Shock Controllers",
      },
      {
        src: "/products/retro-gaming/live/lite-2000/2-IMG_1839.jpg",
        label: "Live Warehouse Photo · Unboxed Tray & Complete Controller Kit",
      },
      {
        src: "/products/retro-gaming/live/lite-2000/8-IMG_1846.jpg",
        label: "Live Warehouse Photo · 4K Ultra HD Game Stick Lite HDMI Dongle",
      },
      {
        src: "/products/retro-gaming/live/lite-2000/4-IMG_1842.jpg",
        label: "Live Warehouse Photo · Dual Analog Thumbsticks & Colored Action Buttons",
      },
      {
        src: "/products/retro-gaming/live/lite-2000/9-IMG_1848.jpg",
        label: "Live Warehouse Photo · HDMI Extension Cable & 2.4G USB Nano Receiver",
      },
      {
        src: "/products/retro-gaming/live/lite-2000/7-IMG_1845.jpg",
        label: "Live Warehouse Photo · L1/L2 & R1/R2 Shoulder Triggers",
      },
      {
        src: "/products/retro-gaming/live/lite-2000/5-IMG_1843.jpg",
        label: "Live Warehouse Photo · Rear Battery Compartment & Grip Contours",
      },
    ],
  },
  {
    id: "game-stick-ultra-3d",
    slug: "game-stick-ultra-3d",
    skuCode: "PRC-GSU-3D-WHT",
    variantSlug: "white",
    shortName: "4K Stick Pro 3D",
    pillLabel: "4K Game Stick Pro 3D · 30,000+ Games",
    gamesShort: "30,000+ Games",
    hardwareShort: "Quad Core + PSP/PS1",
    memoryLabel: "128GB High-Speed (30,000+ 2D & 3D Games)",
    controllerPill: "2× Next-Gen PS5-Style Wireless Pads (18 Emulators · 3D)",
    title: "Retrostick 4K Pro — 3D Ultra Wireless Console & Emulators (30,000+ Games)",
    badge: "PRO 3D EDITION",
    badgeColor: "bg-[#6D28D9] text-white",
    popularPill: "MOST POPULAR",
    priceINR: 2499,
    mrpINR: 5999,
    stockCount: 40,
    gamesCount: "30,000+ Retro + 3D Arcade Games",
    emulatorsCount: "18 Emulators (PS1 3D, PSP, N64, CPS1/2/3, NeoGeo, MAME, GBA, GBC, GB, MD, SNES, NES)",
    cpu: "Quad-Core 64-Bit 3D Graphics Engine",
    output: "4K HDR + 3D Hardware Accelerated HDMI (60 FPS)",
    outputShort: "4K HDMI 60FPS UHD Plug & Play",
    sdCard: "High-Capacity 3D Game Library MicroSD (Pre-Installed)",
    sdShort: "High-Speed TF Card (30,000+ Titles)",
    controllers: "2× 2.4GHz Next-Gen PS5-Style Ergonomic Wireless Controllers",
    controllersShort: "2× 2.4GHz Zero-Lag PS5-Style Gamepads",
    gallery: [
      {
        src: "/products/retro-gaming/live/ultra-2500/1-IMG_1852.jpg",
        label: "Live Warehouse Photo · 2.4G Wireless 3D 4K Retail Box",
      },
      {
        src: "/products/retro-gaming/live/ultra-2500/3-IMG_1854.jpg",
        label: "Live Warehouse Photo · 2× Arctic White PS5-Style 2.4G Wireless Controllers",
      },
      {
        src: "/products/retro-gaming/live/ultra-2500/2-IMG_1853.jpg",
        label: "Live Warehouse Photo · Open Box Protective Tray & Dual Controllers",
      },
      {
        src: "/products/retro-gaming/live/ultra-2500/8-IMG_1860.jpg",
        label: "Live Warehouse Photo · White 4K Ultra HD Game Stick Pro HDMI Console",
      },
      {
        src: "/products/retro-gaming/live/ultra-2500/4-IMG_1855.jpg",
        label: "Live Warehouse Photo · Ergonomic Dual-Tone Controller Close-Up",
      },
      {
        src: "/products/retro-gaming/live/ultra-2500/7-IMG_1859.jpg",
        label: "Live Warehouse Photo · Pre-Tested Controller Battery Compartment",
      },
      {
        src: "/products/retro-gaming/live/ultra-2500/9-IMG_1861.jpg",
        label: "Live Warehouse Photo · Included HDMI Extender Cable",
      },
      {
        src: "/products/retro-gaming/live/ultra-2500/10-IMG_1862.jpg",
        label: "Live Warehouse Photo · Included USB Power Supply Cable",
      },
    ],
  },
];

const BOX_ITEMS = [
  { title: "4K HDMI Game Stick", sub: "Plug & Play TV Console", icon: Tv },
  { title: "2× Wireless Controllers", sub: "2.4GHz Dual Analog Pads", icon: Gamepad2 },
  { title: "Pre-Loaded MicroSD", sub: "10,000+ / 30,000+ Games", icon: HardDrive },
  { title: "2.4GHz USB Receiver", sub: "Zero-Lag Nano Dongle", icon: Radio },
  { title: "HDMI Extension Cable", sub: "Flexible TV Port Fit", icon: Cable },
  { title: "USB Power Cable & Box", sub: "100% QC Tested Kit", icon: Usb },
];

const GAME_CARDS = [
  {
    title: "Tekken 3",
    sub: "Instant load • 2-Player Versus",
    sys: "PS1",
    sysBg: "bg-blue-600",
    perf: "60 FPS",
    genre: "Fighting / Arcade",
    rating: "9.9",
    img: "/products/retro-gaming/stitch-light/light-asset-4.jpg",
  },
  {
    title: "Super Mario World",
    sub: "Co-op save states enabled",
    sys: "SNES",
    sysBg: "bg-[#E11D2A]",
    perf: "60 FPS",
    genre: "Platformer",
    rating: "10.0",
    img: "/products/retro-gaming/stitch-light/light-asset-5.jpg",
  },
  {
    title: "GTA: Vice City Stories",
    sub: "Quad-core 3D accelerated",
    sys: "PSP 3D",
    sysBg: "bg-purple-600",
    perf: "Full 4K Upscaled",
    genre: "Action / Open World",
    rating: "9.8",
    img: "/products/retro-gaming/stitch-light/light-asset-7.jpg",
  },
  {
    title: "Street Fighter II: Champ",
    sub: "Original arcade board ROM",
    sys: "MAME / ARCADE",
    sysBg: "bg-amber-600",
    perf: "0-Latency",
    genre: "Arcade Classic",
    rating: "9.7",
    img: "/products/retro-gaming/stitch-light/light-asset-8.jpg",
  },
  {
    title: "Road Rash",
    sub: "Full audio & 2-player split",
    sys: "PS1",
    sysBg: "bg-blue-600",
    perf: "60 FPS",
    genre: "Racing Combat",
    rating: "9.8",
    img: "/products/retro-gaming/stitch-light/light-asset-9.jpg",
  },
  {
    title: "Contra",
    sub: "2-Player simultaneous co-op",
    sys: "ARCADE",
    sysBg: "bg-emerald-600",
    perf: "60 FPS",
    genre: "Run & Gun",
    rating: "9.9",
    img: "/products/retro-gaming/stitch-light/light-asset-6.jpg",
  },
  {
    title: "Metal Slug X",
    sub: "Unlimited arcade credits",
    sys: "NEOGEO",
    sysBg: "bg-amber-600",
    perf: "60 FPS",
    genre: "Arcade Shooter",
    rating: "9.8",
    img: "/products/retro-gaming/stitch-light/light-asset-10.jpg",
  },
  {
    title: "Mortal Kombat",
    sub: "2-Player couch tournament",
    sys: "ARCADE",
    sysBg: "bg-[#E11D2A]",
    perf: "60 FPS",
    genre: "Fighting",
    rating: "9.7",
    img: "/products/retro-gaming/stitch-light/light-asset-11.jpg",
  },
];

export default function RetroGamingShowcase() {
  // Default to Edition 2 (4K Stick Pro 3D ₹2,499 — Most Popular in Stitch design)
  const [editionIdx, setEditionIdx] = useState<number>(2);
  const [activeThumb, setActiveThumb] = useState<number>(0);
  const [qty, setQty] = useState<number>(1);
  const [addedToast, setAddedToast] = useState<boolean>(false);
  const [showStickyBar, setShowStickyBar] = useState<boolean>(false);
  const gamesRailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setShowStickyBar(window.scrollY > 560);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const addItem = useCart((s) => s.add);
  const openCart = useCart((s) => s.open);
  const router = useRouter();

  const edition = EDITIONS[editionIdx];
  const currentMedia = edition.gallery[activeThumb] ?? edition.gallery[0];
  const savingsINR = edition.mrpINR - edition.priceINR;
  const offPct = Math.round((savingsINR / edition.mrpINR) * 100);

  const selectEdition = (idx: number) => {
    setEditionIdx(idx);
    setActiveThumb(0);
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
    rail.scrollBy({ left: dir * 310, behavior: "smooth" });
  };

  return (
    <div className="w-full bg-[#FAF8F5] text-[#1B1C1A] pb-20">
      {/* ── 1. ABOVE THE FOLD: STITCH BUY-BOX & INTERACTIVE 3-CARD EDITION SELECTOR ── */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Column (6 Cols): Main White Gallery Stage + Horizontal Thumbnail Strip + 3 Trust Tiles */}
          <div className="lg:col-span-6 space-y-4">
            {/* Large Square White Main Product Container */}
            <div className="w-full bg-white rounded-3xl border border-[#E5E5E1] p-4 sm:p-6 relative shadow-[0_4px_20px_-2px_rgba(10,10,10,0.04)]">
              {/* Top-left floating badge (Stitch style) */}
              <div className="absolute top-6 left-6 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/95 backdrop-blur-xs border border-[#E5E5E1] px-3 py-1 text-[11px] font-extrabold tracking-wide text-[#111111] shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                LIVE WAREHOUSE PHOTO · 60FPS
              </div>

              <div
                className="relative w-full bg-white rounded-2xl"
                style={{ aspectRatio: "1 / 1", overflow: "clip" }}
              >
                <Image
                  src={currentMedia.src}
                  alt={currentMedia.label}
                  fill
                  sizes="(max-width: 1024px) 100vw, 580px"
                  className={`transition-all duration-300 ${
                    currentMedia.isContain ? "object-contain p-2 sm:p-4" : "object-cover rounded-2xl"
                  }`}
                  priority
                />
              </div>

              {/* Bottom Caption + Tap to inspect pill */}
              <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[#666666] px-1">
                <span className="font-medium truncate">{currentMedia.label}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F2EE] px-3 py-1 text-[11px] font-bold text-[#111111] shrink-0">
                  <ZoomIcon size={13} />
                  {activeThumb + 1} / {edition.gallery.length}
                </span>
              </div>
            </div>

            {/* Stitch Horizontal Thumbnail Strip Below Main Gallery */}
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
              {edition.gallery.map((img, i) => {
                const isSelected = activeThumb === i;
                return (
                  <button
                    key={img.src + i}
                    type="button"
                    onClick={() => setActiveThumb(i)}
                    aria-label={img.label}
                    className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white shrink-0 transition-all cursor-pointer overflow-hidden border-2 ${
                      isSelected
                        ? "border-[#E11D2A] ring-2 ring-[#E11D2A]/15 shadow-xs"
                        : "border-[#E5E5E1] opacity-75 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={img.src}
                      alt={img.label}
                      fill
                      sizes="96px"
                      className={img.isContain ? "object-contain p-1" : "object-cover"}
                    />
                  </button>
                );
              })}
            </div>

            {/* Stitch 3 Trust Cards Under Gallery */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-[#F4F2EE] border border-[#E5E5E1] p-3 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <ShieldCheck size={16} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#111111]">100% Pre-Tested</div>
                  <div className="text-[11px] text-[#666666] leading-tight">
                    Checked before dispatch
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F4F2EE] border border-[#E5E5E1] p-3 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-red-100 text-[#E11D2A] flex items-center justify-center shrink-0">
                  <Truck size={16} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#111111]">24h Dispatch</div>
                  <div className="text-[11px] text-[#666666] leading-tight">
                    Ships from Bangalore Hub
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F4F2EE] border border-[#E5E5E1] p-3 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <Banknote size={16} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#111111]">Free COD</div>
                  <div className="text-[11px] text-[#666666] leading-tight">
                    Pay cash at doorstep
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column (6 Cols): Exact Stitch Buy Box & 3-Column Visual Edition Selector */}
          <div className="lg:col-span-6 space-y-5">
            {/* 1. Rating Pill + COD Available Pill + Title + Green Stock Bar */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E5E5E1] px-3 py-1 text-xs font-semibold text-[#111111] shadow-2xs">
                  <span className="text-amber-500">★</span>
                  <strong>4.9</strong>
                  <span className="text-neutral-300">•</span>
                  <span className="text-[#555555]">128+ verified Indian buyers</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  Free COD Available
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111] leading-snug">
                {edition.title}
              </h1>

              {/* Full-width Stitch Green In-Stock Pill */}
              <div className="inline-flex items-center gap-2 rounded-full bg-[#DCFCE7] border border-emerald-300/80 px-3.5 py-1.5 text-xs font-extrabold text-emerald-900">
                <Truck size={14} className="text-emerald-700 shrink-0" />
                <span>
                  In-Stock: {edition.stockCount} units ready (Ships in 24h from Bangalore)
                </span>
              </div>
            </div>

            {/* 2. Stitch Pure-White Price Card */}
            <div className="rounded-2xl bg-white border border-[#E5E5E1] p-4 sm:p-5 space-y-3 shadow-[0_4px_20px_-2px_rgba(10,10,10,0.04)]">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-display text-3xl sm:text-4xl font-extrabold text-[#B8001A] tabular-nums">
                  {formatINR(edition.priceINR)}
                </span>
                <span className="text-base sm:text-lg text-[#777777] line-through tabular-nums">
                  MRP {formatINR(edition.mrpINR)}
                </span>
                <span className="rounded-full bg-[#7CF994] text-[#005320] text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 tabular-nums">
                  SAVE {formatINR(savingsINR)} ({offPct}% OFF)
                </span>
              </div>

              <div className="pt-2.5 border-t border-[#F0EFEA] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <Zap size={14} className="text-emerald-600 fill-emerald-600 shrink-0" />
                  <span>Free Express Cash On Delivery across India</span>
                </div>
                <div className="text-[#555555] sm:text-right">
                  Or <strong className="text-[#111111]">{formatINR(Math.round(edition.priceINR / 3))}/mo</strong> with 3-month EMI
                </div>
              </div>
            </div>

            {/* 3. Stitch "Select Edition & Storage" 3-Column Interactive Visual Cards */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-extrabold text-[#111111]">
                  Select Edition &amp; Storage
                </span>
                <a
                  href="#compare-editions"
                  className="text-xs font-bold text-[#B8001A] hover:underline"
                >
                  Compare Specs →
                </a>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-1">
                {EDITIONS.map((ed, idx) => {
                  const active = editionIdx === idx;
                  return (
                    <button
                      key={ed.id}
                      type="button"
                      onClick={() => selectEdition(idx)}
                      className={`relative text-left rounded-2xl p-2.5 sm:p-3.5 transition-all cursor-pointer bg-white flex flex-col justify-between gap-2 ${
                        active
                          ? "border-2 border-[#111111] shadow-md"
                          : "border border-[#E5E5E1] hover:border-[#999999]"
                      }`}
                    >
                      {/* Floating "MOST POPULAR" pill on Pro 3D card (exact Stitch detail) */}
                      {ed.popularPill && (
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#B8001A] text-white px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider shadow-2xs">
                          {ed.popularPill}
                        </span>
                      )}

                      {/* Top row: Live Photo Thumbnail + Active Black Check Circle */}
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden bg-[#F4F2EE] border border-[#E5E5E1] shrink-0">
                          <Image
                            src={ed.gallery[0].src}
                            alt={ed.shortName}
                            fill
                            sizes="44px"
                            className="object-cover"
                          />
                        </div>
                        {active && (
                          <span className="w-5 h-5 rounded-full bg-[#111111] text-white flex items-center justify-center shrink-0">
                            <Check size={12} strokeWidth={3} />
                          </span>
                        )}
                      </div>

                      {/* Middle: Short Title + Games + Hardware */}
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-display text-xs sm:text-sm font-extrabold text-[#111111] leading-tight">
                          {ed.shortName}
                        </div>
                        <div className="text-[11px] font-medium text-[#555555] leading-tight">
                          {ed.gamesShort}
                        </div>
                        <div
                          className={`text-[10px] font-bold leading-tight ${
                            active ? "text-[#B8001A]" : "text-[#777777]"
                          }`}
                        >
                          {ed.hardwareShort}
                        </div>
                      </div>

                      {/* Bottom: Price + Strikethrough MRP */}
                      <div className="pt-1.5 border-t border-[#F0EFEA] flex flex-wrap items-baseline gap-1.5">
                        <span
                          className={`font-display text-sm sm:text-base font-extrabold tabular-nums ${
                            active ? "text-[#B8001A]" : "text-[#111111]"
                          }`}
                        >
                          {formatINR(ed.priceINR)}
                        </span>
                        <span className="text-[10px] text-[#888888] line-through tabular-nums">
                          {formatINR(ed.mrpINR)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Stitch 3 Recessed Spec Summary Tiles (#EFECE6) */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-[#EFECE6] border border-[#E5E5E1] p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[#555555]">
                  <Gamepad2 size={14} className="text-[#111111] shrink-0" />
                  <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider">
                    Controllers
                  </span>
                </div>
                <div className="text-[11px] sm:text-xs font-extrabold text-[#111111] leading-snug">
                  {edition.controllersShort}
                </div>
              </div>

              <div className="rounded-2xl bg-[#EFECE6] border border-[#E5E5E1] p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[#555555]">
                  <Tv size={14} className="text-[#111111] shrink-0" />
                  <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider">
                    Display Output
                  </span>
                </div>
                <div className="text-[11px] sm:text-xs font-extrabold text-[#111111] leading-snug">
                  {edition.outputShort}
                </div>
              </div>

              <div className="rounded-2xl bg-[#EFECE6] border border-[#E5E5E1] p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[#555555]">
                  <HardDrive size={14} className="text-[#111111] shrink-0" />
                  <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider">
                    Preloaded Games
                  </span>
                </div>
                <div className="text-[11px] sm:text-xs font-extrabold text-[#111111] leading-snug">
                  {edition.sdShort}
                </div>
              </div>
            </div>

            {/* 5. Stitch Conversion Action Block: Stepper + Yellow Add to Cart Row, then Full-Width Black COD Pill */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-3">
                {/* Inline Quantity Stepper Pill */}
                <div className="inline-flex items-center rounded-full bg-white border border-[#DCDCDC] px-2 py-1.5 shrink-0 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 inline-flex items-center justify-center text-[#111111] hover:bg-neutral-100 rounded-full cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-8 text-center text-sm font-extrabold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(10, q + 1))}
                    className="w-8 h-8 inline-flex items-center justify-center text-[#111111] hover:bg-neutral-100 rounded-full cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                {/* Vibrant Amber/Yellow Add to Cart Pill */}
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="flex-1 py-3.5 px-6 rounded-full bg-[#F5C518] hover:bg-[#E6B60B] text-[#111111] font-extrabold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs"
                >
                  {addedToast ? (
                    <>
                      <Check size={16} strokeWidth={2.5} /> Added to Cart
                    </>
                  ) : (
                    <>
                      <ShoppingCart size={16} strokeWidth={2.2} /> Add to Cart
                    </>
                  )}
                </button>
              </div>

              {/* Full-Width Charcoal/Black Buy It Now Cash On Delivery Pill */}
              <button
                type="button"
                onClick={() => handleBuyNow(edition, qty)}
                className="w-full py-4 px-6 rounded-full bg-[#222220] hover:bg-[#111111] text-white font-extrabold text-sm sm:text-base transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-md"
              >
                <ShieldCheck size={18} className="text-emerald-400 shrink-0" />
                <span>
                  Buy It Now — Pay {formatINR(edition.priceINR * qty)} Cash On Delivery
                </span>
              </button>

              <p className="text-center text-[11px] text-[#555555]">
                No upfront payment required. 100% pre-tested complete kit dispatched from Bangalore in 24h.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. STITCH HORIZONTAL SIDE-SCROLLING PRELOADED GAMES CAROUSEL ── */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#B8001A]">
              🎮 ZERO DOWNLOADS REQUIRED
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111111] mt-0.5">
              Preloaded Hits Ready in 60 Seconds
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollGamesRail(-1)}
              aria-label="Scroll games left"
              className="w-10 h-10 rounded-full bg-white border border-[#DCDCDC] hover:border-[#111111] flex items-center justify-center text-[#111111] transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => scrollGamesRail(1)}
              aria-label="Scroll games right"
              className="w-10 h-10 rounded-full bg-white border border-[#DCDCDC] hover:border-[#111111] flex items-center justify-center text-[#111111] transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Single-Row Horizontal Side-Scroll Container */}
        <div
          ref={gamesRailRef}
          className="no-scrollbar flex gap-4 overflow-x-auto snap-x snap-mandatory pb-3"
        >
          {GAME_CARDS.map((g) => (
            <div
              key={g.title}
              className="w-[260px] sm:w-[285px] shrink-0 snap-start bg-white rounded-2xl p-3 border border-[#E5E5E1] flex flex-col gap-3 shadow-[0_4px_20px_-2px_rgba(10,10,10,0.04)]"
            >
              <div
                className="relative w-full rounded-xl bg-[#111111]"
                style={{ aspectRatio: "16 / 10", overflow: "clip" }}
              >
                <Image
                  src={g.img}
                  alt={g.title}
                  fill
                  sizes="285px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />

                {/* Top Console Pill + 60 FPS Pill (Exact Stitch Card Overlay) */}
                <span
                  className={`absolute top-2.5 left-2.5 rounded-md ${g.sysBg} text-white px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider`}
                >
                  {g.sys}
                </span>
                <span className="absolute top-2.5 right-2.5 rounded-md bg-black/80 text-white px-2 py-0.5 text-[10px] font-bold">
                  {g.perf}
                </span>

                {/* Bottom Genre + Star Rating */}
                <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-bold text-white">
                  <span>{g.genre}</span>
                  <span className="text-amber-400">★ {g.rating}</span>
                </div>
              </div>

              <div className="px-1 pb-0.5">
                <div className="font-display font-extrabold text-sm text-[#111111] truncate">
                  {g.title}
                </div>
                <div className="text-xs text-[#666666] truncate mt-0.5">{g.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── 3. ALL 3 EDITIONS AT A GLANCE (FIXED VERTICAL CARD LAYOUT — NO OVERFLOW BUG) ── */}
      <section id="compare-editions" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-4 mb-6">
          <div className="h-px bg-[#DCDCDC] flex-1" />
          <h2 className="font-display text-base sm:text-xl font-bold uppercase tracking-wider text-[#111111] text-center">
            Compare All 3 In-Stock Editions (Live Warehouse Photos)
          </h2>
          <div className="h-px bg-[#DCDCDC] flex-1" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {EDITIONS.map((ed, idx) => {
            const isSelected = editionIdx === idx;
            return (
              <div
                key={ed.id}
                onClick={() => selectEdition(idx)}
                className={`bg-white rounded-2xl p-5 transition-all cursor-pointer border-2 flex flex-col justify-between gap-4 overflow-hidden ${
                  isSelected
                    ? "border-[#111111] shadow-md"
                    : "border-[#E5E5E1] hover:border-[#BDBDBD]"
                }`}
              >
                {/* Card Header: Badge + Stock */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shrink-0 ${ed.badgeColor}`}
                  >
                    {ed.badge}
                  </span>
                  <span className="text-xs font-mono text-emerald-700 font-semibold">
                    {ed.stockCount} in stock · Free COD
                  </span>
                </div>

                {/* Live Warehouse Photo */}
                <div
                  className="relative w-full bg-[#F8F8F8] rounded-xl"
                  style={{ aspectRatio: "4 / 3", overflow: "clip" }}
                >
                  <Image
                    src={ed.gallery[0].src}
                    alt={ed.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 380px"
                    className="object-cover rounded-xl"
                  />
                </div>

                {/* Full-Width Title & Subtitle (Stacked Vertically Above Footer) */}
                <div className="space-y-1">
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-[#111111] leading-snug">
                    {ed.pillLabel}
                  </h3>
                  <p className="text-xs text-[#666666] leading-relaxed">{ed.controllerPill}</p>
                </div>

                {/* Clean Card Footer: Price on Left, Buy Button on Right */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#F0F0F0]">
                  <div>
                    <div className="font-display text-xl font-extrabold text-[#B8001A] tabular-nums leading-none">
                      {formatINR(ed.priceINR)}
                    </div>
                    <div className="text-xs text-[#888888] line-through tabular-nums mt-0.5">
                      MRP {formatINR(ed.mrpINR)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleBuyNow(ed, 1);
                    }}
                    className="px-5 py-2.5 rounded-full bg-[#111111] hover:bg-[#333333] text-white text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    Buy {formatINR(ed.priceINR)}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── 4. "INCLUDED IN THE BOX" MEDALLION GRID (ANBERNIC OFFICIAL STORE SECTION) ── */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-2xl p-6 sm:p-10 border border-[#E5E5E1]">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-center text-[#111111] mb-8">
            Included in the box
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
            {BOX_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex flex-col items-center text-center">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#F4F2EE] flex items-center justify-center mb-3 text-[#111111]">
                    <Icon size={30} strokeWidth={1.6} />
                  </div>
                  <div className="font-bold text-xs sm:text-sm text-[#111111]">{item.title}</div>
                  <div className="text-[11px] text-[#666666] mt-0.5">{item.sub}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 5. 2-COLUMN "ABOUT + SPECIFICATIONS TABLE" (ANBERNIC OFFICIAL PDP PATTERN) ── */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 5 Cols: Bold Editorial Overview */}
          <div className="lg:col-span-5 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#666666]">
              About the {edition.pillLabel}
            </span>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-[#111111] leading-snug">
              Plug into any TV for instant{" "}
              <span className="text-[#B8001A]">60fps retro arcade gaming</span> — pre-loaded
              and individually tested in our Bangalore warehouse.
            </p>
          </div>

          {/* Right 7 Cols: Clean #EFECE6 Rounded Key-Value Spec Table */}
          <div className="lg:col-span-7 bg-[#EFECE6] rounded-2xl p-6 sm:p-8 border border-[#E5E5E1]">
            <dl className="divide-y divide-[#DDD9D0] text-xs sm:text-sm">
              <div className="py-3 grid grid-cols-3 gap-4">
                <dt className="font-bold text-[#111111]">Edition</dt>
                <dd className="col-span-2 text-[#333333]">{edition.title}</dd>
              </div>
              <div className="py-3 grid grid-cols-3 gap-4">
                <dt className="font-bold text-[#111111]">Built-In Games</dt>
                <dd className="col-span-2 text-[#333333] font-semibold">{edition.gamesCount}</dd>
              </div>
              <div className="py-3 grid grid-cols-3 gap-4">
                <dt className="font-bold text-[#111111]">Emulators</dt>
                <dd className="col-span-2 text-[#333333]">{edition.emulatorsCount}</dd>
              </div>
              <div className="py-3 grid grid-cols-3 gap-4">
                <dt className="font-bold text-[#111111]">Controllers</dt>
                <dd className="col-span-2 text-[#333333]">{edition.controllers}</dd>
              </div>
              <div className="py-3 grid grid-cols-3 gap-4">
                <dt className="font-bold text-[#111111]">Video Output</dt>
                <dd className="col-span-2 text-[#333333]">{edition.output}</dd>
              </div>
              <div className="py-3 grid grid-cols-3 gap-4">
                <dt className="font-bold text-[#111111]">Storage Card</dt>
                <dd className="col-span-2 text-[#333333]">{edition.sdCard}</dd>
              </div>
              <div className="py-3 grid grid-cols-3 gap-4">
                <dt className="font-bold text-[#111111]">Shipping &amp; COD</dt>
                <dd className="col-span-2 text-emerald-800 font-bold">
                  Free Shipping + Free Cash on Delivery (₹0 Extra Fee)
                </dd>
              </div>
              <div className="py-3 grid grid-cols-3 gap-4">
                <dt className="font-bold text-[#111111]">QC &amp; Return Policy</dt>
                <dd className="col-span-2 text-[#333333]">
                  100% Pre-Tested &amp; Verified Before Dispatch (Complete Kit · Final Sale)
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* ── 6. FLOATING STICKY MINI-BAR (APPEARS ON SCROLL PAST MAIN BUY BOX) ── */}
      {showStickyBar && (
        <aside className="fixed bottom-4 right-4 left-4 sm:left-auto z-40 bg-white rounded-2xl border border-[#DCDCDC] shadow-xl p-3 sm:px-5 flex items-center justify-between gap-4 max-w-xl">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-12 h-12 rounded-lg bg-white border border-[#E5E5E5] shrink-0 overflow-hidden">
              <Image
                src={edition.gallery[0].src}
                alt={edition.pillLabel}
                fill
                sizes="48px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-xs sm:text-sm text-[#111111] truncate">
                {edition.pillLabel}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-extrabold text-sm text-[#B8001A] tabular-nums">
                  {formatINR(edition.priceINR)}
                </span>
                <span className="text-xs text-[#888888] line-through tabular-nums">
                  {formatINR(edition.mrpINR)}
                </span>
                <span className="text-[10px] font-semibold text-emerald-700">· Free COD</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            className="px-5 py-2.5 rounded-full bg-[#F5C518] hover:bg-[#E6B60B] text-[#111111] font-bold text-xs sm:text-sm shrink-0 cursor-pointer"
          >
            Add to Cart
          </button>
        </aside>
      )}
    </div>
  );
}
