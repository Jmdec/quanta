// File: app/api/admin/feedbacks/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { authHeaders } from "@/lib/auth-headers";
import { forwardJson } from "@/lib/forward-json";

export async function GET() {
  try {
    const headers = await authHeaders();
    const res = await fetch(`${getApiUrl()}/api/admin/feedbacks`, {
      headers: { Accept: "application/json", ...headers },
      cache: "no-store",
    });
    return await forwardJson(res);
  } catch (error) {
    console.error("GET /api/admin/feedbacks error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}

// Multipart pass-through (logo upload). Don't set Content-Type manually —
// fetch must generate the multipart boundary itself.
export async function POST(req: NextRequest) {
  try {
    const headers = await authHeaders();
    const body = await req.formData();
    const res = await fetch(`${getApiUrl()}/api/admin/feedbacks`, {
      method: "POST",
      headers: { Accept: "application/json", ...headers },
      body,
    });
    return await forwardJson(res);
  } catch (error) {
    console.error("POST /api/admin/feedbacks error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
