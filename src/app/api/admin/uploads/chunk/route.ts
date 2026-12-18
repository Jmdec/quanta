// app/api/admin/uploads/chunk/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { authHeaders } from "@/lib/auth-headers";
import { forwardJson } from "@/lib/forward-json";

export const maxDuration = 30;

export async function POST(request: NextRequest) {
  try {
    const headers = await authHeaders();
    const body = await request.formData(); // ~3MB lang, pasok sa 4.5MB limit ng Vercel

    // Don't set Content-Type: fetch sets the multipart boundary itself.
    const res = await fetch(`${getApiUrl()}/api/admin/uploads/chunk`, {
      method: "POST",
      headers: { Accept: "application/json", ...headers },
      body,
    });
    return await forwardJson(res);
  } catch (error) {
    console.error("POST /api/admin/uploads/chunk error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
