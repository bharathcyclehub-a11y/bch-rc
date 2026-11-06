"use client";

import React from "react";

/**
 * MarigoldToran — Authentic Indian festive garland (Genda Phool & Mango Leaves)
 * traditionally hung on doorways during Diwali alongside diyas and lights.
 */

function SingleMarigold({ cx, cy, isOrange }: { cx: number; cy: number; isOrange: boolean }) {
  const mainColor = isOrange ? "#f97316" : "#eab308";
  const innerColor = isOrange ? "#ea580c" : "#ca8a04";
  const centerColor = isOrange ? "#c2410c" : "#a16207";

  return (
    <g className="cursor-pointer transition-transform hover:scale-110">
      {/* Outer petal ring */}
      <circle cx={cx} cy={cy} r="7" fill={mainColor} opacity="0.9" />
      <circle cx={cx - 3} cy={cy - 2} r="3" fill={innerColor} />
      <circle cx={cx + 3} cy={cy - 2} r="3" fill={innerColor} />
      <circle cx={cx} cy={cy - 4} r="3" fill={mainColor} />
      <circle cx={cx - 3} cy={cy + 2} r="3" fill={innerColor} />
      <circle cx={cx + 3} cy={cy + 2} r="3" fill={innerColor} />
      <circle cx={cx} cy={cy + 4} r="3" fill={mainColor} />
      {/* Core blossom */}
      <circle cx={cx} cy={cy} r="3.2" fill={centerColor} />
      <circle cx={cx} cy={cy} r="1.5" fill="#fef08a" />
    </g>
  );
}

function MangoLeaf({ x, y, angle = 0 }: { x: number; y: number; angle?: number }) {
  return (
    <path
      d={`M ${x} ${y} Q ${x + 6} ${y + 9} ${x} ${y + 16} Q ${x - 6} ${y + 9} ${x} ${y} Z`}
      fill="#15803d"
      stroke="#166534"
      strokeWidth="0.5"
      transform={`rotate(${angle} ${x} ${y})`}
    />
  );
}

/** 320px repeating Toran section */
function ToranSegment() {
  return (
    <svg
      viewBox="0 0 320 28"
      className="h-[22px] sm:h-[26px] w-[320px] shrink-0 overflow-visible"
      aria-hidden="true"
    >
      {/* Golden hanging thread */}
      <path
        d="M 0 3 Q 40 8 80 3 Q 120 8 160 3 Q 200 8 240 3 Q 280 8 320 3"
        fill="none"
        stroke="#ca8a04"
        strokeWidth="1.2"
      />

      {/* Mango Leaves hanging between flowers */}
      <MangoLeaf x={20} y={5} angle={-6} />
      <MangoLeaf x={60} y={5} angle={6} />
      <MangoLeaf x={100} y={5} angle={-5} />
      <MangoLeaf x={140} y={5} angle={7} />
      <MangoLeaf x={180} y={5} angle={-6} />
      <MangoLeaf x={220} y={5} angle={5} />
      <MangoLeaf x={260} y={5} angle={-7} />
      <MangoLeaf x={300} y={5} angle={6} />

      {/* Marigold Blossoms (alternating rich orange and golden yellow) */}
      <SingleMarigold cx={0} cy={3} isOrange={true} />
      <SingleMarigold cx={40} cy={7} isOrange={false} />
      <SingleMarigold cx={80} cy={3} isOrange={true} />
      <SingleMarigold cx={120} cy={7} isOrange={false} />
      <SingleMarigold cx={160} cy={3} isOrange={true} />
      <SingleMarigold cx={200} cy={7} isOrange={false} />
      <SingleMarigold cx={240} cy={3} isOrange={true} />
      <SingleMarigold cx={280} cy={7} isOrange={false} />
      <SingleMarigold cx={320} cy={3} isOrange={true} />
    </svg>
  );
}

export default function MarigoldToran({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative w-full overflow-hidden select-none flex justify-center -space-x-[1px] opacity-90 ${className}`}
    >
      <ToranSegment />
      <ToranSegment />
      <ToranSegment />
      <ToranSegment />
      <ToranSegment />
      <ToranSegment />
    </div>
  );
}
