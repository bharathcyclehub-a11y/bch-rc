"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getProductById, getVisibleProducts, type Sku } from "@/lib/products";
import {
  getPrimaryCategoryForSku,
  getSameSectionSkus,
  isSameProductSection,
} from "@/lib/categories";
import { resolveProductAvailability } from "@/lib/availability";
import { useLiveStock } from "@/lib/use-live-stock";
import { formatINR } from "@/lib/utils";
import { RECENTLY_VIEWED_KEY } from "@/lib/recently-viewed";

/** Random N items (Fisher–Yates) — runs client-side only (in useEffect), so no
 *  SSR/hydration concern. */
function sample(arr: Sku[], n: number): Sku[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

export default function RecentlyViewed({ excludeId }: { excludeId?: string }) {
  const [items, setItems] = useState<Sku[]>([]);
  const { stockMap, overridesMap } = useLiveStock();

  const currentSku = useMemo(
    () => (excludeId ? getProductById(excludeId) : undefined),
    [excludeId],
  );

  const sectionMeta = useMemo(() => {
    if (!currentSku) {
      return {
        eyebrow: "Recommended for you",
        heading: "Pick up where you left off",
        href: "/#hub-shop",
      };
    }
    if (currentSku.category === "gaming") {
      return {
        eyebrow: "More in Retro Gaming",
        heading: "More Retro Gaming Consoles",
        href: "/retro-gaming",
      };
    }
    const cat = getPrimaryCategoryForSku(currentSku);
    return {
      eyebrow: `More in ${cat.name}`,
      heading: `More ${currentSku.scale} & ${cat.name} Models`,
      href: cat.url,
    };
  }, [currentSku]);

  useEffect(() => {
    const isVisibleAndAvailable = (p: Sku): boolean => {
      if (p.hidden || p.internal || p.id === "samtop-camera") return false;
      const ov = overridesMap?.[p.id];
      if (ov?.hidden) return false;
      if (stockMap !== null) {
        return resolveProductAvailability(p, stockMap, ov).purchasable;
      }
      return true;
    };

    // Strict section pool: when on a product page (`currentSku`), NEVER mix products
    // from any other section. Also prefer exact scale matches first (e.g. 1:16 on 1:16).
    const basePool = currentSku
      ? getSameSectionSkus(currentSku).filter(isVisibleAndAvailable)
      : getVisibleProducts().filter(
          (p) => p.id !== excludeId && isVisibleAndAvailable(p),
        );

    try {
      const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
      const ids: string[] = raw ? JSON.parse(raw) : [];
      const recentInSameSection = ids
        .filter((id) => id !== excludeId)
        .map((id) => getProductById(id))
        .filter(
          (s): s is Sku =>
            Boolean(s) &&
            isVisibleAndAvailable(s!) &&
            (!currentSku || isSameProductSection(currentSku, s!)),
        );

      const lead = recentInSameSection.slice(0, 1);
      const remaining = basePool.filter((p) => !lead.some((s) => s.id === p.id));

      if (currentSku) {
        const sameScalePool = remaining.filter((p) => p.scale === currentSku.scale);
        const otherScalePool = remaining.filter((p) => p.scale !== currentSku.scale);
        const needed = Math.max(0, 4 - lead.length);
        const pickedSameScale = sample(sameScalePool, needed);
        const pickedRest =
          pickedSameScale.length < needed
            ? sample(otherScalePool, needed - pickedSameScale.length)
            : [];
        setItems([...lead, ...pickedSameScale, ...pickedRest].slice(0, 4));
      } else {
        const rest = sample(remaining, 4 - lead.length);
        setItems([...lead, ...rest].slice(0, 4));
      }
    } catch {
      setItems(sample(basePool, 4));
    }
  }, [excludeId, currentSku, stockMap, overridesMap]);

  if (items.length === 0) return null;

  return (
    <section className="border-t border-brand-line bg-white py-6 sm:py-10">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="text-xs font-mono font-bold uppercase tracking-widest text-brand-red">
              {sectionMeta.eyebrow}
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-brand-ink mt-1">
              {sectionMeta.heading}
            </h2>
          </div>
          <Link
            href={sectionMeta.href}
            className="hidden sm:inline text-sm font-semibold text-brand-red hover:underline underline-offset-4"
          >
            See all →
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {items.map((sku) => (
            <Link
              key={sku.id}
              href={sku.category === "gaming" ? "/retro-gaming" : `/product/${sku.slug}`}
              className="group block bg-white border border-brand-line rounded-xl overflow-hidden hover:border-brand-red hover:shadow-md transition-all"
            >
              <div className="aspect-square relative bg-brand-cream">
                <Image
                  src={sku.heroImage}
                  alt={sku.name}
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-contain"
                />
              </div>
              <div className="p-3">
                <p className="text-sm font-semibold text-brand-ink truncate group-hover:text-brand-red">
                  {sku.name}
                </p>
                <p className="text-sm font-bold text-brand-ink mt-1">
                  {formatINR(sku.retailINR)}
                  <span className="ml-2 text-xs text-brand-ink-soft line-through font-normal">
                    {formatINR(sku.mrpINR)}
                  </span>
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
