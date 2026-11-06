"use client";

import React from "react";

/**
 * DiwaliLightStrip — Authentic Indian festive fairy lights ("Ladi" / "झालर" / serial lights)
 * typically hung along the roofline, balconies, and entrance during Diwali.
 *
 * Features:
 * - Scalloped evergreen wire with hanging droplet cords of varying lengths.
 * - Classic capsule/teardrop jewel-toned bulbs (warm gold, ruby red, saffron amber, emerald green, royal magenta).
 * - Multi-phase CSS chase & twinkle animation creating rhythmic "light movement".
 * - Inner filament highlights and ambient glow halos.
 * - Hardware-accelerated and strictly respects `prefers-reduced-motion`.
 */

type BulbProps = {
  cx: number;
  wireTopY: number;
  dropY: number;
  color: string;
  glow: string;
  phaseClass: string;
  glintClass?: string;
};

function LightBulbNode({
  cx,
  wireTopY,
  dropY,
  color,
  glow,
  phaseClass,
  glintClass,
}: BulbProps) {
  const capY = dropY;
  const bulbCenterY = capY + 8;

  return (
    <g>
      {/* Drop cord from the main wire to the socket cap */}
      <line
        x1={cx}
        y1={wireTopY}
        x2={cx}
        y2={capY}
        stroke="#14532d"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Socket Cap (dark green / bronze casing) */}
      <rect
        x={cx - 2.5}
        y={capY}
        width="5"
        height="3"
        rx="0.8"
        fill="#0f291e"
        stroke="#14532d"
        strokeWidth="0.5"
      />

      {/* Glowing Bulb with live chase/twinkle animation */}
      <g
        className={phaseClass}
        style={{ ["--bulb-glow" as string]: glow }}
      >
        {/* Soft background ambient halo */}
        <circle
          cx={cx}
          cy={bulbCenterY}
          r="8"
          fill={glow}
          opacity="0.22"
          className="pointer-events-none"
        />

        {/* Bulb Glass Body */}
        <path
          d={`M ${cx} ${capY + 3} 
              C ${cx - 4} ${capY + 4}, ${cx - 4.5} ${capY + 9}, ${cx} ${capY + 13} 
              C ${cx + 4.5} ${capY + 9}, ${cx + 4} ${capY + 4}, ${cx} ${capY + 3} Z`}
          fill={color}
          stroke="#ffffff"
          strokeWidth="0.4"
          strokeOpacity="0.4"
        />

        {/* Internal incandescent/LED filament highlight */}
        <ellipse
          cx={cx}
          cy={bulbCenterY}
          rx="1.3"
          ry="2"
          fill="#ffffff"
          opacity="0.95"
        />

        {/* Star sparkle glint on peak phase */}
        {glintClass && (
          <path
            d={`M ${cx + 4} ${bulbCenterY - 3} 
                L ${cx + 4} ${bulbCenterY - 1} 
                L ${cx + 6} ${bulbCenterY - 1} 
                L ${cx + 4.5} ${bulbCenterY} 
                L ${cx + 5} ${bulbCenterY + 2} 
                L ${cx + 4} ${bulbCenterY + 0.8} 
                L ${cx + 3} ${bulbCenterY + 2} 
                L ${cx + 3.5} ${bulbCenterY} 
                L ${cx + 2} ${bulbCenterY - 1} 
                L ${cx + 4} ${bulbCenterY - 1} Z`}
            fill="#ffffff"
            className={glintClass}
          />
        )}
      </g>
    </g>
  );
}

