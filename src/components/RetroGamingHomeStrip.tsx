"use client";

import Image from "next/image";
import Link from "next/link";
import { formatINR } from "@/lib/utils";

const RETRO_MODELS = [
  {
    id: "s10-gamepad-520",
    tag: "LVL 1 · HANDHELD",
    tagBg: "bg-[#5B8731] text-white",
    name: "S10 HANDHELD GAMEPAD",
    games: "520 CLASSIC GAMES",
    spec: "2.4\" LCD SCREEN + TV OUT",
    price: 1000,
    mrp: 2499,
    liveImg: "/products/retro-gaming/live/gamepad-1000/2-IMG_1832.jpg",
    boxImg: "/products/retro-gaming/live/gamepad-1000/1-IMG_1831.jpg",
  },
  {
    id: "game-stick-lite-4k",
    tag: "LVL 2 · TV ARCADE",
    tagBg: "bg-[#E11D2A] text-white",
    name: "4K GAME STICK LITE",
    games: "10,000+ RETRO GAMES",
    spec: "2× WIRELESS PADS · 9 EMUS",
    price: 2000,
    mrp: 4999,
    liveImg: "/products/retro-gaming/live/lite-2000/3-IMG_1841.jpg",
    boxImg: "/products/retro-gaming/live/lite-2000/1-IMG_1838.jpg",
  },
  {
    id: "game-stick-ultra-3d",
    tag: "★ BOSS LEVEL · PRO 3D",
    tagBg: "bg-[#F5C518] text-[#111111]",
    name: "4K GAME STICK PRO 3D",
    games: "30,000+ 2D & 3D GAMES",
    spec: "2× PS5-STYLE PADS · 18 EMUS",
    price: 2499,
    mrp: 5999,
    liveImg: "/products/retro-gaming/live/ultra-2500/3-IMG_1854.jpg",
    boxImg: "/products/retro-gaming/live/ultra-2500/1-IMG_1852.jpg",
  },
];

/**
 * Pixelated 8-bit / Minecraft-style SVG Gamepad & Voxel Cube icon.
 */
export function PixelGamepadIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      className={className}
      style={{ shapeRendering: "crispEdges" }}
      aria-hidden="true"
    >
      <rect x="2" y="4" width="12" height="2" />
      <rect x="1" y="6" width="14" height="5" />
      <rect x="1" y="11" width="3" height="2" />
      <rect x="12" y="11" width="3" height="2" />
      {/* D-pad */}
      <rect x="4" y="6" width="1" height="3" fill="#FFFFFF" />
      <rect x="3" y="7" width="3" height="1" fill="#FFFFFF" />
      {/* Action buttons */}
      <rect x="11" y="6" width="1" height="1" fill="#F5C518" />
      <rect x="12" y="7" width="1" height="1" fill="#E11D2A" />
      <rect x="10" y="7" width="1" height="1" fill="#3B82F6" />
      <rect x="11" y="8" width="1" height="1" fill="#22C55E" />
    </svg>
  );
}

