// File: components/promo-modal.tsx
"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { getRemoteImageUrl } from "@/lib/image-url";
import type { PromoBanner } from "@/types/promo-banner";

type Shown = { src: string; title: string; link_url: string | null };

// Shown only when the database has no banners at all.
// The file stays in /public.
const FALLBACK: Shown = {
  src: "/POP-UP-BANNER.png",
  title: "Tissuemarket is now online — visit tissuemarket.com",
  link_url: "https://www.tissuemarket.com",
};

export function PromoModal() {
  const [banner, setBanner] = useState<Shown | null>(null);

  useEffect(() => {
    let cancelled = false;

    // Opens only after the image has loaded, once per cookie lifetime.
    function show(next: Shown, cookie: string, minutes: number) {
      if (cancelled || document.cookie.includes(`${cookie}=`)) return;
      const img = new window.Image();
      img.onload = () => {
        if (cancelled) return;
        setBanner(next);
        document.cookie = `${cookie}=1; max-age=${minutes * 60}; path=/; SameSite=Lax`;
      };
      img.src = next.src;
    }

    async function load() {
      try {
        const res = await fetch("/api/promo-banner", { cache: "no-store" });
        const json = await res.json();
        if (!json.success) return;

        const data: PromoBanner | null = json.data;
        if (!data) {
          // Banners exist but none is live = no pop-up.
          if (!json.has_banners) show(FALLBACK, "promoModalShown", 5);
          return;
        }

        const src = getRemoteImageUrl(data.image);
        if (!src) return;

        // New or edited banner = new cookie, so it shows right away.
        const cookie = `promo_${data.id}_${Date.parse(data.updated_at)}`;
        show(
          { src, title: data.title, link_url: data.link_url },
          cookie,
          data.interval_minutes,
        );
      } catch {
        // A promo must never break the page.
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!banner) return;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBanner(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [banner]);

  if (!banner) return null;

  // eslint-disable-next-line @next/next/no-img-element
  const image = (
    <img
      src={banner.src}
      alt={banner.title}
      className="block max-h-[90vh] w-full object-contain"
    />
  );

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 px-4"
      onClick={() => setBanner(null)}
      role="dialog"
      aria-modal="true"
      aria-label={banner.title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <button
          type="button"
          onClick={() => setBanner(null)}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-gray-700 hover:bg-white"
        >
          <X className="h-4 w-4" />
        </button>
        {banner.link_url ? (
          <a
            href={banner.link_url}
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            {image}
          </a>
        ) : (
          image
        )}
      </div>
    </div>
  );
}
