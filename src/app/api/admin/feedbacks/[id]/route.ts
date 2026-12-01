// File: app/api/admin/feedbacks/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { authHeaders } from "@/lib/auth-headers";
import { forwardJson } from "@/lib/forward-json";

type Ctx = { params: Promise<{ id: string }> };

// Update. Accepts multipart (full edit form with logo) or JSON
// (quick toggles like { is_active: false }).
export async function POST(req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params;
    const headers = await authHeaders();
    const isMultipart = (req.headers.get("content-type") ?? "").includes(
      "multipart/form-data",
    );

    const res = await fetch(`${getApiUrl()}/api/admin/feedbacks/${id}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        ...(isMultipart ? {} : { "Content-Type": "application/json" }),
        ...headers,
      },
      body: isMultipart ? await req.formData() : await req.text(),
    });
    return await forwardJson(res);
  } catch (error) {
    console.error("POST /api/admin/feedbacks/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params;
    const headers = await authHeaders();
    const res = await fetch(`${getApiUrl()}/api/admin/feedbacks/${id}`, {
      method: "DELETE",
      headers: { Accept: "application/json", ...headers },
    });
    return await forwardJson(res);
  } catch (error) {
    console.error("DELETE /api/admin/feedbacks/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
