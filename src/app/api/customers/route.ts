// File: app/api/customers/route.ts
import { NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { forwardJson } from "@/lib/forward-json";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const res = await fetch(`${getApiUrl()}/api/v1/customers`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    return await forwardJson(res);
  } catch (error) {
    console.error("GET /api/customers error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
