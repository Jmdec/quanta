// File: app/api/admin/job-applications/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { authHeaders } from "@/lib/auth-headers";
import { forwardJson } from "@/lib/forward-json";

export const dynamic = "force-dynamic";

// GET /api/admin/job-applications?per_page=100&page=1
// Same pattern as feedback: auth token from authHeaders(), query string
// forwarded as-is so pagination (per_page / page) keeps working.
export async function GET(req: NextRequest) {
  try {
    const headers = await authHeaders();
    const { search } = new URL(req.url);

    const res = await fetch(
      `${getApiUrl()}/api/admin/job-applications${search}`,
      {
        headers: { Accept: "application/json", ...headers },
        cache: "no-store",
      },
    );
    return await forwardJson(res);
  } catch (error) {
    console.error("GET /api/admin/job-applications error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
