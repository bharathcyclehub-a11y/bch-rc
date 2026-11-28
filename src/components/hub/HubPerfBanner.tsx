import Image from "next/image";
import Link from "next/link";

/**
 * Hub — Retro Year E30 1:16 4WD Drift showcase banner. A full-bleed,
 * pre-designed banner (headline, feature icons and spec bar baked into the
 * art), linking directly to the Whoosh Retro Year E30 PDP.
 *
 * Asset: /public/landing/retro-e30-perf-banner.webp (1672 × 941, 16:9).
 */
export default function HubPerfBanner() {
  return (
    <section aria-label="Whoosh Retro Year E30 4WD Drift Showcase" className="bg-black">
      <Link
        href="/product/retro-year-e30-drift"
        aria-label="Shop Whoosh Retro Year E30 1:16 4WD Drift RC"
        className="group block overflow-hidden"
      >
        <Image
          src="/landing/retro-e30-perf-banner.webp"
          alt="Whoosh Retro Year 1:16 Classic E30 4WD Drift RC — Built to drift, made to thrill. Real 4WD drift, angel-eye LEDs, neon underglow, dual tire sets, 2.4 GHz remote control, 20 km/h high-speed drift, rechargeable Li-ion, extra drift tires and cones."
          width={1672}
          height={941}
          sizes="100vw"
          className="h-auto w-full transition-transform duration-500 group-hover:scale-[1.02]"
        />
      </Link>
    </section>
  );
}
