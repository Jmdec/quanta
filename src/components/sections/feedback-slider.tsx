"use client";

// File: components/sections/feedback-slider.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import type { Feedback } from "@/types/feedback";

const AUTOPLAY_MS = 5000;
const GAP_PX = 24; // must match gap-6 below

export function FeedbackSlider({ feedbacks }: { feedbacks: Feedback[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [pages, setPages] = useState(1);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const getStep = useCallback(() => {
    const first = trackRef.current?.firstElementChild as HTMLElement | null;
    return first ? first.offsetWidth + GAP_PX : 0;
  }, []);

  // Work out how many slide positions exist at the current screen size
  // (3 cards per view on desktop, 2 on tablet, 1 on mobile) and which is active.
  const measure = useCallback(() => {
    const el = trackRef.current;
    const step = getStep();
    if (!el || !step) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setPages(Math.max(1, Math.round(maxScroll / step) + 1));
    setActive(
      Math.min(Math.round(el.scrollLeft / step), Math.round(maxScroll / step)),
    );
  }, [getStep]);

  useEffect(() => {
    measure();
    const el = trackRef.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [measure, feedbacks.length]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const goTo = useCallback(
    (index: number) => {
      const el = trackRef.current;
      if (!el) return;
      el.scrollTo({
        left: index * getStep(),
        behavior: reducedMotion ? "auto" : "smooth",
      });
    },
    [getStep, reducedMotion],
  );

  const next = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    goTo(atEnd ? 0 : active + 1);
  }, [active, goTo]);

  const prev = useCallback(() => {
    goTo(active <= 0 ? pages - 1 : active - 1);
  }, [active, pages, goTo]);

  // Auto slide: pauses on hover/focus/touch, when the tab is hidden,
  // and for people who prefer reduced motion.
  useEffect(() => {
    if (pages <= 1 || paused || reducedMotion) return;
    const id = window.setInterval(() => {
      if (!document.hidden) next();
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [pages, paused, reducedMotion, next]);

  const showControls = pages > 1;

  return (
    <div
      className="relative mt-8 sm:mt-12"
      role="region"
      aria-roledescription="carousel"
      aria-label="Customer testimonials"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div
        ref={trackRef}
        className="-my-6 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth px-1 py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {feedbacks.map((f, i) => (
          <figure
            key={f.id}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${feedbacks.length}`}
            className="flex min-w-0 shrink-0 basis-full snap-start flex-col rounded-xl border border-gray-100 bg-white p-5 text-center shadow-lg sm:basis-[calc(50%-0.75rem)] sm:p-6 lg:basis-[calc(33.333%-1rem)] lg:p-8"
          >
            <div className="flex flex-1 flex-col">
              <Quote
                aria-hidden="true"
                className="h-6 w-6 shrink-0 fill-emerald-200 text-emerald-200"
              />
              <blockquote className="my-3 flex-1 break-words text-sm italic leading-relaxed text-gray-600">
                {f.quote}
              </blockquote>
              <Quote
                aria-hidden="true"
                className="h-6 w-6 shrink-0 rotate-180 self-end fill-emerald-200 text-emerald-200"
              />
            </div>

            <figcaption className="mt-6 flex flex-col items-center">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white"
              >
                {f.name.trim().charAt(0).toUpperCase()}
              </span>
              <p className="mt-3 text-sm font-semibold text-gray-900">
                {f.name}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {f.position}, {f.company}
              </p>
              {f.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={f.logo_url}
                  alt={`${f.company} logo`}
                  loading="lazy"
                  className="mt-4 h-14 w-auto max-w-[190px] object-contain"
                />
              ) : null}
            </figcaption>
          </figure>
        ))}
      </div>

      {showControls ? (
        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous testimonial"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-emerald-700 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2">
            {Array.from({ length: pages }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === active}
                className={`h-2.5 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                  i === active
                    ? "w-6 bg-emerald-600"
                    : "w-2.5 bg-emerald-200 hover:bg-emerald-300"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={next}
            aria-label="Next testimonial"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-emerald-700 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
