// File: app/api/admin/notifications/[id]/read/route.ts
import { NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { authHeaders } from "@/lib/auth-headers";
import { forwardJson } from "@/lib/forward-json";

export const dynamic = "force-dynamic";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const headers = await authHeaders();
    const res = await fetch(
      `${getApiUrl()}/api/admin/notifications/${encodeURIComponent(id)}/read`,
      {
        method: "POST",
        headers: { Accept: "application/json", ...headers },
        cache: "no-store",
      },
    );
    return await forwardJson(res);
  } catch (error) {
    console.error("POST /api/admin/notifications/[id]/read error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
