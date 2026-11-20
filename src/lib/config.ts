/**
 * Legacy config — re-exports from theme.ts so existing imports keep working
 * while the single source of truth lives in theme.ts.
 *
 * To clone this template for a new store: edit theme.ts only.
 */
import { THEME, waLink as themeWaLink } from "./theme";

export const BRAND = {
  name: THEME.brandName,
  fullName: THEME.fullName,
  city: THEME.city,
  whatsappNumber: THEME.whatsappNumber,
  email: THEME.email,
  phoneDisplay: THEME.phoneDisplay,
  address: `${THEME.city} HQ`,
  instagram: `@${THEME.instagramHandle}`,
  youtube: `@${THEME.youtubeHandle}`,
} as const;

export const OFFERS = {
  prepaidDiscountINR: THEME.prepaidDiscountINR,
  freeShippingMinINR: THEME.freeShippingMinINR,
  codFeeINR: THEME.codFeeINR,
  codFeeAppliesBelowINR: THEME.codFeeAppliesBelowINR,
  codConfirmationPct: THEME.codConfirmationPct,
  codConfirmationMinINR: THEME.codConfirmationMinINR,
  codConfirmationMaxINR: THEME.codConfirmationMaxINR,
  codConfirmationRoundToINR: THEME.codConfirmationRoundToINR,
  ledSmokeUpgradeINR: THEME.ledSmokeUpgradeINR,
} as const;

/**
 * Authoritative Diwali Sale campaign configuration (Asia/Kolkata IST).
 * Used across the homepage hero countdown and sitewide announcement bar.
 */
export type DiwaliSaleState = "pre" | "live" | "ended";

export const DIWALI_SALE = {
  startIso: "2026-11-06T19:00:00+05:30",
  endIso: "2026-11-19T23:59:59+05:30",
  startMs: new Date("2026-11-06T19:00:00+05:30").getTime(),
  endMs: new Date("2026-11-19T23:59:59+05:30").getTime(),
  timeZone: "Asia/Kolkata",
  discountRangeLabel: "70% – 79% OFF",
  maxDiscountPct: 79,
} as const;

export function getDiwaliSaleState(nowMs: number): DiwaliSaleState {
  if (nowMs < DIWALI_SALE.startMs) return "pre";
  if (nowMs < DIWALI_SALE.endMs) return "live";
  return "ended";
}

const IST_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  timeZone: DIWALI_SALE.timeZone,
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/**
 * Formats an epoch timestamp in Asia/Kolkata IST, e.g. "6 Nov, 9:00 am IST".
 */
export function formatIstTimestamp(ms: number): string {
  const parts = IST_FORMATTER.formatToParts(new Date(ms));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = get("day");
  const month = get("month");
  const hour = get("hour");
  const minute = get("minute");
  const dayPeriod = get("dayPeriod").toUpperCase();
  return `${day} ${month} · ${hour}:${minute} ${dayPeriod} IST`;
}

/**
 * Partial-prepaid COD confirmation fee — what the customer pays upfront via
 * Razorpay when they pick "Pay X now and rest Cash on Delivery". The rest
 * (total - confirmation fee) is collected by the courier at the door.
 *
 * Single source of truth used by:
 *   - checkout UI                    (src/app/checkout/page.tsx)
 *   - server order creator           (src/app/api/orders/create/route.ts)
 *   - Razorpay webhook + shipment    (src/app/api/webhooks/razorpay/route.ts)
 *   - admin manual order builder     (src/app/admin/(authed)/orders/new)
 *
 * Formula: ceil( subtotal * pct / round-to ) * round-to, clamped [min, max].
 * Result rounds UP to the nearest ₹50 so customers see clean numbers
 * (₹100 / ₹150 / ₹200 / ₹250 / ₹300) instead of ₹139.90.
 */
