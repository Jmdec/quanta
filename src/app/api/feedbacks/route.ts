// File: app/api/feedbacks/route.ts
import { NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { forwardJson } from "@/lib/forward-json";

// Public — feeds the "Smart Choices, Real Value" testimonials section.
export async function GET() {
  try {
    const res = await fetch(`${getApiUrl()}/api/v1/feedbacks`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
    });
    return await forwardJson(res);
  } catch (error) {
    console.error("GET /api/feedbacks error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
