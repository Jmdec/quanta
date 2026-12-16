// lib/about-api.ts
import type { ApiResponse } from "@/types/about";

/**
 * Browser -> Next.js API routes (/api/admin/about/...).
 * Throws an Error with the backend message when the request fails.
 */
export async function aboutFetch<T = unknown>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`/api/admin/about/${path}`, {
    cache: "no-store",
    ...init,
    headers: {
      // Let the browser set the multipart boundary for FormData uploads.
      ...(init?.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...init?.headers,
    },
  });
  const json: ApiResponse<T> | null = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    throw new Error(json?.message || "Something went wrong. Please try again.");
  }
  return json?.data as T;
}
