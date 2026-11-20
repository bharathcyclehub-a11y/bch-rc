import type { NextConfig } from "next";

/**
 * VPS build (`NEXT_OUTPUT=standalone`, set by .github/workflows/deploy-vps.yml).
 * On Vercel these stay off: vercel.json already supplies the redirects and
 * security headers there, so Vercel's output is unchanged. A VPS has no
 * vercel.json, so the same rules are applied here instead — keep both in sync.
 */
const isVps = process.env.NEXT_OUTPUT === "standalone";

const STORE_REDIRECTS = [
  { source: "/products", destination: "/collections", permanent: true },
  { source: "/products/", destination: "/collections", permanent: true },
  { source: "/shop", destination: "/collections", permanent: true },
  { source: "/collection", destination: "/collections", permanent: true },
  { source: "/hub/shop", destination: "/collections", permanent: true },
  { source: "/hub/shop/mini64", destination: "/collections/mini-rc-cars", permanent: true },
  { source: "/hub/shop/s43", destination: "/collections/mini-rc-cars", permanent: true },
  { source: "/hub/shop/big16", destination: "/collections/drift-racing", permanent: true },
  { source: "/hub/shop/s20", destination: "/collections/drift-racing", permanent: true },
  { source: "/hub/shop/polo", destination: "/collections/drift-racing", permanent: true },
  { source: "/hub/shop/construction", destination: "/collections/construction-rc", permanent: true },
  { source: "/hub/shop/hobby", destination: "/collections/hobby-grade", permanent: true },
  { source: "/hub/shop/drone", destination: "/collections", permanent: true },
  { source: "/16", destination: "/collections/drift-racing", permanent: true },
  { source: "/16/:slug", destination: "/product/:slug", permanent: true },
  { source: "/cart", destination: "/?openCart=1", permanent: false },
];

const VPS_HEADERS = [
  {
    source: "/(.*)",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), interest-cohort=()" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
    ],
  },
  {
    source: "/(robots.txt|sitemap.xml)",
    headers: [{ key: "Cache-Control", value: "public, max-age=3600, s-maxage=86400" }],
  },
  {
    source: "/ugc/(.*)",
    headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
  },
];

const nextConfig: NextConfig = {
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  ...(isVps ? { output: "standalone" as const } : {}),
  experimental: {
    // Support-ticket evidence (photos / short videos) is posted through server
    // actions, whose default body limit is 1 MB. 20 MB matches nginx's
    // client_max_body_size on the VPS; the forms cap a submission at 19 MB.
    serverActions: { bodySizeLimit: "20mb" },
    // middleware.ts runs on every route and buffers request bodies up to this
    // size (default 10 MB) — it must not be smaller than the upload limit.
    proxyClientMaxBodySize: "20mb",
  },
  async redirects() {
    return STORE_REDIRECTS;
  },
  images: {
    // DEV-ONLY: bypass the image optimizer locally. The Next 16 + Turbopack dev
    // optimizer was failing to render optimized images on this machine (blank
    // tiles). Serving originals directly in dev sidesteps it entirely; PRODUCTION
    // still runs the optimizer (qualities + sizes below apply there). Flip by
    // NODE_ENV so `next build`/Vercel are unaffected.
    unoptimized: process.env.NODE_ENV !== "production",
    // Our source assets cap at 1024px (rembg pipeline outputs 1024x1024
    // canvases). Default Next.js deviceSizes [640, 750, 828, 1080, 1200,
    // 1920, 2048, 3840] would request 3840w variants for any image with
    // sizes="100vw" - the optimizer can't upscale, but it still generates
    // the soft "1024 stretched to 3840" cache key and serves a fuzzy result.
    // Capping at 1920 reflects what we actually have and stops the wasted
    // cache entries.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    // Next.js 16 requires every `quality` value used by <Image> to be declared
    // here — anything unlisted makes the optimizer error and the image fails to
    // render. We use 75 (default) and 85 (product/hero shots). Without 85, the
    // whole site's imagery broke after the Next 16 upgrade.
    qualities: [75, 85],
    // AVIF cold encodes stalled banners on the 2-vCPU VPS. WebP keeps image
    // generation inexpensive there; Vercel can retain its managed AVIF cache.
    formats: isVps ? ["image/webp"] : ["image/avif", "image/webp"],
    // Customer review photos live in a public Supabase Storage bucket
    // (see /api/reviews/upload). The optimizer rejects any remote host not
    // listed here, so the admin moderation queue's next/image thumbnails —
    // and any storefront <Image> pointed at these URLs — need this pattern.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  async headers() {
    // B07 — long-immutable cache TTLs on the heaviest, never-versioned
    // static media. Vercel's default for files in /public is `public,
    // max-age=0, must-revalidate` (i.e. cache-busted on every request),
    // which means og-image.jpg and product MP4s get re-fetched against
    // origin under load. Pinning these to immutable / 1y stops a surge
    // from hammering the origin. Hashed bundles in /_next/static already
    // ship with `immutable` so they don't need a rule here.
    //
    // Trade-off: changing one of these files now requires renaming the
    // file (or busting via a query param) since browsers + CDN cache
    // it for a year. For og-image / hero / product MP4s this is the
    // correct trade — we change them rarely and we want them sticky.
    const immutableYear = "public, max-age=31536000, immutable";
    return [
      ...(isVps ? VPS_HEADERS : []),
      {
        source: "/og-image.jpg",
        headers: [{ key: "Cache-Control", value: immutableYear }],
      },
      {
        source: "/hero/:path*",
        headers: [{ key: "Cache-Control", value: immutableYear }],
      },
      {
        source: "/products/:path*",
        headers: [{ key: "Cache-Control", value: immutableYear }],
      },
      {
        source: "/logo/:path*",
        headers: [{ key: "Cache-Control", value: immutableYear }],
      },
      {
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: immutableYear }],
      },
    ];
  },
};

export default nextConfig;