/**
 * Upfront cap for the 1:16 "Big" store. Those cars are pricier (₹2,999–₹3,599),
 * so the 10% rule would lock at the ₹300 max — too heavy. Capping the 1:16
 * confirmation fee at ₹200 keeps the upfront light WITHOUT touching the 1:64
 * store (which keeps the ₹300 cap). Passed as `maxInr` for 1:16 orders only.
 */
export const COD_CONFIRMATION_16_MAX_INR = 200;

/**
 * Both-side courier surcharge & non-refundable upfront shipping cover by product scale.
 * Verified against live Delhivery Billing API invoice charges:
 * - 1:64 & 1:43 (500g): Delhivery RTO bill ₹110.62 -> ₹150 both-side cover
 * - 1:20 & 1:18 (1000g): Delhivery RTO bill ₹216.34 -> ₹200 both-side cover
 * - 1:16 (2000g): Delhivery RTO bill ₹350.93 -> ₹350 both-side cover
 * - 1:14 & 1:12 (4000g): Delhivery RTO bill ₹523.22 -> ₹500 both-side cover
 * - 1:10 (7000g): Delhivery RTO bill ₹636.36 -> ₹650 both-side cover
 */
export const SCALE_BOTH_SIDE_COURIER_FEE: Record<string, number> = {
  "HD": 0,
  "4K": 0,
  "1:64": 150,
  "1:43": 150,
  "1:20": 200,
  "1:18": 200,
  "1:16": 350,
  "1:14": 500,
  "1:12": 500,
  "1:10": 650,
};

export function computeBothSideCourierFee(scales: (string | undefined | null)[]): number {
  if (!scales || scales.length === 0) return 150;
  const nonZeroScales = scales.filter((s) => s !== "4K" && s !== "HD");
  if (nonZeroScales.length === 0) return 0;
  let maxFee = 0;
  for (const s of nonZeroScales) {
    const scaleKey = s || "1:64";
    const fee = SCALE_BOTH_SIDE_COURIER_FEE[scaleKey] ?? 200;
    if (fee > maxFee) maxFee = fee;
  }
  // If cart contains multiple cars, ensure at least ₹200 cover for combined box volume
  if (nonZeroScales.length >= 2 && maxFee < 200) maxFee = 200;
  return maxFee || 200;
}

export function computeCodConfirmationFee(
  subtotalInr: number,
  maxInr: number = OFFERS.codConfirmationMaxINR,
): number {
  const pct = (subtotalInr * OFFERS.codConfirmationPct) / 100;
  const round = OFFERS.codConfirmationRoundToINR;
  const rounded = Math.ceil(pct / round) * round;
  return Math.min(maxInr, Math.max(OFFERS.codConfirmationMinINR, rounded));
}

/**
 * Bundle-bonus tiers — auto-apply at checkout based on TOTAL cart quantity
 * (mix any cars). Now a **percentage off the cart subtotal** ("buy more, save
 * more"), not a flat rupee bonus. Single source of truth used by:
 *   - client checkout summary  (src/app/checkout/page.tsx)
 *   - server order creator     (src/app/api/orders/create/route.ts)
 *   - order receipt page       (src/app/orders/[id]/page.tsx + admin)
 *   - email templates          (src/lib/notifications/templates.ts)
 *   - cart drawer nudge        (src/components/CartDrawer.tsx)
 *   - bundle marketing         (BundlePicker.tsx + hub/HubBundle.tsx)
 *
 * Ladder: 2→5% · 3→10% · 4→15% · 5→15% (no new tier, keeps 4's rate) · 6+→20%.
 * Tiers are evaluated ascending so the lookup picks the LARGEST tier whose
 * `minQty` is <= cart count (so 5 cars floor down to the 4-car 15%).
 */
export const BUNDLE_TIERS = [
  { minQty: 2, pct: 5, label: "2-car bundle" },
  { minQty: 3, pct: 10, label: "3-car bundle" },
  { minQty: 4, pct: 15, label: "4-car bundle" },
  { minQty: 6, pct: 20, label: "6-car bundle" },
] as const;

