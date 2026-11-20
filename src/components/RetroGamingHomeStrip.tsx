"use client";

import Image from "next/image";
import Link from "next/link";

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
      className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-6 sm:py-8"
    >
      {/* Single Clickable Minecraft / 8-Bit Voxel Block Banner Strip */}
      <Link
        href="/retro-gaming"
        className="group relative block bg-[#F3F1EC] border-4 border-[#111111] shadow-[8px_8px_0px_#111111] hover:shadow-[10px_10px_0px_#111111] hover:-translate-y-0.5 transition-all overflow-hidden"
      >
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
          className="p-4 sm:p-6 lg:p-7"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(17,17,17,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,17,0.04) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left 7 Cols: Pixel/Minecraft Blocky Copy & CTA */}
            <div className="lg:col-span-7 space-y-3.5">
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

              <p className="font-mono text-xs sm:text-sm font-bold text-[#333333] leading-relaxed max-w-2xl">
                Tekken 3 · Super Mario · Contra · GTA Vice City · Street Fighter II.
                100% Warehouse Pre-Tested Consoles with 2× Wireless Controllers &amp; Free Cash on Delivery.
              </p>

              {/* Blocky Spec Chips */}
              <div className="flex flex-wrap gap-2 pt-0.5">
                {[
                  "■ S10 HANDHELD (520 GAMES) · ₹1,000",
                  "■ 4K STICK LITE (10K GAMES) · ₹2,000",
                  "■ 4K PRO 3D (30K GAMES) · ₹2,499",
                ].map((chip) => (
                  <span
                    key={chip}
                    className="bg-white border-2 border-[#111111] px-2.5 py-1 font-mono text-[11px] font-black text-[#111111] shadow-[2px_2px_0px_#111111]"
                  >
                    {chip}
                  </span>
                ))}
              </div>

              <div className="pt-1.5">
                <span className="inline-flex items-center gap-2.5 bg-[#5B8731] group-hover:bg-[#4A6F28] text-white border-2 border-[#111111] px-6 py-3 font-mono text-xs sm:text-sm font-black uppercase tracking-wider shadow-[4px_4px_0px_#111111] transition-all">
                  <PixelGamepadIcon className="w-4 h-4" />
                  <span>[ ▶ ENTER RETRO GAMING STORE → ]</span>
                </span>
              </div>
            </div>

            {/* Right 5 Cols: Modern Live TV Arcade Image + Live Unboxed Controllers Inset */}
            <div className="lg:col-span-5">
              <div className="relative bg-white border-3 border-[#111111] shadow-[5px_5px_0px_#111111] p-2">
                <div
                  className="relative w-full bg-[#111111] border-2 border-[#111111]"
                  style={{ aspectRatio: "16 / 9", overflow: "clip" }}
                >
                  <Image
                    src="/products/retro-gaming/stitch-light/light-asset-1.jpg"
                    alt="4K Retro Game Stick live on modern living room TV with wireless controllers"
                    fill
                    sizes="(max-width: 1024px) 100vw, 480px"
                    className="object-cover group-hover:scale-103 transition-transform duration-300"
                  />

                  {/* Top-left blocky live badge */}
                  <div className="absolute top-2 left-2 bg-[#111111] text-[#7CF994] border-2 border-white px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider">
                    ● 4K 60FPS TV OUTPUT · PLUG &amp; PLAY
                  </div>

                  {/* Bottom-right Picture-in-Picture: Real Live Warehouse Photo of Both PS5 Wireless Controllers */}
                  <div className="absolute bottom-2 right-2 w-26 sm:w-32 bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-1">
                    <div
                      className="relative w-full"
                      style={{ aspectRatio: "4 / 3", overflow: "clip" }}
                    >
                      <Image
                        src="/products/retro-gaming/live/ultra-2500/3-IMG_1854.jpg"
                        alt="Live warehouse photo of 2x wireless controllers"
                        fill
                        sizes="128px"
                        className="object-cover"
                      />
                    </div>
                    <div className="bg-[#111111] text-white text-center font-mono text-[8px] font-black uppercase py-0.5 mt-0.5">
                      LIVE WAREHOUSE KIT
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Link>
    </section>
  );
}