/** 240px repeating string module A */
function SegmentA() {
  return (
    <svg
      viewBox="0 0 240 34"
      className="h-[30px] sm:h-[34px] w-[240px] shrink-0 overflow-visible"
      aria-hidden="true"
    >
      {/* Scalloped dark evergreen wire */}
      <path
        d="M 0 1 Q 20 6 40 1 Q 60 6 80 1 Q 100 6 120 1 Q 140 6 160 1 Q 180 6 200 1 Q 220 6 240 1"
        fill="none"
        stroke="#166534"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Subtle secondary wire twist */}
      <path
        d="M 0 2 Q 20 7 40 2 Q 60 7 80 2 Q 100 7 120 2 Q 140 7 160 2 Q 180 7 200 2 Q 220 7 240 2"
        fill="none"
        stroke="#14532d"
        strokeWidth="0.8"
        strokeDasharray="3 3"
      />

      {/* 6 Bulbs in Segment A */}
      {/* 1. Warm Gold (drop 13px) */}
      <LightBulbNode
        cx={20}
        wireTopY={6}
        dropY={11}
        color="#fbbf24"
        glow="#f59e0b"
        phaseClass="festive-light-1"
        glintClass="festive-glint-1"
      />
      {/* 2. Ruby Red (drop 9px) */}
      <LightBulbNode
        cx={60}
        wireTopY={6}
        dropY={8}
        color="#ef4444"
        glow="#dc2626"
        phaseClass="festive-light-3"
      />
      {/* 3. Saffron Amber (drop 16px) */}
      <LightBulbNode
        cx={100}
        wireTopY={6}
        dropY={14}
        color="#f97316"
        glow="#ea580c"
        phaseClass="festive-light-2"
        glintClass="festive-glint-2"
      />
      {/* 4. Emerald Green (drop 10px) */}
      <LightBulbNode
        cx={140}
        wireTopY={6}
        dropY={9}
        color="#10b981"
        glow="#059669"
        phaseClass="festive-light-4"
      />
      {/* 5. Royal Magenta (drop 14px) */}
      <LightBulbNode
        cx={180}
        wireTopY={6}
        dropY={13}
        color="#ec4899"
        glow="#db2777"
        phaseClass="festive-light-1"
      />
      {/* 6. Golden Honey (drop 9px) */}
      <LightBulbNode
        cx={220}
        wireTopY={6}
        dropY={8}
        color="#f59e0b"
        glow="#d97706"
        phaseClass="festive-light-3"
        glintClass="festive-glint-3"
      />
    </svg>
  );
}

/** 240px repeating string module B (alternating variation for visual rhythm) */
function SegmentB() {
  return (
    <svg
      viewBox="0 0 240 34"
      className="h-[30px] sm:h-[34px] w-[240px] shrink-0 overflow-visible"
      aria-hidden="true"
    >
      {/* Scalloped dark evergreen wire */}
      <path
        d="M 0 1 Q 20 6 40 1 Q 60 6 80 1 Q 100 6 120 1 Q 140 6 160 1 Q 180 6 200 1 Q 220 6 240 1"
        fill="none"
        stroke="#166534"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M 0 2 Q 20 7 40 2 Q 60 7 80 2 Q 100 7 120 2 Q 140 7 160 2 Q 180 7 200 2 Q 220 7 240 2"
        fill="none"
        stroke="#14532d"
        strokeWidth="0.8"
        strokeDasharray="3 3"
      />

      {/* 6 Bulbs in Segment B */}
      {/* 1. Saffron Amber (drop 9px) */}
      <LightBulbNode
        cx={20}
        wireTopY={6}
        dropY={8}
        color="#f97316"
        glow="#ea580c"
        phaseClass="festive-light-4"
      />
      {/* 2. Warm Gold (drop 15px) */}
      <LightBulbNode
        cx={60}
        wireTopY={6}
        dropY={13}
        color="#fbbf24"
        glow="#f59e0b"
        phaseClass="festive-light-2"
        glintClass="festive-glint-2"
      />
      {/* 3. Ruby Red (drop 10px) */}
      <LightBulbNode
        cx={100}
        wireTopY={6}
        dropY={9}
        color="#ef4444"
        glow="#dc2626"
        phaseClass="festive-light-1"
      />
      {/* 4. Golden Honey (drop 14px) */}
      <LightBulbNode
        cx={140}
        wireTopY={6}
        dropY={12}
        color="#f59e0b"
        glow="#d97706"
        phaseClass="festive-light-3"
      />
      {/* 5. Emerald Green (drop 9px) */}
      <LightBulbNode
        cx={180}
        wireTopY={6}
        dropY={8}
        color="#10b981"
        glow="#059669"
        phaseClass="festive-light-4"
        glintClass="festive-glint-1"
      />
      {/* 6. Ruby Red (drop 13px) */}
      <LightBulbNode
        cx={220}
        wireTopY={6}
        dropY={11}
        color="#ef4444"
        glow="#dc2626"
        phaseClass="festive-light-2"
      />
    </svg>
  );
}

export default function DiwaliLightStrip({
  className = "",
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative w-full overflow-hidden select-none ${className}`}
    >
      {/* Horizontal row of alternating segments repeating to cover 100% width on any screen */}
      <div className="flex w-full justify-center -space-x-[1px] opacity-95">
        <SegmentA />
        <SegmentB />
        <SegmentA />
        <SegmentB />
        <SegmentA />
        <SegmentB />
        <SegmentA />
        <SegmentB />
      </div>
    </div>
  );
}
