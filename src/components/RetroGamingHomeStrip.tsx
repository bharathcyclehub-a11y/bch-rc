"use client";

import Image from "next/image";
import Link from "next/link";

/**
 * Pixelated 8-bit / Minecraft-style SVG Gamepad icon.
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
      className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-4 sm:py-6"
    >
      <Link
        href="/retro-gaming"
        className="group relative block bg-[#F3F1EC] border-3 border-[#111111] shadow-[6px_6px_0px_#111111] hover:shadow-[8px_8px_0px_#111111] hover:-translate-y-0.5 transition-all overflow-hidden"
      >
        {/* Top Voxel Grass / Pixel Block Strip */}
        <div
          className="h-2.5 w-full border-b-2 border-[#111111]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, #5B8731 0px, #5B8731 24px, #72A83D 24px, #72A83D 48px, #4A6F28 48px, #4A6F28 72px)",
          }}
        />

        {/* Slim Single-Row Strip: Live Controller Image + Exact Headline + 2-Word CTA */}
        <div
          className="px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-4"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(17,17,17,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,17,0.04) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        >
          {/* Left: Live Controller Photos + Exact Headline */}
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-center sm:justify-start gap-3.5 sm:gap-4 text-center sm:text-left">
            {/* Live Controller Image Tile */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="relative w-14 h-14 sm:w-16 sm:h-16 bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] overflow-hidden shrink-0">
                <Image
                  src="/products/retro-gaming/live/ultra-2500/3-IMG_1854.jpg"
                  alt="Live 2.4G Wireless Controllers"
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>
              <div className="relative w-14 h-14 sm:w-16 sm:h-16 bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] overflow-hidden shrink-0">
                <Image
                  src="/products/retro-gaming/live/lite-2000/3-IMG_1841.jpg"
                  alt="Live Dual-Shock Wireless Controllers"
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>
            </div>

            {/* Exact Headline from User Screenshot */}
            <h2 className="font-mono text-lg sm:text-2xl lg:text-3xl font-black uppercase tracking-tight text-[#111111] leading-tight">
              PLUG &amp; PLAY{" "}
              <span className="inline-block bg-[#E11D2A] text-white px-2 py-0.5 border-2 border-[#111111] shadow-[3px_3px_0px_#111111]">
                30,000+
              </span>{" "}
              RETRO GAMES ON ANY TV
            </h2>
          </div>

          {/* Right: Simple 2-Word Blocky CTA */}
          <span className="inline-flex items-center gap-2 bg-[#5B8731] group-hover:bg-[#4A6F28] text-white border-2 border-[#111111] px-4 py-2.5 font-mono text-xs sm:text-sm font-black uppercase tracking-wider shadow-[3px_3px_0px_#111111] shrink-0 transition-all">
            <PixelGamepadIcon className="w-4 h-4" />
            <span>SHOP NOW →</span>
          </span>
        </div>
      </Link>
    </section>
  );
}
