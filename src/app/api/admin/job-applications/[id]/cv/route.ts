// File: app/api/admin/job-applications/[id]/cv/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { authHeaders } from "@/lib/auth-headers";
import { forwardJson } from "@/lib/forward-json";

export const dynamic = "force-dynamic";

// GET /api/admin/job-applications/:id/cv  → streams the CV file
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const headers = await authHeaders();

    const res = await fetch(
      `${getApiUrl()}/api/admin/job-applications/${encodeURIComponent(id)}/cv`,
      { headers: { ...headers }, cache: "no-store" },
    );

    // Errors (401, 404, ...) come back as JSON, so surface them as JSON.
    if (!res.ok) return await forwardJson(res);

    // Success: pass the file through untouched.
    const out = new Headers();
    for (const name of [
      "content-type",
      "content-disposition",
      "content-length",
    ]) {
      const value = res.headers.get(name);
      if (value) out.set(name, value);
    }
    return new NextResponse(res.body, { status: res.status, headers: out });
  } catch (error) {
    console.error("GET /api/admin/job-applications/[id]/cv error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
