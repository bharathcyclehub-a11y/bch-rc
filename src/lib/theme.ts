/**
 * Theme config — change values here to clone this template for a new store.
 * Every store-specific string, color, and product reference flows from this file.
 *
 * Active store: PRC Cars (pocketrccars.com)
 * Locked: 2026-06-01
 */

export const THEME = {
  // Brand identity
  brandName: "PRC Cars",
  fullName: "Pocket RC Cars",
  tagline: "Drift. Race. Pocket.",
  subTagline: "Die-cast drift cars from ₹999. Pan-India COD.",
  domain: "pocketrccars.com",
  scaleFocus: "1:64",
  city: "Bangalore",

  // Logo paths (in public/logo/) — Photoroom-cleaned, real alpha, tight-cropped
  logoMain: "/logo/prc-logo-white-tight.png", // white wordmark + car, transparent — use on dark
  logoDark: "/logo/prc-logo-black-tight.png", // black wordmark + car, transparent — use on light
  logoBadge: "/logo/prc-red-accent.png",       // round black badge + red car — social profile pic
  favicon: "/logo/prc-favicon-512.png",

  // Contact (real — Syed's WhatsApp business line)
  whatsappNumber: "916362346498",
  email: "hello@pocketrccars.com",
  phoneDisplay: "+91 63623 46498",
  instagramHandle: "164prccars",
  instagramHandleAlt: "pocketrccar",
  youtubeHandle: "pocketrccars",

  // Hero
  heroH1: "Drift. Race. Pocket.",
  heroSub: "Die-cast 1:64 drift cars from ₹999. LED · drift wheels · COD pan-India.",
  heroCtaLabel: "🛒 Order yours — from ₹999, COD",
  heroImageSrc: "/hero/hero-v2-frontal-right.webp",
  heroVideoSrc: "/hero/drift-loop.mp4",
  heroPosterSrc: "/hero/hero-v2-frontal-right.webp",

  // Color palette — Palette A · Racing Red (locked 2026-06-01)
  colors: {
    primary: "#E11D2A",        // brand red
    primaryHover: "#C4151F",
    primarySoft: "#FEF2F3",
    ink: "#0A0A0A",            // matte black
    inkSoft: "#3a3a3a",
    cream: "#FAF8F5",          // off-white background
    line: "#E5E5E5",
    accent: "#FACC15",         // finish-line yellow (for badges)
    success: "#16A34A",
    whatsapp: "#25D366",
  },

  // Offers
  prepaidDiscountINR: 100,
  freeShippingMinINR: 1099,
  // Both-side courier surcharge & non-refundable upfront shipping cover by product scale.
  // Delhivery live RTO billing charges:
  // 1:64/1:43: ₹150 · 1:20/1:18: ₹200 · 1:16: ₹350 · 1:12/1:14: ₹500 · 1:10: ₹650
  codBothSideFeeByScale: {
    "1:64": 150,
    "1:43": 150,
    "1:20": 200,
    "1:18": 200,
    "1:16": 350,
    "1:14": 500,
    "1:12": 500,
    "1:10": 650,
  },
  codFeeINR: 49,
  codFeeAppliesBelowINR: 999,
  // Partial-prepaid COD ("Pay X now, balance on delivery") — replaces the
  // old manual /cod phone-verification flow.
  codConfirmationPct: 10,
  codConfirmationMinINR: 100,
  codConfirmationMaxINR: 650,
  codConfirmationRoundToINR: 50,
  // Bundle pricing is a FLAT per-tier discount, NOT a fixed total — see
  // BUNDLE_TIERS in config.ts (the single source the checkout uses). The old
  // fixed bundle2PriceINR/bundle2SaveINR/bundle3* values were removed: they
  // assumed two base-price cars and mis-quoted premium combos on the PDP.
  ledSmokeUpgradeINR: 200,
  driverFigurineUpgradeINR: 600,  // base ₹1,299 → Pro ₹1,899

  // Trust signals
  ordersShipped: 12000,
  rating: 4.7,
  reviewCount: 2341,
  instagramFollowers: 60000,

  // Featured-in (logos / handles)
  featuredIn: ["@daddydrones", "@youcliq", "@thepeppystore"],

  // Final CTA
  finalCtaH2: "Order now — dispatched in 24 hrs from Bangalore.",

  // Legal — required on storefront under Consumer Protection (E-commerce)
  // Rules 2020. Sourced from GST REG-06 cert dated 2023-03-18 (valid from
  // 2023-02-02, no expiry).
  legal: {
    gstin: "29AMVPI3949R1ZQ",
    legalName: "Syed Ibrahim",
    tradeName: "Bharath Cycle Hub",
    constitution: "Proprietorship",
    stateCode: "29", // Karnataka
    stateName: "Karnataka",
    registeredAddress:
      "Temple, No 303, 15th A Cross, HIG A Sector, Yelahanka 1st Stage, Bengaluru, Karnataka 560064",
    addressShort: "Yelahanka 1st Stage, Bengaluru, Karnataka 560064",
    // ── GST invoicing ──────────────────────────────────────────────
    // Used by the branded tax invoice (/pack/invoice/[orderId]). Prices on
    // the storefront are GST-INCLUSIVE (see policies.ts), so the invoice
    // back-calculates the taxable value + tax from the charged amount.
    //
    // ⚠️ CONFIRM WITH CA BEFORE HIGH VOLUME: HSN 9503 covers "tricycles,
    // scooters, pedal cars and similar wheeled toys; ... other toys".
    // Electric/RC toys with a motor are commonly classified at 18 %; some
    // non-electronic toys are 12 %. We default to 18 % — change `gstRatePct`
    // here (single source of truth) if your GST filing uses a different slab.
    hsnCode: "9503",
    gstRatePct: 18,
    // Invoice series prefix. Final number is `${invoicePrefix}${orderId}`.
    invoicePrefix: "INV-",
  },
} as const;

export function waLink(message?: string): string {
  const base = `https://wa.me/${THEME.whatsappNumber}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}
