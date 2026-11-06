import React from "react";
import { cn } from "@/lib/utils";

/**
 * Handcrafted minimalist vector Diya for premium festive celebration feel.
 * Features warm terracotta base, gold trim and an animated flickering flame.
 */
export function DiyaIcon({
  className,
  size = 20,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("inline-block shrink-0", className)}
      aria-hidden="true"
    >
      {/* Flame with gentle organic flicker */}
      <path
        d="M12 2C12 2 9.5 6.5 9.5 9C9.5 10.38 10.62 11.5 12 11.5C13.38 11.5 14.5 10.38 14.5 9C14.5 6.5 12 2 12 2Z"
        fill="url(#festive-flame-grad)"
        className="festive-flame"
      />
      {/* Inner flame core */}
      <path
        d="M12 5C12 5 10.75 7.5 10.75 9C10.75 9.69 11.31 10.25 12 10.25C12.69 10.25 13.25 9.69 13.25 9C13.25 7.5 12 5 12 5Z"
        fill="#FEF08A"
        className="festive-flame"
      />
      {/* Diya Oil Base */}
      <path
        d="M3 13C3 17.42 7.03 21 12 21C16.97 21 21 17.42 21 13C21 12.5 20.6 12 20 12H4C3.4 12 3 12.5 3 13Z"
        fill="url(#festive-diya-grad)"
      />
      {/* Golden Lip rim */}
      <path
        d="M3.5 12.5C3.5 12.5 7.5 14 12 14C16.5 14 20.5 12.5 20.5 12.5"
        stroke="#FDE047"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient
          id="festive-flame-grad"
          x1="12"
          y1="2"
          x2="12"
          y2="11.5"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FACC15" />
          <stop offset="0.6" stopColor="#F97316" />
          <stop offset="1" stopColor="#DC2626" />
        </linearGradient>
        <linearGradient
          id="festive-diya-grad"
          x1="3"
          y1="12"
          x2="21"
          y2="21"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#B45309" />
          <stop offset="0.5" stopColor="#78350F" />
          <stop offset="1" stopColor="#451A03" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * 4-Pointed Golden Star Sparkle
 */
export function SparkleStar({
  className,
  size = 14,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("inline-block shrink-0 text-amber-300", className)}
      aria-hidden="true"
    >
      <path
        d="M8 0C8 4.41828 4.41828 8 0 8C4.41828 8 8 11.5817 8 16C8 11.5817 11.5817 8 16 8C11.5817 8 8 4.41828 8 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Subtle Rangoli / Diya Decorative Section Divider
 */
export function RangoliDivider({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative flex items-center justify-center py-4 overflow-hidden",
        className,
      )}
      aria-hidden="true"
    >
      <div className="h-[1px] flex-1 max-w-xs bg-gradient-to-r from-transparent via-amber-400/40 to-amber-500/80" />
      <div className="mx-3 flex items-center gap-1.5 text-amber-400">
        <SparkleStar size={10} className="opacity-70" />
        <DiyaIcon size={18} />
        <SparkleStar size={10} className="opacity-70" />
      </div>
      <div className="h-[1px] flex-1 max-w-xs bg-gradient-to-l from-transparent via-amber-400/40 to-amber-500/80" />
    </div>
  );
}

