"use client";

import React from "react";

/**
 * Triggers a silent, festive particle cracker burst ("Boom Cracking" / Phuljhadi sparkler)
 * at the given screen coordinates (x, y).
 */
export function triggerCrackerBurst(x?: number, y?: number) {
  if (typeof window === "undefined") return;

  // Respect reduced motion
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const posX = x ?? window.innerWidth / 2;
  const posY = y ?? window.innerHeight / 2;

  const container = document.createElement("div");
  container.className = "pointer-events-none fixed inset-0 z-50 overflow-hidden";
  document.body.appendChild(container);

  const colors = [
    "#fbbf24", // Warm Gold
    "#f59e0b", // Golden Amber
    "#ef4444", // Ruby Red
    "#f97316", // Saffron Orange
    "#10b981", // Emerald Green
    "#ec4899", // Royal Magenta
    "#ffffff", // Spark White
  ];

  const particleCount = 28;

  for (let i = 0; i < particleCount; i++) {
    const p = document.createElement("div");
    const angle = (Math.PI * 2 * i) / particleCount + (Math.random() - 0.5) * 0.4;
    const speed = 65 + Math.random() * 115;
    const size = Math.random() > 0.4 ? 4 : 7;
    const isStar = Math.random() > 0.6;
    const color = colors[Math.floor(Math.random() * colors.length)];

    p.style.position = "absolute";
    p.style.left = `${posX}px`;
    p.style.top = `${posY}px`;
    p.style.width = `${size}px`;
    p.style.height = `${size}px`;
    p.style.backgroundColor = color;
    p.style.borderRadius = isStar ? "2px" : "50%";
    p.style.boxShadow = `0 0 8px ${color}, 0 0 14px ${color}`;
    p.style.pointerEvents = "none";
    p.style.transform = "translate(-50%, -50%) scale(1)";
    p.style.transition = "transform 0.85s cubic-bezier(0.1, 0.8, 0.3, 1), opacity 0.85s ease-out";
    p.style.zIndex = "9999";

    container.appendChild(p);

    // Animate outwards
    const targetX = Math.cos(angle) * speed;
    const targetY = Math.sin(angle) * speed + 28; // slight gravity

    requestAnimationFrame(() => {
      p.style.transform = `translate(calc(-50% + ${targetX}px), calc(-50% + ${targetY}px)) scale(${Math.random() * 0.4 + 0.2}) rotate(${Math.random() * 360}deg)`;
      p.style.opacity = "0";
    });
  }

  // Self-cleanup after animation finishes
  setTimeout(() => {
    container.remove();
  }, 1000);
}

/**
 * Single SVG Firecracker Bloom Graphic
 */
function FirecrackerBloom({
  primaryColor = "#fbbf24",
  secondaryColor = "#ea580c",
}: {
  primaryColor?: string;
  secondaryColor?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className="h-full w-full overflow-visible"
      aria-hidden="true"
    >
      {/* Central intense flash */}
      <circle cx="50" cy="50" r="4" fill="#ffffff" filter="drop-shadow(0 0 6px #ffffff)" />
      <circle cx="50" cy="50" r="10" fill={primaryColor} opacity="0.35" />

      {/* Radiating 16 Cracker Sparks */}
      {[0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5, 180, 202.5, 225, 247.5, 270, 292.5, 315, 337.5].map(
        (deg, idx) => {
          const rad = (deg * Math.PI) / 180;
          const isLong = idx % 2 === 0;
          const r1 = 12;
          const r2 = isLong ? 44 : 32;
          const x1 = 50 + Math.cos(rad) * r1;
          const y1 = 50 + Math.sin(rad) * r1;
          const x2 = 50 + Math.cos(rad) * r2;
          const y2 = 50 + Math.sin(rad) * r2;
          const tipColor = isLong ? primaryColor : secondaryColor;

          return (
            <g key={deg}>
              {/* Spark ray */}
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={tipColor}
                strokeWidth={isLong ? 1.6 : 1.2}
                strokeLinecap="round"
                opacity="0.9"
              />
              {/* Glowing tip ember */}
              <circle
                cx={x2}
                cy={y2}
                r={isLong ? 2.5 : 1.8}
                fill="#ffffff"
                stroke={tipColor}
                strokeWidth="0.8"
              />
            </g>
          );
        },
      )}
    </svg>
  );
}

/**
 * HeroCrackerFireworks — Atmospheric ambient Diwali firecracker bursts
 * that bloom rhythmically across the dark night sky of the hero.
 */
export function HeroCrackerFireworks() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden select-none"
    >
      {/* Cracker Burst 1 — Upper Right (Golden & Saffron Dahlia Bloom) */}
      <div className="firecracker-1 absolute top-[12%] right-[10%] sm:right-[18%] h-28 w-28 sm:h-36 sm:w-36">
        <FirecrackerBloom primaryColor="#fbbf24" secondaryColor="#f97316" />
      </div>

      {/* Cracker Burst 2 — Upper Left (Ruby Red & Golden Bloom) */}
      <div className="firecracker-2 absolute top-[8%] left-[6%] sm:left-[14%] h-24 w-24 sm:h-32 sm:w-32">
        <FirecrackerBloom primaryColor="#ef4444" secondaryColor="#fbbf24" />
      </div>

      {/* Cracker Burst 3 — Center High (Emerald & Golden Amber Bloom) */}
      <div className="firecracker-3 absolute top-[22%] left-[45%] h-24 w-24 sm:h-32 sm:w-32 hidden sm:block">
        <FirecrackerBloom primaryColor="#10b981" secondaryColor="#fbbf24" />
      </div>
    </div>
  );
}