/** Discount percentage unlocked by a given cart quantity (0 below 2 cars). */
export function bundleDiscountPct(itemCount: number): number {
  let pct = 0;
  for (const tier of BUNDLE_TIERS) {
    if (itemCount >= tier.minQty) pct = tier.pct;
  }
  return pct;
}

/**
 * Rupee value of the bundle discount = `pct% × subtotal`, rounded to the
 * nearest rupee. Needs the subtotal now (percentage model). Deterministic so
 * the order creator, checkout summary and receipt recompute the SAME number.
 */
export function bundleDiscountInr(itemCount: number, subtotalInr: number): number {
  const pct = bundleDiscountPct(itemCount);
  if (pct <= 0 || subtotalInr <= 0) return 0;
  return Math.round((subtotalInr * pct) / 100);
}

export function bundleTierLabel(itemCount: number): string | null {
  let label: string | null = null;
  for (const tier of BUNDLE_TIERS) {
    if (itemCount >= tier.minQty) label = tier.label;
  }
  return label;
}

/**
 * "Whichever number reads bigger" — compares the raw percentage figure (e.g.
 * `20`) against the rupees-saved figure (e.g. `540`) and reports which to lead
 * with. For any real multi-car cart the rupee amount wins; the percentage only
 * wins on tiny/empty subtotals. Returns null below the 2-car threshold.
 */
export function bundleSaving(
  itemCount: number,
  subtotalInr: number,
): { pct: number; inr: number; showPct: boolean } | null {
  const pct = bundleDiscountPct(itemCount);
  if (pct <= 0) return null;
  const inr = bundleDiscountInr(itemCount, subtotalInr);
  return { pct, inr, showPct: pct >= inr };
}

/**
 * No-Cost EMI display config. EMI is a LIVE rail on this store via Razorpay:
 * Card EMI (Amex + Axis/ICICI/IDFC/Kotak…) and Cardless EMI (Early Salary now,
 * Instacred from ~18 Jul 2026). Banks floor EMI at ~₹3,000 of the *charged*
 * amount, so the badge only renders at/above `minInr` — single cheap 1:64 cars
 * don't qualify; the 1:16, HobbyGrade, and any 2+ bundle that clears the floor
 * do. The true small-ticket "₹200/mo" on cheap cars needs Snapmint (separate
 * onboarding); this figure is the honest "from ₹X/mo" for the Razorpay rail.
 *
 * Single source of truth used by:
 *   - product cards        (HubProductCard.tsx via <EmiBadge/>)
 *   - PDP price block       (PDPClient.tsx via <EmiBadge/>)
 *   - cart / checkout nudge (subtotal-based, when a bundle clears the floor)
 */
export const EMI = {
  /** Hide the badge below this charged amount (bank EMI floor ≈ ₹3,000). */
  minInr: 2500,
  /** Tenure we quote the monthly figure against (No-Cost EMI = price ÷ months). */
  tenureMonths: 6,
} as const;

/**
 * Lowest monthly figure to advertise for a given charged amount: `price ÷
 * tenure`, rounded to the nearest rupee (No-Cost EMI carries no interest, so
 * the monthly is just principal split evenly). Returns 0 below the floor so the
 * badge renders nothing rather than an ineligible offer.
 */
export function emiMonthlyInr(priceInr: number): number {
  if (priceInr < EMI.minInr) return 0;
  return Math.round(priceInr / EMI.tenureMonths);
}

/**
 * The first-order coupon we surface and auto-apply at checkout. Kept here (not
 * hard-coded in the UI) so it's the single place to change/disable the headline
 * offer. The server still validates + redeems it transactionally — auto-apply
 * is a convenience, never a source of truth.
 */
export const AUTO_COUPON = {
  code: "CODEPRC100",
  label: "₹100 OFF your first order",
} as const;

