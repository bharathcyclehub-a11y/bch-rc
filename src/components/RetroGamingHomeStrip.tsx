"use client";

import Image from "next/image";
import Link from "next/link";

/**
 * Gamepad icon exported for header/navigation badges.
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
      <rect x="11" y="6" width="1" height="1" fill="#E89B3C" />
      <rect x="12" y="7" width="1" height="1" fill="#FFFFFF" />
      <rect x="10" y="7" width="1" height="1" fill="#FFFFFF" />
      <rect x="11" y="8" width="1" height="1" fill="#E89B3C" />
    </svg>
  );
}

export default function RetroGamingHomeStrip() {
  return (
    <section
      aria-label="Retro Gaming Zone"
      className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-4 sm:py-6"
    >
      <Link
        href="/retro-gaming"
        className="group relative block rounded-2xl bg-[#F7F5F0] border border-[#E5E5E0] hover:border-[#151515]/30 shadow-xs hover:shadow-md transition-all overflow-hidden"
      >
        <div className="px-4 sm:px-7 py-4 sm:py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Left: Studio Podium Thumbnail + Clean Editorial Headline */}
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-center sm:justify-start gap-3.5 sm:gap-4 text-center sm:text-left">
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-white border border-[#E5E5E0] shrink-0 shadow-2xs">
              <Image
                src="/products/retro-gaming/studio/pro-podium.webp"
                alt="RetroStick Pro 3D Wireless TV Console"
                fill
                sizes="64px"
                className="object-cover group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
            </div>

            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5C5C5C]">
                <span className="h-2 w-2 rounded-full bg-[#E89B3C]" />
                <span>RETRO GAMING IS BACK</span>
              </div>
              <h2 className="text-base sm:text-xl lg:text-2xl font-bold tracking-tight text-[#151515] leading-snug">
                Bring Back{" "}
                <span className="underline decoration-[#E89B3C] decoration-2 underline-offset-4">
                  The Classics
                </span>{" "}
                — Plug &amp; Play 30,000+ Retro Games on Any TV
              </h2>
            </div>
          </div>

          {/* Right: Clean Solid Pill CTA */}
          <span className="inline-flex items-center gap-2 rounded-full bg-[#151515] group-hover:bg-[#2A2A2A] text-white px-5 py-2.5 text-xs sm:text-sm font-semibold tracking-wide shrink-0 transition-colors">
            <span>Shop Retro Consoles →</span>
          </span>
        </div>
      </Link>
    </section>
  );
}
