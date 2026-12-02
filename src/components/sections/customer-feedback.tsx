// File: components/sections/customer-feedback.tsx
import { Quote } from "lucide-react";
import { getApiUrl } from "@/lib/api-url";
import type { Feedback } from "@/types/feedback";

// Async server component: fetches active testimonials straight from Laravel.
// If the request fails or there's nothing to show, the section is skipped
// instead of breaking the home page.
async function getFeedbacks(): Promise<Feedback[]> {
  try {
    const res = await fetch(`${getApiUrl()}/api/v1/feedbacks`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const json: { success?: boolean; data?: Feedback[] } = await res.json();
    return json.success && Array.isArray(json.data) ? json.data : [];
  } catch (error) {
    console.error("CustomerFeedback: failed to load feedback", error);
    return [];
  }
}

export async function CustomerFeedback() {
  const feedbacks = await getFeedbacks();
  if (feedbacks.length === 0) return null;

  return (
    <section className="overflow-hidden bg-white py-12 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-semibold text-emerald-700 sm:text-3xl lg:text-4xl">
            Smart Choices, Real Value
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-gray-600 sm:mt-4 sm:text-base">
            We focus on what matters most: quality, affordability, and service.
            By sourcing responsibly and optimizing costs, we ensure our products
            deliver the best value without cutting corners.
          </p>
        </div>

        {/* 1 column on mobile, 2 on tablet, 3 on desktop */}
        <div className="mt-8 grid grid-cols-1 gap-5 sm:mt-12 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {feedbacks.map((f) => (
            <figure
              key={f.id}
              className="flex min-w-0 flex-col rounded-xl border border-gray-100 bg-white p-5 text-center shadow-lg sm:p-6 lg:p-8"
            >
              {/* Quote marks sit in the normal flow (no absolute positioning),
                  so they can never overlap the text or overflow on mobile. */}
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
                  className="h-6 w-6 shrink-0 self-end rotate-180 fill-emerald-200 text-emerald-200"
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
                {/* Logo only renders when one was uploaded in the admin */}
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
      </div>
    </section>
  );
}
