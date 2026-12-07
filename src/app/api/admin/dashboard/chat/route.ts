// src/app/api/admin/dashboard/chat/route.ts
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

// Server-side base URL (no trailing /api)
const BACKEND = process.env.LARAVEL_API_URL ?? process.env.NEXT_PUBLIC_API_URL;

export async function GET() {
  if (!BACKEND) {
    return NextResponse.json(
      { success: false, message: "LARAVEL_API_URL is not set." },
      { status: 500 },
    );
  }

  const token = (await cookies()).get("auth_token")?.value;
  if (!token) {
    return NextResponse.json(
      { success: false, message: "Not authenticated." },
      { status: 401 },
    );
  }

  const res = await fetch(`${BACKEND}/api/admin/dashboard/chat`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  return new NextResponse(await res.text(), {
    status: res.status,
    headers: { "Content-Type": "application/json" },
  });
}
