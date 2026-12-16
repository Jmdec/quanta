// app/api/admin/about/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { authHeaders } from "@/lib/auth-headers";

// Forwards a multipart image upload to Laravel.
// Don't set Content-Type here: fetch adds the multipart boundary itself.
export async function POST(request: NextRequest) {
  try {
    const headers = await authHeaders();
    const body = await request.formData();
    const res = await fetch(`${getApiUrl()}/api/admin/about/upload`, {
      method: "POST",
      headers: { Accept: "application/json", ...headers },
      body,
    });
    const raw = await res.text();
    try {
      return NextResponse.json(JSON.parse(raw), { status: res.status });
    } catch {
      console.error("Non-JSON response from Laravel:", res.status, raw);
      return NextResponse.json(
        { success: false, message: "Backend returned an invalid response." },
        { status: 502 },
      );
    }
  } catch (error) {
    console.error("POST /api/admin/about/upload error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
