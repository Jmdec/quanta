// File: app/api/admin/audit-logs/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { authHeaders } from "@/lib/auth-headers";

// GET /api/admin/audit-logs?page=1&search=...&user_id=...&action=...
// Forwards the query string as-is to Laravel.
export async function GET(request: NextRequest) {
  try {
    const headers = await authHeaders();
    const res = await fetch(
      `${getApiUrl()}/api/admin/audit-logs${request.nextUrl.search}`,
      {
        headers: { Accept: "application/json", ...headers },
        cache: "no-store",
      },
    );
    return await forwardJson(res);
  } catch (error) {
    console.error("GET /api/admin/audit-logs error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}

async function forwardJson(res: Response) {
  const raw = await res.text();
  try {
    const data = JSON.parse(raw);
    return NextResponse.json(data, { status: res.status });
  } catch {
    console.error("Non-JSON response from Laravel:", res.status, raw);
    return NextResponse.json(
      {
        success: false,
        message: "Backend returned an invalid response.",
        // remove this in production once diagnosed — exposes raw backend output
        debug: raw.slice(0, 2000),
      },
      { status: 502 },
    );
  }
}
