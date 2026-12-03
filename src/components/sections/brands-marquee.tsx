"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { getRemoteImageUrl } from "@/lib/image-url";
import type { BrandCategoryGroup } from "@/lib/brands";

interface BrandsMarqueeProps {
  categories: BrandCategoryGroup[];
}

/**
 * Brand logo = the "Thumbnail image" set for the brand in the admin page
 * (brand.image, served by Laravel). If a brand has no thumbnail, or it fails
 * to load, the brand name is shown as text instead of a broken image icon.
 */
function BrandLogo({
  image,
  name,
  hidden,
}: {
  image: string | null;
  name: string;
  hidden: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const src = getRemoteImageUrl(image);

  if (!src || failed) {
    return (
      <span className="text-center text-3xl font-bold text-[#0f4a2c]">
        {name}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={hidden ? "" : name}
      className="max-h-[96px] w-auto max-w-full object-contain"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

// A half of the track should always be wider than the visible area,
// so with only a few brands we repeat them until there are enough slots.
const MIN_SLOTS_PER_HALF = 6;

export function BrandsMarquee({ categories }: BrandsMarqueeProps) {
  // One flat list of every brand across all categories
  const brands = categories.flatMap((c) => c.brands);
  if (brands.length === 0) return null;

  const categoryLine = categories.map((c) => c.label).join(" · ");

  const repeat = Math.ceil(MIN_SLOTS_PER_HALF / brands.length);
  const items = Array.from({ length: repeat }).flatMap(() => brands);

  // One "half" of the track. It's rendered twice so the loop is seamless.
  const logos = (hidden = false) => (
    <div
      className="flex shrink-0 items-center"
      aria-hidden={hidden || undefined}
    >
      {items.map((brand, i) => (
        <Link
          key={`${brand.slug}-${i}`}
          href={`/brands/${brand.slug}`}
          tabIndex={hidden ? -1 : undefined}
          aria-label={brand.name}
          className="flex h-[128px] w-[var(--slot)] shrink-0 items-center justify-center px-6 transition-transform duration-200 hover:scale-105"
        >
          <BrandLogo image={brand.image} name={brand.name} hidden={hidden} />
        </Link>
      ))}
    </div>
  );

  return (
    <section className="bg-[#f7f6f2] px-6 py-20 md:py-24">
      {/* keyframes for the loop + how many brands are visible at once */}
      <style>{`
        @keyframes quanta-brands-marquee {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
        /* slot = container width (max 72rem, minus section padding) / visible brands */
        .quanta-brands-track { --slot: calc(min(100vw - 3rem, 72rem) / 2); }
        @media (min-width: 640px)  { .quanta-brands-track { --slot: calc(min(100vw - 3rem, 72rem) / 3); } }
        @media (min-width: 768px)  { .quanta-brands-track { --slot: calc(min(100vw - 3rem, 72rem) / 4); } }
        @media (min-width: 1024px) { .quanta-brands-track { --slot: calc(min(100vw - 3rem, 72rem) / 5); } }
        @media (prefers-reduced-motion: reduce) {
          .quanta-brands-track { animation: none !important; }
        }
      `}</style>

      <div className="mx-auto max-w-6xl">
        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          viewport={{ once: true, amount: 0.3 }}
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#00a651]">
            Our Brands
          </p>
          <h2 className="mt-4 text-4xl font-bold tracking-[-0.04em] text-[#1f2623] md:text-5xl">
            Brands we&rsquo;ve grown.
          </h2>

          {/* Description + CTA on the same row */}
          <div className="mt-4 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <p className="max-w-md text-sm leading-[1.9] text-[#5b6460]">
              A growing family of consumer and institutional brands—each created
              for different routines, preferences, and spaces.
            </p>

            <Link
              href="/brands"
              className="inline-flex items-center gap-1.5 self-start rounded-full bg-[#0b5a32] px-6 py-3 text-xs font-bold text-white transition-colors hover:bg-[#094a29] md:self-auto"
            >
              Explore Our Brands
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </motion.div>

        {/* ── Logo marquee, faded at both edges ── */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true, amount: 0.2 }}
          className="mt-10 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
        >
          <div
            className="quanta-brands-track flex w-max"
            style={{
              animation: `quanta-brands-marquee ${items.length * 3}s linear infinite`,
            }}
          >
            {logos()}
            {logos(true)}
          </div>
        </motion.div>

        {/* ── Category line ── */}
        <p className="mt-6 text-xs text-[#5b6460]">{categoryLine}</p>
      </div>
    </section>
  );
}
