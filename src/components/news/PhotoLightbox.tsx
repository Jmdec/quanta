// components/news/PhotoLightbox.tsx
"use client";

import { useCallback, useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Shot } from "@/lib/news-story";

export function PhotoLightbox({
  shots,
  index,
  onIndex,
  onClose,
}: {
  shots: Shot[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const shot = shots[index];
  const many = shots.length > 1;

  const prev = useCallback(
    () => onIndex((index - 1 + shots.length) % shots.length),
    [index, shots.length, onIndex],
  );
  const next = useCallback(
    () => onIndex((index + 1) % shots.length),
    [index, shots.length, onIndex],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && many) prev();
      else if (e.key === "ArrowRight" && many) next();
    }
    window.addEventListener("keydown", onKey);
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = original;
    };
  }, [many, prev, next, onClose]);

  if (!shot) return null;

  const nav =
    "absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/25";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      onClick={onClose}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 p-4 sm:p-8"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/25"
      >
        <X className="h-5 w-5" />
      </button>

      {many && (
        <button
          type="button"
          aria-label="Previous photo"
          onClick={(e) => {
            e.stopPropagation();
            prev();
          }}
          className={`${nav} left-2 sm:left-6`}
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}

      <figure
        className="flex max-h-full max-w-5xl flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={shot.src}
          alt={shot.caption}
          className="max-h-[80vh] w-auto max-w-full rounded-lg object-contain shadow-2xl"
        />
        {(shot.caption || many) && (
          <figcaption className="mt-3 max-w-2xl text-center text-sm text-white/80">
            {shot.caption}
            {many && (
              <span className="mt-1 block text-xs text-white/50">
                {index + 1} / {shots.length}
              </span>
            )}
          </figcaption>
        )}
      </figure>

      {many && (
        <button
          type="button"
          aria-label="Next photo"
          onClick={(e) => {
            e.stopPropagation();
            next();
          }}
          className={`${nav} right-2 sm:right-6`}
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