export default function RetroGamingHomeStrip() {
  return (
    <section
      aria-label="4K Retro Gaming Zone"
      className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-6 sm:py-10"
    >
      {/* Outer Minecraft / 8-Bit Voxel Block Frame: sharp 90° square corners + hard pixel shadow */}
      <div className="relative bg-[#F3F1EC] border-4 border-[#111111] shadow-[8px_8px_0px_#111111] overflow-hidden">
        {/* Top Voxel Grass / Pixel Block Strip */}
        <div
          className="h-3 w-full border-b-2 border-[#111111]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, #5B8731 0px, #5B8731 24px, #72A83D 24px, #72A83D 48px, #4A6F28 48px, #4A6F28 72px)",
          }}
        />

        {/* Subtle Square Pixel Grid Background Overlay */}
        <div
          className="p-4 sm:p-7 lg:p-8 space-y-6"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(17,17,17,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,17,0.04) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        >
          {/* ── Top Row: Blocky Header + Live Modern TV Setup Preview ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left 6 Cols: Pixel/Minecraft Blocky Copy & CTA */}
            <div className="lg:col-span-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 bg-[#5B8731] text-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-3 py-1 font-mono text-xs font-black uppercase tracking-wider">
                  <PixelGamepadIcon className="w-4 h-4" />
                  NEW · RETRO GAMING ZONE
                </span>
                <span className="inline-flex items-center bg-[#F5C518] text-[#111111] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-2.5 py-1 font-mono text-xs font-black uppercase tracking-wider">
                  FREE COD · 40 IN STOCK
                </span>
              </div>

              <h2 className="font-mono text-2xl sm:text-3xl lg:text-4xl font-black uppercase tracking-tight text-[#111111] leading-none">
                PLUG &amp; PLAY{" "}
                <span className="inline-block bg-[#E11D2A] text-white px-2 py-0.5 border-2 border-[#111111] shadow-[3px_3px_0px_#111111]">
                  30,000+
                </span>{" "}
                RETRO GAMES ON ANY TV
              </h2>

              <p className="font-mono text-xs sm:text-sm font-bold text-[#333333] leading-relaxed">
                Tekken 3 · Super Mario · Contra · GTA Vice City · Street Fighter II.
                100% Warehouse Pre-Tested with 2× Wireless Controllers &amp; Free Cash on Delivery.
              </p>

              {/* Blocky Spec Chips */}
              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  "■ 4K HDMI PLUG & PLAY",
                  "■ 2× 2.4G WIRELESS PADS",
                  "■ NO INTERNET NEEDED",
                  "■ STARTS @ ₹1,000",
                ].map((chip) => (
                  <span
                    key={chip}
                    className="bg-white border-2 border-[#111111] px-2.5 py-1 font-mono text-[11px] font-black text-[#111111] shadow-[2px_2px_0px_#111111]"
                  >
                    {chip}
                  </span>
                ))}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  href="/retro-gaming"
                  className="inline-flex items-center gap-2.5 bg-[#5B8731] hover:bg-[#4A6F28] text-white border-2 border-[#111111] px-6 py-3.5 font-mono text-xs sm:text-sm font-black uppercase tracking-wider shadow-[4px_4px_0px_#111111] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#111111] transition-all"
                >
                  <PixelGamepadIcon className="w-4 h-4" />
                  <span>[ ▶ ENTER RETRO GAMING STORE ]</span>
                </Link>
              </div>
            </div>

            {/* Right 6 Cols: Modern Live TV Arcade Image + Live Unboxed Controllers Inset */}
            <div className="lg:col-span-6">
              <Link
                href="/retro-gaming"
                className="group relative block bg-white border-3 border-[#111111] shadow-[6px_6px_0px_#111111] p-2 sm:p-3 transition-transform hover:-translate-y-0.5"
              >
                <div
                  className="relative w-full bg-[#111111] border-2 border-[#111111]"
                  style={{ aspectRatio: "16 / 9", overflow: "clip" }}
                >
                  <Image
                    src="/products/retro-gaming/stitch-light/light-asset-1.jpg"
                    alt="4K Retro Game Stick live on modern living room TV with wireless controllers"
                    fill
                    sizes="(max-width: 1024px) 100vw, 560px"
                    className="object-cover"
                  />

                  {/* Top-left blocky live badge */}
                  <div className="absolute top-2.5 left-2.5 bg-[#111111] text-[#7CF994] border-2 border-white px-2.5 py-1 font-mono text-[10px] sm:text-xs font-black uppercase tracking-wider">
                    ● 4K 60FPS TV OUTPUT · PLUG &amp; PLAY
                  </div>

                  {/* Bottom-right Picture-in-Picture: Real Live Warehouse Photo of Both PS5 Wireless Controllers */}
                  <div className="absolute bottom-2.5 right-2.5 w-28 sm:w-36 bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-1">
                    <div
                      className="relative w-full"
                      style={{ aspectRatio: "4 / 3", overflow: "clip" }}
                    >
                      <Image
                        src="/products/retro-gaming/live/ultra-2500/3-IMG_1854.jpg"
                        alt="Live warehouse photo of 2x wireless controllers"
                        fill
                        sizes="144px"
                        className="object-cover"
                      />
                    </div>
                    <div className="bg-[#111111] text-white text-center font-mono text-[9px] font-black uppercase py-0.5 mt-0.5">
                      LIVE WAREHOUSE KIT
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          </div>

          {/* ── Bottom Row: 3 Square Blocky Live Warehouse Console Cards ── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 pt-2">
            {RETRO_MODELS.map((m) => (
              <Link
                key={m.id}
                href="/retro-gaming"
                className="group bg-white border-3 border-[#111111] shadow-[5px_5px_0px_#111111] hover:shadow-[7px_7px_0px_#111111] hover:-translate-y-0.5 transition-all p-3.5 flex flex-col justify-between gap-3"
              >
                {/* Top Block Header */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`border-2 border-[#111111] px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider shadow-[2px_2px_0px_#111111] ${m.tagBg}`}
                  >
                    {m.tag}
                  </span>
                  <span className="font-mono text-[11px] font-black text-[#5B8731]">
                    [40 IN STOCK]
                  </span>
                </div>

                {/* Live Warehouse Photo Stage with Box Inset */}
                <div
                  className="relative w-full bg-[#F8F8F8] border-2 border-[#111111]"
                  style={{ aspectRatio: "16 / 10", overflow: "clip" }}
                >
                  <Image
                    src={m.liveImg}
                    alt={m.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 360px"
                    className="object-cover group-hover:scale-103 transition-transform duration-300"
                  />
                  {/* Mini Retail Box Corner Thumbnail */}
                  <div className="absolute bottom-1.5 right-1.5 w-12 h-12 bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] overflow-hidden">
                    <Image
                      src={m.boxImg}
                      alt={`${m.name} box`}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                  <span className="absolute top-1.5 left-1.5 bg-white/95 border border-[#111111] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-[#111111]">
                    LIVE PHOTO
                  </span>
                </div>

                {/* Console Title & Specs */}
                <div>
                  <div className="font-mono text-sm sm:text-base font-black text-[#111111] uppercase leading-tight">
                    {m.name}
                  </div>
                  <div className="font-mono text-xs font-black text-[#E11D2A] mt-0.5">
                    {m.games}
                  </div>
                  <div className="font-mono text-[11px] font-bold text-[#555555] mt-0.5">
                    {m.spec}
                  </div>
                </div>

                {/* Blocky Price & Play CTA Footer */}
                <div className="pt-2.5 border-t-2 border-dashed border-[#CCCCCC] flex items-center justify-between gap-2">
                  <div>
                    <div className="font-mono text-lg sm:text-xl font-black text-[#111111] tabular-nums leading-none">
                      {formatINR(m.price)}
                    </div>
                    <div className="font-mono text-[10px] font-bold text-[#888888] line-through tabular-nums mt-0.5">
                      MRP {formatINR(m.mrp)}
                    </div>
                  </div>

                  <span className="bg-[#F5C518] group-hover:bg-[#5B8731] group-hover:text-white text-[#111111] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-3 py-2 font-mono text-xs font-black uppercase tracking-wider transition-colors">
                    [ BUY {formatINR(m.price)} → ]
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
