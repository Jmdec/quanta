// File: app/api/admin/job-applications/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { authHeaders } from "@/lib/auth-headers";
import { forwardJson } from "@/lib/forward-json";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Same pattern as feedback: token from authHeaders(), JSON body forwarded
// for PUT / PATCH (status + notes updates).
async function forward(req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params;
    const headers = await authHeaders();
    const hasBody = req.method === "PUT" || req.method === "PATCH";

    const res = await fetch(
      `${getApiUrl()}/api/admin/job-applications/${encodeURIComponent(id)}`,
      {
        method: req.method,
        headers: {
          Accept: "application/json",
          ...(hasBody ? { "Content-Type": "application/json" } : {}),
          ...headers,
        },
        body: hasBody ? await req.text() : undefined,
        cache: "no-store",
      },
    );
    return await forwardJson(res);
  } catch (error) {
    console.error(
      `${req.method} /api/admin/job-applications/[id] error:`,
      error,
    );
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}

export const GET = forward; // view one
export const PUT = forward; // update status / notes
export const PATCH = forward;
export const DELETE = forward; // delete application + CV
