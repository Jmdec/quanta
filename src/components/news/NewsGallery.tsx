// components/news/NewsGallery.tsx
"use client";

import { useState } from "react";
import type { Shot } from "@/lib/news-story";
import { PhotoLightbox } from "./PhotoLightbox";

export function NewsGallery({ shots }: { shots: Shot[] }) {
  const [index, setIndex] = useState<number | null>(null);

  return (
    <>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {shots.map((s, i) => (
          <figure key={`${s.src}-${i}`}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-label={
                s.caption
                  ? `Enlarge photo: ${s.caption}`
                  : `Open photo ${i + 1}`
              }
              className="block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-xl bg-[#E1EDD9] shadow-sm transition-transform hover:scale-[1.02]"
            >
              {/* Thumbnail: cropped to fill. Full photo shows in the viewer. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={s.src}
                alt={s.caption}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </button>
            {s.caption && (
              <figcaption className="mt-1.5 text-xs leading-snug text-[#1B3F34]/60">
                {s.caption}
              </figcaption>
            )}
          </figure>
        ))}
      </div>

      {index !== null && (
        <PhotoLightbox
          shots={shots}
          index={index}
          onIndex={setIndex}
          onClose={() => setIndex(null)}
        />
      )}
    </>
  );
}
