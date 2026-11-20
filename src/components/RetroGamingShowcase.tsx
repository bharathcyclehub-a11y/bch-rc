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
import { PixelGamepadIcon } from "@/components/RetroGamingHomeStrip";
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
    shortName: "S10 HANDHELD",
    pillLabel: "S10 Handheld Gamepad · 520 Games",
    gamesShort: "520+ Games",
    hardwareShort: "LCD + TV Out",
    memoryLabel: "Built-In Flash (520 Retro 8-Bit Hits)",
    controllerPill: "Handheld 2.4\" LCD Screen + AV TV-Out + BL-5C Battery",
    title: "S10 DIGITAL CONTROLLER GAMEPAD — 520 CLASSIC GAMES (HANDHELD + TV OUT)",
    badge: "LVL 1 · POCKET HANDHELD",
    badgeColor: "bg-[#5B8731] text-white",
    priceINR: 1000,
    mrpINR: 2499,
    stockCount: 40,
    gamesCount: "520 Built-In Classic 8-Bit Games",
    emulatorsCount: "Classic 8-Bit Arcade & FC Console Engine (Mario, Contra, Tank 1990 & more)",
    cpu: "Dedicated 8-Bit Retro Gaming SoC",
    output: "Built-In 2.4\" Full-Color LCD Screen + Direct AV TV-Out",
    outputShort: "2.4\" Color LCD + AV TV-Out",
    sdCard: "On-Board Non-Volatile Flash Memory (520 Games Pre-Loaded)",
    sdShort: "520 Built-In 8-Bit Hits",
    controllers: "Ergonomic Dual-Grip Handheld Controller with Dual Front Speakers",
    controllersShort: "Handheld Dual-Grip + Speakers",
    gallery: [
      {
        src: "/products/retro-gaming/live/gamepad-1000/3-IMG_1833.jpg",
        label: "Live Warehouse Photo · 2.4\" Color LCD Screen & Arcade Controls",
      },
      {
        src: "/products/retro-gaming/live/gamepad-1000/2-IMG_1832.jpg",
        label: "Live Warehouse Photo · S10 Gamepad Powered On with Retail Box",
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
    shortName: "4K STICK LITE",
    pillLabel: "4K Game Stick Lite · 10,000+ Games",
    gamesShort: "10,000+ Games",
    hardwareShort: "2× Pads · 4K",
    memoryLabel: "64GB MicroSD (10,000+ Games)",
    controllerPill: "2× Classic Dual-Shock Wireless Pads (9 Emulators)",
    title: "4K RETRO GAME STICK LITE — CLASSIC BLACK (10,000+ GAMES & 2× WIRELESS PADS)",
    badge: "LVL 2 · BESTSELLER",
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
        src: "/products/retro-gaming/live/lite-2000/3-IMG_1841.jpg",
        label: "Live Warehouse Photo · 2× 2.4GHz Wireless Dual-Shock Controllers",
      },
      {
        src: "/products/retro-gaming/live/lite-2000/4-IMG_1842.jpg",
        label: "Live Warehouse Photo · Dual Analog Thumbsticks & Colored Action Buttons",
      },
      {
        src: "/products/retro-gaming/live/lite-2000/8-IMG_1846.jpg",
        label: "Live Warehouse Photo · 4K Ultra HD Game Stick Lite HDMI Dongle",
      },
      {
        src: "/products/retro-gaming/live/lite-2000/2-IMG_1839.jpg",
        label: "Live Warehouse Photo · Unboxed Tray & Complete Controller Kit",
      },
      {
        src: "/products/retro-gaming/live/lite-2000/1-IMG_1838.jpg",
        label: "Live Warehouse Photo · 4K Game Stick Lite Retail Box",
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
    shortName: "4K STICK PRO",
    pillLabel: "4K Game Stick Pro 3D · 30,000+ Games",
    gamesShort: "30,000+ Games",
    hardwareShort: "PS5 Pads · 3D",
    memoryLabel: "128GB High-Speed (30,000+ 2D & 3D Games)",
    controllerPill: "2× Next-Gen PS5-Style Wireless Pads (18 Emulators · 3D)",
    title: "RETROSTICK 4K PRO — 3D ULTRA WIRELESS CONSOLE & EMULATORS (30,000+ GAMES)",
    badge: "★ BOSS LEVEL · PRO 3D",
    badgeColor: "bg-[#F5C518] text-[#111111]",
    popularPill: "★ MOST POPULAR",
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
        src: "/products/retro-gaming/live/ultra-2500/3-IMG_1854.jpg",
        label: "Live Warehouse Photo · 2× Arctic White PS5-Style 2.4G Wireless Controllers",
      },
      {
        src: "/products/retro-gaming/live/ultra-2500/4-IMG_1855.jpg",
        label: "Live Warehouse Photo · Ergonomic Dual-Tone Controller Close-Up",
      },
      {
        src: "/products/retro-gaming/live/ultra-2500/8-IMG_1860.jpg",
        label: "Live Warehouse Photo · White 4K Ultra HD Game Stick Pro HDMI Console",
      },
      {
        src: "/products/retro-gaming/live/ultra-2500/2-IMG_1853.jpg",
        label: "Live Warehouse Photo · Open Box Protective Tray & Dual Controllers",
      },
      {
        src: "/products/retro-gaming/live/ultra-2500/1-IMG_1852.jpg",
        label: "Live Warehouse Photo · 2.4G Wireless 3D 4K Retail Box",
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
  { title: "4K Game Stick", sub: "HDMI TV Console", icon: Tv },
  { title: "2× Gamepads", sub: "2.4G Dual Analog", icon: Gamepad2 },
  { title: "MicroSD Card", sub: "10K / 30K Games", icon: HardDrive },
  { title: "2.4G Receiver", sub: "Zero-Lag Dongle", icon: Radio },
  { title: "HDMI Extender", sub: "Flexible TV Fit", icon: Cable },
  { title: "USB Power & Box", sub: "100% QC Tested", icon: Usb },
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
    sysBg: "bg-[#5B8731]",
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
  const [editionIdx, setEditionIdx] = useState<number>(2);
  const [activeThumb, setActiveThumb] = useState<number>(0);
  const [qty, setQty] = useState<number>(1);
  const [addedToast, setAddedToast] = useState<boolean>(false);
  const [showStickyBar, setShowStickyBar] = useState<boolean>(false);
  const gamesRailRef = useRef<HTMLDivElement>(null);
  const mainGalleryRef = useRef<HTMLDivElement>(null);
  const thumbStripRef = useRef<HTMLDivElement>(null);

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
    rail.scrollBy({ left: dir * 310, behavior: "smooth" });
  };

  return (
    <div
      className="w-full bg-[#F3F1EC] text-[#111111] pb-6 sm:pb-12"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(17,17,17,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,17,0.035) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      {/* Top Minecraft / Voxel Grass Block Strip */}
      <div
        className="h-3 w-full border-b-2 border-[#111111]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, #5B8731 0px, #5B8731 24px, #72A83D 24px, #72A83D 48px, #4A6F28 48px, #4A6F28 72px)",
        }}
      />

      {/* ── 1. ABOVE THE FOLD: SQUARE MINECRAFT / 8-BIT BLOCKY BUY-BOX & 3-CARD EDITION SELECTOR ── */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-3.5 pb-4 sm:pt-6 sm:pb-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 lg:gap-10 lg:items-stretch">
          {/* Left Column (6 Cols): Square Blocky Main Gallery Stage + Horizontal Thumbnail Strip + 3 Trust Blocks */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-3.5">
            {/* Large White Main Product Container (flex-1 so Left & Right columns align on exact same bottom line) */}
            <div className="w-full flex-1 flex flex-col bg-white border-3 border-[#111111] p-3 sm:p-4 relative shadow-[6px_6px_0px_#111111]">
              {/* Top-left floating blocky badge */}
              <div className="absolute top-5 left-5 z-10 inline-flex items-center gap-1.5 bg-[#111111] text-[#7CF994] border-2 border-white px-2.5 py-1 font-mono text-[10px] sm:text-[11px] font-black tracking-wider shadow-[2px_2px_0px_#111111] pointer-events-none">
                ■ LIVE WAREHOUSE PHOTO · 60FPS
              </div>

              {/* Side-Scrollable Horizontal Snap Carousel Track + Prev/Next Controls */}
              <div className="relative w-full flex-1 min-h-[260px] sm:min-h-[300px] bg-white border-2 border-[#111111] flex">
                {/* Left / Right Carousel Controls */}
                <button
                  type="button"
                  onClick={() => goToGallerySlide(activeThumb - 1)}
                  aria-label="Previous product photo"
                  style={{ touchAction: "manipulation" }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 bg-white/95 hover:bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] active:translate-x-[1px] flex items-center justify-center text-[#111111] cursor-pointer rounded-none"
                >
                  <ChevronLeft size={16} strokeWidth={2.5} />
                </button>
                <button
                  type="button"
                  onClick={() => goToGallerySlide(activeThumb + 1)}
                  aria-label="Next product photo"
                  style={{ touchAction: "manipulation" }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 bg-white/95 hover:bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] active:translate-x-[1px] flex items-center justify-center text-[#111111] cursor-pointer rounded-none"
                >
                  <ChevronRight size={16} strokeWidth={2.5} />
                </button>

                <div
                  ref={mainGalleryRef}
                  onScroll={handleMainGalleryScroll}
                  tabIndex={0}
                  role="region"
                  aria-roledescription="carousel"
                  aria-label={`${edition.shortName} live warehouse photos`}
                  style={{
                    overscrollBehaviorX: "contain",
                    touchAction: "manipulation",
                  }}
                  className="no-scrollbar flex w-full flex-1 overflow-x-auto snap-x snap-mandatory"
                >
                  {edition.gallery.map((img, i) => (
                    <div
                      key={img.src + i}
                      role="group"
                      aria-roledescription="slide"
                      aria-label={`${i + 1} of ${edition.gallery.length}`}
                      className="relative w-full flex-[0_0_100%] snap-center min-h-[260px] sm:min-h-[300px]"
                    >
                      <Image
                        src={img.src}
                        alt={img.label}
                        fill
                        sizes="(max-width: 1024px) 100vw, 580px"
                        className={img.isContain ? "object-contain p-2 sm:p-4" : "object-cover"}
                        priority={i === 0}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Caption + Counter Block */}
              <div className="mt-2.5 flex items-center justify-between gap-2 font-mono text-xs text-[#333333] shrink-0">
                <span className="font-bold truncate">{currentMedia.label}</span>
                <span
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-1.5 bg-[#F3F1EC] border-2 border-[#111111] px-2.5 py-0.5 text-[11px] font-black text-[#111111] shrink-0 shadow-[2px_2px_0px_#111111]"
                >
                  <ZoomIcon size={12} />
                  {activeThumb + 1}/{edition.gallery.length}
                </span>
              </div>
            </div>

            {/* Horizontal Square Block Thumbnail Strip Below Main Gallery */}
            <div
              ref={thumbStripRef}
              style={{ overscrollBehaviorX: "contain", touchAction: "manipulation" }}
              className="no-scrollbar flex gap-2.5 overflow-x-auto snap-x pb-1 shrink-0"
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
                    className={`relative w-18 h-18 sm:w-20 sm:h-20 bg-white shrink-0 snap-start transition-all cursor-pointer overflow-hidden border-2 ${
                      isSelected
                        ? "border-[#111111] shadow-[3px_3px_0px_#5B8731] -translate-y-0.5"
                        : "border-[#111111]/40 opacity-75 hover:opacity-100 hover:border-[#111111]"
                    }`}
                  >
                    <Image
                      src={img.src}
                      alt={img.label}
                      fill
                      sizes="80px"
                      className={img.isContain ? "object-contain p-1" : "object-cover"}
                    />
                  </button>
                );
              })}
            </div>

            {/* 3 Blocky Trust Cards Under Gallery — Single Line on Mobile & Desktop */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 shrink-0">
              <div className="bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] sm:shadow-[3px_3px_0px_#111111] p-1.5 sm:p-3 flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5">
                <div className="w-6 h-6 sm:w-8 sm:h-8 bg-[#5B8731] text-white border-2 border-[#111111] flex items-center justify-center shrink-0">
                  <ShieldCheck size={14} className="sm:w-4 sm:h-4" />
                </div>
                <div className="min-w-0 font-mono">
                  <div className="text-[10px] sm:text-xs font-black text-[#111111] uppercase whitespace-nowrap leading-tight">
                    <span className="sm:hidden">100% QC</span>
                    <span className="hidden sm:inline">100% QC Tested</span>
                  </div>
                  <div className="hidden sm:block text-[10px] font-bold text-[#555555]">
                    Verified before ship
                  </div>
                </div>
              </div>

              <div className="bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] sm:shadow-[3px_3px_0px_#111111] p-1.5 sm:p-3 flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5">
                <div className="w-6 h-6 sm:w-8 sm:h-8 bg-[#E11D2A] text-white border-2 border-[#111111] flex items-center justify-center shrink-0">
                  <Truck size={14} className="sm:w-4 sm:h-4" />
                </div>
                <div className="min-w-0 font-mono">
                  <div className="text-[10px] sm:text-xs font-black text-[#111111] uppercase whitespace-nowrap leading-tight">
                    <span className="sm:hidden">24H Ship</span>
                    <span className="hidden sm:inline">24h Dispatch</span>
                  </div>
                  <div className="hidden sm:block text-[10px] font-bold text-[#555555]">
                    Bangalore Hub
                  </div>
                </div>
              </div>

              <div className="bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] sm:shadow-[3px_3px_0px_#111111] p-1.5 sm:p-3 flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5">
                <div className="w-6 h-6 sm:w-8 sm:h-8 bg-[#F5C518] text-[#111111] border-2 border-[#111111] flex items-center justify-center shrink-0">
                  <Banknote size={14} className="sm:w-4 sm:h-4" />
                </div>
                <div className="min-w-0 font-mono">
                  <div className="text-[10px] sm:text-xs font-black text-[#111111] uppercase whitespace-nowrap leading-tight">
                    Free COD
                  </div>
                  <div className="hidden sm:block text-[10px] font-bold text-[#555555]">
                    Pay at doorstep
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column (6 Cols): Square Blocky Minecraft / Stitch Buy Box */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-4 sm:gap-5">
            {/* 1. Rating Block + Edition Pill (Single Line on Mobile & Desktop) + Title */}
            <div className="space-y-2.5 sm:space-y-3">
              <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap overflow-x-auto no-scrollbar">
                <span
                  className={`inline-flex items-center gap-1 sm:gap-1.5 border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-2 sm:px-2.5 py-0.5 sm:py-1 font-mono text-[10px] sm:text-xs font-black uppercase shrink-0 ${edition.badgeColor}`}
                >
                  <PixelGamepadIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  {edition.badge}
                </span>
                <span className="inline-flex items-center gap-1 sm:gap-1.5 bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-2 sm:px-2.5 py-0.5 sm:py-1 font-mono text-[10px] sm:text-xs font-bold text-[#111111] shrink-0">
                  <span className="text-amber-500">★★★★★</span>
                  <strong>4.9</strong>
                  <span className="text-[#666666]">(128+ buyers)</span>
                </span>
              </div>

              <h1 className="font-mono text-lg sm:text-3xl font-black uppercase tracking-tight text-[#111111] leading-tight sm:leading-snug">
                {edition.title}
              </h1>
            </div>

            {/* 2. Square Blocky Price Card (Compact 2-Line Layout on Mobile) */}
            <div className="bg-white border-3 border-[#111111] p-3 sm:p-5 space-y-2 sm:space-y-3 shadow-[4px_4px_0px_#111111] sm:shadow-[5px_5px_0px_#111111]">
              <div className="flex items-center justify-between sm:justify-start gap-2 sm:gap-3 whitespace-nowrap">
                <div className="flex items-baseline gap-2 sm:gap-3">
                  <span className="font-mono text-xl sm:text-4xl font-black text-[#E11D2A] tabular-nums">
                    {formatINR(edition.priceINR)}
                  </span>
                  <span className="font-mono text-xs sm:text-lg font-bold text-[#777777] line-through tabular-nums">
                    MRP {formatINR(edition.mrpINR)}
                  </span>
                </div>
                <span className="bg-[#5B8731] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] font-mono text-[10px] sm:text-[11px] font-black uppercase px-1.5 sm:px-2.5 py-0.5 tabular-nums shrink-0">
                  SAVE {formatINR(savingsINR)} ({offPct}% OFF)
                </span>
              </div>

              <div className="pt-2 sm:pt-2.5 border-t-2 border-dashed border-[#CCCCCC] flex items-center justify-between gap-2 font-mono text-[10px] sm:text-xs whitespace-nowrap">
                <div className="flex items-center gap-1 sm:gap-1.5 font-black text-[#5B8731]">
                  <Zap size={13} className="fill-[#5B8731] shrink-0 sm:w-3.5 sm:h-3.5" />
                  <span className="sm:hidden">FREE EXPRESS COD</span>
                  <span className="hidden sm:inline">FREE EXPRESS COD ACROSS INDIA</span>
                </div>
                <div className="text-[#555555] font-bold text-right">
                  OR <strong className="text-[#111111]">{formatINR(Math.round(edition.priceINR / 3))}/MO</strong>{" "}
                  <span className="sm:hidden">EMI</span>
                  <span className="hidden sm:inline">3-MONTH EMI</span>
                </div>
              </div>
            </div>

            {/* 3. "SELECT EDITION & STORAGE" 3-Column Square Blocky Cards */}
            <div className="space-y-3">
              <div className="flex items-center justify-between font-mono">
                <span className="text-xs sm:text-sm font-black uppercase text-[#111111]">
                  ■ SELECT EDITION &amp; GAME LIBRARY
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-2.5">
                {EDITIONS.map((ed, idx) => {
                  const active = editionIdx === idx;
                  return (
                    <button
                      key={ed.id}
                      type="button"
                      onClick={() => selectEdition(idx)}
                      aria-pressed={active}
                      className={`relative text-left px-2 pt-3.5 pb-2.5 sm:p-3.5 sm:pt-4 transition-all cursor-pointer bg-white flex flex-col justify-between gap-2 rounded-none ${
                        active
                          ? "border-3 border-[#111111] shadow-[3px_3px_0px_#5B8731] sm:shadow-[4px_4px_0px_#5B8731] -translate-y-0.5"
                          : "border-2 border-[#111111]/55 hover:border-[#111111] shadow-[2px_2px_0px_#111111]"
                      }`}
                    >
                      {/* Floating "★ MOST POPULAR" square badge on Pro 3D card — spaced cleanly above thumbnail & check */}
                      {ed.popularPill && (
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap bg-[#F5C518] text-[#111111] border-2 border-[#111111] px-1.5 sm:px-2 py-0.5 font-mono text-[8px] sm:text-[9px] font-black uppercase tracking-wider leading-none shadow-[2px_2px_0px_#111111]">
                          {ed.popularPill}
                        </span>
                      )}

                      {/* Top row: Live Photo Thumbnail + Square Radio/Check Indicator */}
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="relative w-9 h-9 sm:w-11 sm:h-11 overflow-hidden bg-[#F4F2EE] border-2 border-[#111111] shrink-0">
                          <Image
                            src={ed.gallery[0].src}
                            alt={ed.shortName}
                            fill
                            sizes="44px"
                            className="object-cover"
                          />
                        </div>
                        <span
                          className={`w-4 h-4 sm:w-5 sm:h-5 border-2 border-[#111111] flex items-center justify-center shrink-0 transition-colors ${
                            active
                              ? "bg-[#5B8731] text-white shadow-[1px_1px_0px_#111111]"
                              : "bg-[#F3F1EC] text-transparent"
                          }`}
                        >
                          <Check size={11} strokeWidth={3.5} className="sm:w-3 sm:h-3" />
                        </span>
                      </div>

                      {/* Middle: Uniform Single-Line Short Title + Games + Hardware */}
                      <div className="min-w-0 space-y-0.5 font-mono">
                        <div className="text-[10.5px] sm:text-sm font-black text-[#111111] leading-tight uppercase whitespace-nowrap truncate">
                          {ed.shortName}
                        </div>
                        <div className="text-[10px] sm:text-xs font-bold text-[#444444] leading-tight whitespace-nowrap truncate">
                          {ed.gamesShort}
                        </div>
                        <div
                          className={`text-[9.5px] sm:text-[11px] font-black leading-tight whitespace-nowrap truncate ${
                            active ? "text-[#E11D2A]" : "text-[#666666]"
                          }`}
                        >
                          {ed.hardwareShort}
                        </div>
                      </div>

                      {/* Bottom: Single-Line Price + Strikethrough MRP */}
                      <div className="pt-1.5 sm:pt-2 border-t-2 border-dashed border-[#DDDDDD] flex items-baseline justify-between gap-1 font-mono whitespace-nowrap">
                        <span
                          className={`text-xs sm:text-base font-black tabular-nums ${
                            active ? "text-[#E11D2A]" : "text-[#111111]"
                          }`}
                        >
                          {formatINR(ed.priceINR)}
                        </span>
                        <span className="text-[9.5px] sm:text-xs font-bold text-[#888888] line-through tabular-nums">
                          {formatINR(ed.mrpINR)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Blocky Minecraft Conversion Action Block: Stepper + Yellow Add to Cart, then Full-Width Grass-Green / Black COD Button */}
            <div className="space-y-3 pt-1 font-mono">
              <div className="flex items-center gap-3">
                {/* Inline Square Quantity Stepper */}
                <div className="inline-flex items-center bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-1.5 py-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 inline-flex items-center justify-center text-[#111111] hover:bg-neutral-100 cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-8 text-center text-sm font-black tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(10, q + 1))}
                    className="w-8 h-8 inline-flex items-center justify-center text-[#111111] hover:bg-neutral-100 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                {/* Blocky Yellow Add to Cart Button */}
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="flex-1 py-3.5 px-6 bg-[#F5C518] hover:bg-[#E6B60B] text-[#111111] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#111111] font-black text-xs sm:text-sm uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 rounded-none"
                >
                  {addedToast ? (
                    <>
                      <Check size={16} strokeWidth={3} /> [ ADDED TO CART ]
                    </>
                  ) : (
                    <>
                      <ShoppingCart size={16} strokeWidth={2.5} /> [ + ADD TO CART ]
                    </>
                  )}
                </button>
              </div>

              {/* Full-Width Minecraft Grass-Green / Charcoal Buy It Now COD Button */}
              <button
                type="button"
                onClick={() => handleBuyNow(edition, qty)}
                className="w-full py-4 px-6 bg-[#5B8731] hover:bg-[#4A6F28] text-white border-2 border-[#111111] shadow-[5px_5px_0px_#111111] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#111111] font-black text-xs sm:text-base uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 rounded-none"
              >
                <PixelGamepadIcon className="w-5 h-5" />
                <span>
                  [ ▶ BUY IT NOW — PAY {formatINR(edition.priceINR * qty)} CASH ON DELIVERY ]
                </span>
              </button>

              <p className="text-center text-[11px] font-bold text-[#444444]">
                ■ Zero upfront payment required. 100% pre-tested kit dispatched from Bangalore in 24h.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. HORIZONTAL SIDE-SCROLLING PRELOADED GAMES CAROUSEL (BLOCKY SQUARE CARDS) ── */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3.5 sm:py-6">
        <div className="mb-3 sm:mb-4">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-block bg-[#111111] text-[#F5C518] px-2 sm:px-2.5 py-0.5 font-mono text-[10px] sm:text-[11px] font-black uppercase tracking-wider whitespace-nowrap">
              ■ ZERO DOWNLOADS · 60 FPS
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => scrollGamesRail(-1)}
                aria-label="Scroll games left"
                className="w-8 h-8 sm:w-9 sm:h-9 bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] sm:shadow-[3px_3px_0px_#111111] active:translate-x-[1px] active:translate-y-[1px] flex items-center justify-center text-[#111111] cursor-pointer rounded-none"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => scrollGamesRail(1)}
                aria-label="Scroll games right"
                className="w-8 h-8 sm:w-9 sm:h-9 bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] sm:shadow-[3px_3px_0px_#111111] active:translate-x-[1px] active:translate-y-[1px] flex items-center justify-center text-[#111111] cursor-pointer rounded-none"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <h2 className="font-mono text-base sm:text-2xl lg:text-3xl font-black uppercase text-[#111111] leading-tight mt-1.5">
            PRELOADED ARCADE HITS READY IN 60 SECONDS
          </h2>
        </div>

        {/* Single-Row Horizontal Side-Scroll Container */}
        <div
          ref={gamesRailRef}
          className="no-scrollbar flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory pb-2"
        >
          {GAME_CARDS.map((g) => (
            <div
              key={g.title}
              className="w-[260px] sm:w-[285px] shrink-0 snap-start bg-white p-3 border-2 border-[#111111] shadow-[4px_4px_0px_#111111] flex flex-col gap-3 rounded-none"
            >
              <div
                className="relative w-full bg-[#111111] border-2 border-[#111111]"
                style={{ aspectRatio: "16 / 10", overflow: "clip" }}
              >
                <Image
                  src={g.img}
                  alt={g.title}
                  fill
                  sizes="285px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />

                {/* Top Console Block + 60 FPS Block */}
                <span
                  className={`absolute top-2 left-2 ${g.sysBg} text-white border border-white px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider`}
                >
                  {g.sys}
                </span>
                <span className="absolute top-2 right-2 bg-[#111111] text-[#7CF994] border border-white px-2 py-0.5 font-mono text-[10px] font-black">
                  {g.perf}
                </span>

                {/* Bottom Genre + Star Rating */}
                <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between font-mono text-[11px] font-black text-white">
                  <span>{g.genre}</span>
                  <span className="text-[#F5C518]">★ {g.rating}</span>
                </div>
              </div>

              <div className="px-1 pb-0.5 font-mono">
                <div className="font-black text-sm text-[#111111] uppercase truncate">
                  {g.title}
                </div>
                <div className="text-xs font-bold text-[#666666] truncate mt-0.5">{g.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── 3. "INCLUDED IN THE BOX" SQUARE BLOCK GRID (COMPACT 3x2 MOBILE / 6x1 DESKTOP) ── */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2.5 sm:py-5">
        <h2 className="font-mono text-sm sm:text-2xl font-black uppercase text-center text-[#111111] mb-2.5 sm:mb-4">
          ■ INCLUDED IN THE COMPLETE WAREHOUSE KIT
        </h2>

        <div className="grid grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3.5 font-mono">
          {BOX_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white p-2 sm:p-3.5 border-2 border-[#111111] shadow-[2px_2px_0px_#111111] sm:shadow-[4px_4px_0px_#111111] flex flex-col items-center justify-center text-center"
              >
                <div className="w-7 h-7 sm:w-10 sm:h-10 bg-[#F3F1EC] border-2 border-[#111111] flex items-center justify-center mb-1.5 sm:mb-2.5 text-[#111111]">
                  <Icon size={15} strokeWidth={1.9} className="sm:w-5 sm:h-5" />
                </div>
                <div className="font-black text-[10px] sm:text-xs text-[#111111] uppercase leading-tight whitespace-nowrap truncate w-full">
                  {item.title}
                </div>
                <div className="text-[9px] sm:text-[11px] font-bold text-[#666666] mt-0.5 leading-tight whitespace-nowrap truncate w-full">
                  {item.sub}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── 5. 2-COLUMN "ABOUT + SPECIFICATIONS TABLE" (COMPACT MOBILE & DESKTOP) ── */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2.5 sm:py-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-6 items-start font-mono">
          {/* Left 5 Cols: Compact Editorial Overview */}
          <div className="lg:col-span-5 space-y-1.5 sm:space-y-2.5 bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] sm:shadow-[4px_4px_0px_#111111] p-3 sm:p-5">
            <span className="inline-block bg-[#5B8731] text-white border border-[#111111] px-2 py-0.5 text-[10px] sm:text-xs font-black uppercase tracking-wider">
              ■ HARDWARE SPECS
            </span>
            <p className="text-xs sm:text-base font-black uppercase text-[#111111] leading-snug">
              Plug into any TV for instant{" "}
              <span className="text-[#E11D2A]">60FPS retro arcade gaming</span> — pre-loaded
              &amp; QC tested in our Bangalore warehouse.
            </p>
          </div>

          {/* Right 7 Cols: Compact Blocky Key-Value Spec Table */}
          <div className="lg:col-span-7 bg-white p-3 sm:p-6 border-3 border-[#111111] shadow-[4px_4px_0px_#111111] sm:shadow-[5px_5px_0px_#111111]">
            <dl className="divide-y-2 divide-dashed divide-[#CCCCCC] text-[11px] sm:text-sm">
              <div className="py-1.5 sm:py-2.5 grid grid-cols-12 gap-2 sm:gap-4 items-baseline">
                <dt className="col-span-4 font-black uppercase text-[#111111] text-[10px] sm:text-xs">
                  Edition
                </dt>
                <dd className="col-span-8 font-bold text-[#333333] leading-snug">
                  {edition.shortName} · {edition.gamesShort}
                </dd>
              </div>
              <div className="py-1.5 sm:py-2.5 grid grid-cols-12 gap-2 sm:gap-4 items-baseline">
                <dt className="col-span-4 font-black uppercase text-[#111111] text-[10px] sm:text-xs">
                  Games
                </dt>
                <dd className="col-span-8 font-black text-[#E11D2A] leading-snug">
                  {edition.gamesCount}
                </dd>
              </div>
              <div className="py-1.5 sm:py-2.5 grid grid-cols-12 gap-2 sm:gap-4 items-baseline">
                <dt className="col-span-4 font-black uppercase text-[#111111] text-[10px] sm:text-xs">
                  Emulators
                </dt>
                <dd className="col-span-8 font-bold text-[#333333] leading-snug">
                  {edition.id === "s10-gamepad-520"
                    ? "8-Bit Arcade & FC Console Engine"
                    : edition.id === "game-stick-lite-4k"
                      ? "9 Emulators (PS1, Arcade, GBA, SNES, NES)"
                      : "18 Emulators (PS1 3D, PSP, N64, Arcade, GBA)"}
                </dd>
              </div>
              <div className="py-1.5 sm:py-2.5 grid grid-cols-12 gap-2 sm:gap-4 items-baseline">
                <dt className="col-span-4 font-black uppercase text-[#111111] text-[10px] sm:text-xs">
                  Controllers
                </dt>
                <dd className="col-span-8 font-bold text-[#333333] leading-snug">
                  {edition.id === "s10-gamepad-520"
                    ? "Handheld Dual-Grip + Speakers"
                    : edition.id === "game-stick-lite-4k"
                      ? "2× 2.4GHz Wireless Dual-Shock Pads"
                      : "2× 2.4GHz Wireless PS5-Style Pads"}
                </dd>
              </div>
              <div className="py-1.5 sm:py-2.5 grid grid-cols-12 gap-2 sm:gap-4 items-baseline">
                <dt className="col-span-4 font-black uppercase text-[#111111] text-[10px] sm:text-xs">
                  TV Output
                </dt>
                <dd className="col-span-8 font-bold text-[#333333] leading-snug">
                  {edition.outputShort}
                </dd>
              </div>
              <div className="py-1.5 sm:py-2.5 grid grid-cols-12 gap-2 sm:gap-4 items-baseline">
                <dt className="col-span-4 font-black uppercase text-[#111111] text-[10px] sm:text-xs">
                  Storage
                </dt>
                <dd className="col-span-8 font-bold text-[#333333] leading-snug">
                  {edition.id === "s10-gamepad-520"
                    ? "Built-In Flash (520 Pre-Loaded Hits)"
                    : edition.id === "game-stick-lite-4k"
                      ? "64GB High-Speed MicroSD Card"
                      : "128GB High-Speed 3D MicroSD Card"}
                </dd>
              </div>
              <div className="py-1.5 sm:py-2.5 grid grid-cols-12 gap-2 sm:gap-4 items-baseline">
                <dt className="col-span-4 font-black uppercase text-[#111111] text-[10px] sm:text-xs">
                  Shipping
                </dt>
                <dd className="col-span-8 text-[#5B8731] font-black leading-snug">
                  Free Express Shipping + Free COD
                </dd>
              </div>
              <div className="py-1.5 sm:py-2.5 grid grid-cols-12 gap-2 sm:gap-4 items-baseline">
                <dt className="col-span-4 font-black uppercase text-[#111111] text-[10px] sm:text-xs">
                  QC Policy
                </dt>
                <dd className="col-span-8 font-bold text-[#333333] leading-snug">
                  100% QC Tested Before Dispatch
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* ── 6. FLOATING STICKY MINI-BAR (SQUARE BLOCKY) ── */}
      {showStickyBar && (
        <aside className="fixed bottom-3 sm:bottom-4 right-3 sm:right-4 left-3 sm:left-auto z-40 bg-white border-3 border-[#111111] shadow-[5px_5px_0px_#111111] sm:shadow-[6px_6px_0px_#111111] p-2.5 sm:p-3 sm:px-5 flex items-center justify-between gap-2.5 sm:gap-4 max-w-xl font-mono rounded-none">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="relative w-10 h-10 sm:w-12 sm:h-12 bg-white border-2 border-[#111111] shrink-0 overflow-hidden">
              <Image
                src={edition.gallery[0].src}
                alt={edition.pillLabel}
                fill
                sizes="48px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="font-black text-xs sm:text-sm text-[#111111] uppercase whitespace-nowrap truncate">
                {edition.shortName}
              </div>
              <div className="flex items-baseline gap-1.5 sm:gap-2 whitespace-nowrap">
                <span className="font-black text-xs sm:text-sm text-[#E11D2A] tabular-nums">
                  {formatINR(edition.priceINR)}
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-[#888888] line-through tabular-nums">
                  {formatINR(edition.mrpINR)}
                </span>
                <span className="hidden sm:inline text-[10px] font-black text-[#5B8731]">
                  · FREE COD
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            className="px-3 sm:px-4 py-2 sm:py-2.5 bg-[#F5C518] hover:bg-[#E6B60B] text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] sm:shadow-[3px_3px_0px_#111111] font-black text-[11px] sm:text-xs uppercase whitespace-nowrap shrink-0 cursor-pointer rounded-none"
          >
            [ + ADD TO CART ]
          </button>
        </aside>
      )}
    </div>
  );
}
