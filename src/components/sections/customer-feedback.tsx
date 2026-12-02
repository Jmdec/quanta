// File: components/sections/customer-feedback.tsx
import { getApiUrl } from "@/lib/api-url";
import type { Feedback } from "@/types/feedback";
import { FeedbackSlider } from "./feedback-slider";

// Async server component: fetches active testimonials straight from Laravel.
// If the request fails or there's nothing to show, the section is skipped
// instead of breaking the home page.
async function getFeedbacks(): Promise<Feedback[]> {
  try {
    const res = await fetch(`${getApiUrl()}/api/v1/feedbacks`, {
      headers: { Accept: "application/json" },
      // Cached for 60s, and can be cleared instantly with revalidateTag("feedbacks")
      next: { revalidate: 60, tags: ["feedbacks"] },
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

        <FeedbackSlider feedbacks={feedbacks} />
      </div>
    </section>
  );
}
