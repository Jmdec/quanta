// components/news/ArticleBody.tsx
"use client";

import { useState } from "react";
import type { Block, Shot } from "@/lib/news-story";
import { PhotoLightbox } from "./PhotoLightbox";

// Bolds a leading "November 7, 2026 —" dateline in the lead paragraph.
function Lead({ text }: { text: string }) {
  const m = text.match(/^([A-Z][a-z]+ \d{1,2}, \d{4})\s*([—–-])\s*/);
  return (
    <p className="whitespace-pre-line text-lg leading-[1.8] text-[#1B3F34] sm:text-xl">
      {m ? (
        <>
          <strong className="font-bold">
            {m[1]} {m[2]}
          </strong>{" "}
          {text.slice(m[0].length)}
        </>
      ) : (
        text
      )}
    </p>
  );
}

export function ArticleBody({ blocks }: { blocks: Block[] }) {
  const [box, setBox] = useState<{ shots: Shot[]; index: number } | null>(null);
  const leadIndex = blocks.findIndex((b) => b.type === "p");

  return (
    <>
      <div>
        {blocks.map((b, i) => {
          if (b.type === "h2") {
            return (
              <h2
                key={i}
                className="mb-3 mt-12 text-2xl font-bold tracking-tight text-[#1B3F34] sm:text-3xl"
              >
                {b.text}
              </h2>
            );
          }

          if (b.type === "quote") {
            return (
              <blockquote
                key={i}
                className="my-8 border-l-2 border-[#0B6E3E] bg-[#EEF4EA] px-6 py-5 text-lg italic leading-relaxed text-[#0B6E3E]"
              >
                {b.text}
              </blockquote>
            );
          }

          if (b.type === "p") {
            if (i === leadIndex) {
              return (
                <div key={i} className="mb-6">
                  <Lead text={b.text} />
                </div>
              );
            }
            return (
              <p
                key={i}
                className="mb-5 whitespace-pre-line text-[15px] leading-[2] text-[#1B3F34]/75"
              >
                {b.text}
              </p>
            );
          }

          // Photos: full size, one after another
          if (b.layout === "full") {
            return (
              <div key={i} className="my-8 space-y-8">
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
                      className="block w-full cursor-zoom-in overflow-hidden rounded-2xl bg-[#E9F0E6] shadow-sm"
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
                      <figcaption className="mt-2 text-sm leading-relaxed text-[#1B3F34]/60">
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
            <div key={i} className="my-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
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
                    className="block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-xl bg-[#E9F0E6] shadow-sm"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={s.src}
                      alt={s.caption}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.04]"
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
          );
        })}
      </div>

      {box && (
        <PhotoLightbox
          shots={box.shots}
          index={box.index}
          onIndex={(index) => setBox({ shots: box.shots, index })}
          onClose={() => setBox(null)}
        />
      )}
    </>
  );
}
