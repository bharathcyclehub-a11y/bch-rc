"use client";

import Link from "next/link";

/**
 * Pixelated 8-bit / Minecraft-style SVG Gamepad icon (for buttons & header).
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

/**
 * Detailed 24x24 Animated 8-Bit Pixel Arcade Wireless Controller Icon Badge.
 */
function AnimatedPixelControllerBadge() {
  return (
    <div className="relative w-14 h-14 sm:w-16 sm:h-16 bg-[#111111] border-2 border-[#111111] shadow-[3px_3px_0px_#5B8731] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
      {/* Top-right pulsing live green wireless indicator dot */}
      <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-[#7CF994] animate-pulse" />

      <svg
        viewBox="0 0 24 24"
        className="w-10 h-10 sm:w-11 sm:h-11"
        style={{ shapeRendering: "crispEdges" }}
        aria-hidden="true"
      >
        {/* Wireless signal waves at top */}
        <rect x="10" y="2" width="4" height="1" fill="#7CF994" />
        <rect x="8" y="3" width="2" height="1" fill="#7CF994" />
        <rect x="14" y="3" width="2" height="1" fill="#7CF994" />
        <rect x="11" y="4" width="2" height="1" fill="#7CF994" />

        {/* Shoulder Triggers L / R */}
        <rect x="4" y="6" width="4" height="1" fill="#9CA3AF" />
        <rect x="16" y="6" width="4" height="1" fill="#9CA3AF" />

        {/* Main Controller Shell (Crisp White + Light Gray shading) */}
        <rect x="3" y="7" width="18" height="2" fill="#FFFFFF" />
        <rect x="2" y="9" width="20" height="7" fill="#FFFFFF" />
        <rect x="2" y="16" width="5" height="3" fill="#E5E7EB" />
        <rect x="17" y="16" width="5" height="3" fill="#E5E7EB" />
        <rect x="2" y="19" width="4" height="2" fill="#D1D5DB" />
        <rect x="18" y="19" width="4" height="2" fill="#D1D5DB" />

        {/* Center Touchpad / Select-Start bar */}
        <rect x="9" y="8" width="6" height="3" fill="#1F2937" />
        <rect x="10" y="12" width="1" height="1" fill="#6B7280" />
        <rect x="13" y="12" width="1" height="1" fill="#6B7280" />

        {/* Left D-Pad */}
        <rect x="5" y="10" width="2" height="4" fill="#111111" />
        <rect x="4" y="11" width="4" height="2" fill="#111111" />

        {/* Dual Analog Thumbsticks */}
        <rect x="7" y="14" width="3" height="3" fill="#111111" />
        <rect x="8" y="15" width="1" height="1" fill="#4B5563" />
        <rect x="14" y="14" width="3" height="3" fill="#111111" />
        <rect x="15" y="15" width="1" height="1" fill="#4B5563" />

        {/* Right Arcade Action Buttons (Y / X / B / A) */}
        <rect x="17" y="9" width="2" height="2" fill="#F5C518" />
        <rect x="15" y="11" width="2" height="2" fill="#3B82F6" />
        <rect x="19" y="11" width="2" height="2" fill="#E11D2A" />
        <rect x="17" y="13" width="2" height="2" fill="#22C55E" />
      </svg>
    </div>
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

        {/* Slim Single-Row Strip: Pixel Controller Icon + Exact Headline + 2-Word CTA */}
        <div
          className="px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-4"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(17,17,17,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,17,0.04) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        >
          {/* Left: Animated Pixel Controller Icon Badge + Exact Headline */}
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-center sm:justify-start gap-3.5 sm:gap-4 text-center sm:text-left">
            <AnimatedPixelControllerBadge />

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
