// components/news/story-body.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { getImageUrl } from "@/lib/image-url";
import type { ApiNews } from "@/types/news";

type Shot = { src: string; caption: string };
type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "quote"; text: string }
  | { type: "photos"; layout: "full" | "gallery"; shots: Shot[] };

const PHOTO_RE = /^\[\[photo:(\d+)(?:\|(full|gallery))?(?:\|([^\]|]*))?\]\]$/;
const CAPTION_RE = /^\[\[caption:(\d+)\|([^\]|]*)\]\]$/;

const dec = (s?: string) => {
  if (!s) return "";
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

function parseStory(content: string, images: ApiNews["images"]): Block[] {
  const chunks = content
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((c) => c.trim())
    .filter(Boolean);

  const blocks: Block[] = [];
  const captions: Record<number, string> = {}; // 1-based photo number
  const used = new Set<number>();

  for (const c of chunks) {
    const cap = c.match(CAPTION_RE);
    if (cap) {
      captions[Number(cap[1])] = dec(cap[2]);
      continue;
    }

    const m = c.match(PHOTO_RE);
    if (m) {
      const n = Number(m[1]);
      const img = images[n - 1];
      if (!img || used.has(n)) continue;
      used.add(n);
      const layout = (m[2] as "full" | "gallery" | undefined) ?? "full";
      const shot: Shot = {
        src: getImageUrl(img.image) ?? "",
        caption: dec(m[3]),
      };
      const last = blocks[blocks.length - 1];
      if (last?.type === "photos" && last.layout === layout) {
        last.shots.push(shot);
      } else {
        blocks.push({ type: "photos", layout, shots: [shot] });
      }
      continue;
    }

    if (c.startsWith("## ")) blocks.push({ type: "h2", text: c.slice(3) });
    else if (c.startsWith("> "))
      blocks.push({ type: "quote", text: c.slice(2) });
    else blocks.push({ type: "p", text: c });
  }

  // Photos not placed in the story -> gallery at the end
  const rest: Shot[] = images
    .map((img, i) => ({ img, n: i + 1 }))
    .filter(({ n }) => !used.has(n))
    .map(({ img, n }) => ({
      src: getImageUrl(img.image) ?? "",
      caption: captions[n] ?? "",
    }));
  if (rest.length) {
    blocks.push({ type: "photos", layout: "gallery", shots: rest });
  }

  return blocks;
}

export function StoryBody({
  content,
  images,
}: {
  content: string;
  images: ApiNews["images"];
}) {
  const blocks = parseStory(content, images);
  const [box, setBox] = useState<{ shots: Shot[]; index: number } | null>(null);

  return (
    <>
      <div className="space-y-6">
        {blocks.map((b, i) => {
          if (b.type === "h2") {
            return (
              <h2 key={i} className="text-2xl font-semibold text-gray-900">
                {b.text}
              </h2>
            );
          }
          if (b.type === "quote") {
            return (
              <blockquote
                key={i}
                className="border-l-4 border-[#0b5a32] pl-4 text-lg italic text-gray-800"
              >
                {b.text}
              </blockquote>
            );
          }
          if (b.type === "p") {
            return (
              <p key={i} className="whitespace-pre-line leading-relaxed">
                {b.text}
              </p>
            );
          }

          // Photos: full size, one after another
          if (b.layout === "full") {
            return (
              <div key={i} className="space-y-6">
                {b.shots.map((s, j) => (
                  <figure key={j}>
                    <button
                      type="button"
                      onClick={() => setBox({ shots: b.shots, index: j })}
                      aria-label={
                        s.caption
                          ? `Enlarge photo: ${s.caption}`
                          : "Enlarge photo"
                      }
                      className="block w-full cursor-zoom-in overflow-hidden rounded-xl bg-gray-100"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={s.src}
                        alt={s.caption}
                        loading="lazy"
                        className="h-auto w-full"
                      />
                    </button>
                    {s.caption && (
                      <figcaption className="mt-2 text-sm text-gray-500">
                        {s.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            );
          }

          // Photos: gallery grid
          return (
            <div key={i} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {b.shots.map((s, j) => (
                <figure key={j}>
                  <button
                    type="button"
                    onClick={() => setBox({ shots: b.shots, index: j })}
                    aria-label={
                      s.caption
                        ? `Enlarge photo: ${s.caption}`
                        : "Enlarge photo"
                    }
                    className="block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-lg bg-gray-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={s.src}
                      alt={s.caption}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </button>
                  {s.caption && (
                    <figcaption className="mt-1.5 text-xs text-gray-500">
                      {s.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          );
        })}
      </div>

      {box && (
        <Lightbox
          shots={box.shots}
          index={box.index}
          onIndex={(index) => setBox({ shots: box.shots, index })}
          onClose={() => setBox(null)}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Lightbox: click a photo to enlarge it                               */
/* ------------------------------------------------------------------ */

function Lightbox({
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
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // stop the page from scrolling behind
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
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
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 p-4"
      onClick={onClose}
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
          onClick={(e) => {
            e.stopPropagation();
            prev();
          }}
          aria-label="Previous photo"
          className={`${nav} left-3 sm:left-6`}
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
          className="max-h-[80vh] w-auto max-w-full rounded-lg object-contain"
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
          onClick={(e) => {
            e.stopPropagation();
            next();
          }}
          aria-label="Next photo"
          className={`${nav} right-3 sm:right-6`}
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
