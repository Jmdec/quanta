// File: components/promo-modal.tsx
"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { getRemoteImageUrl } from "@/lib/image-url";
import type { PromoBanner } from "@/types/promo-banner";

type Shown = PromoBanner & { src: string };

export function PromoModal() {
  const [banner, setBanner] = useState<Shown | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/promo-banner", { cache: "no-store" });
        const json = await res.json();
        const data: PromoBanner | null = json.success ? json.data : null;
        if (!data) return;

        // New or edited banner = new cookie, so it shows right away.
        const cookie = `promo_${data.id}_${Date.parse(data.updated_at)}`;
        if (document.cookie.includes(`${cookie}=`)) return;

        const src = getRemoteImageUrl(data.image);
        if (!src) return;

        // Open only after the image has loaded (no empty modal).
        const img = new window.Image();
        img.onload = () => {
          if (cancelled) return;
          setBanner({ ...data, src });
          document.cookie = `${cookie}=1; max-age=${data.interval_minutes * 60}; path=/; SameSite=Lax`;
        };
        img.src = src;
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