/**
 * "Name your price" bargain game — the exit-intent haggle that rescues an
 * abandoning cart by letting the buyer negotiate against a HIDDEN reserve.
 *
 * The mechanic (per product):
 *   - `maxOffPct` (23%) is the HARD wall — the most discount we will EVER give.
 *     The buyer never sees it. A guess AT or ABOVE the floor wins at THEIR
 *     guessed price, so we usually give LESS than 23% (they anchor conservative).
 *   - The floor jitters per session inside [minOffPct, maxOffPct] so there's no
 *     shareable "guess ₹X to win" number — and it NEVER exceeds `maxOffPct`.
 *   - `attempts` guesses. On a win we mint a single-use coupon that expires in
 *     `lockMinutes` (the 5-minute countdown). One game per device per product,
 *     replayable only after `cooldownHours`.
 *
 * `heroFloorPct` protects specific best-sellers with a SMALLER wall (they sell
 * fine at full price — don't over-discount them). Keyed by catalog SKU id; any
 * SKU not listed uses `maxOffPct`. Start empty (flat 23% everywhere); add a SKU
 * here to cap its discount lower without touching code.
 *
 * The whole feature is inert unless NEXT_PUBLIC_BARGAIN_ENABLED is "1"/"true",
 * so it ships dark and is A/B-flippable from Vercel env with no redeploy of code.
 */
export const BARGAIN = {
  /** Dead-stock / default wall — the hard maximum, never exceeded. */
  maxOffPct: 23,
  /** Bottom of the jitter band (only applies where band > 0, i.e. dead stock). */
  minOffPct: 20,
  attempts: 3,
  /** The urgency countdown the buyer SEES. */
  lockMinutes: 5,
  /** The REAL coupon lifetime — longer than the UI countdown so a genuine buyer
   *  who dawdles at the payment gateway isn't burned by a redemption-time expiry.
   *  Urgency is theatre (5 min); redemption safety is real (this). */
  couponGraceMinutes: 15,
  cooldownHours: 20,
  /** Round the hidden floor UP to a clean number so it reads like a price. */
  roundFloorToInr: 10,
  /** A win that saves less than this mints no coupon — we just tell them they've
   *  already got our best price (no pointless ₹9 "discounts" or coupon clutter). */
  minWinSavingInr: 50,
  /** Share of eligible shoppers who see the game when the flag is on (A/B). The
   *  rest are the control group — we compare profit/order, not just conversion. */
  abTestPct: 50,
  /**
   * DATA-DRIVEN discount ceiling per SKU (id → max % off). Any SKU not listed
   * falls through to `maxOffPct` (23% = dead stock, discount hard to move it).
   * Tiers set from REAL paid-order velocity (90-day units), NOT the marketing
   * badges — the badges disagreed with sales (Thar is badged BESTSELLER but has
   * sold 2; Monster/BMW are the real movers). Re-tier as sales shift.
   *   best   → 14%  (proven sellers — don't over-discount them)
   *   medium → 18%  (trickling)
   *   dead   → 23%  (unlisted; needs the deepest cut to move)
   */
  skuMaxOffPct: {
    "pocket-monster": 14, // 14 units/90d — top seller
    "pocket-bmw": 14, //     13 units/90d
    "pocket-porsche": 14, //  9 units/90d
    "pocket-f1-classic": 18, // 4 units/90d
    "pocket-thar": 18, //     2 units/90d
  } as Record<string, number>,
} as const;

/** Server + client both read the same flag so the game can never half-exist. */
export function isBargainEnabled(): boolean {
  const v = (process.env.NEXT_PUBLIC_BARGAIN_ENABLED ?? "").trim().toLowerCase();
  return v === "1" || v === "true" || v === "on";
}

export const TRUST = {
  ordersShipped: THEME.ordersShipped,
  rating: THEME.rating,
  reviewCount: THEME.reviewCount,
  instagramFollowers: THEME.instagramFollowers,
} as const;

export const waLink = themeWaLink;
