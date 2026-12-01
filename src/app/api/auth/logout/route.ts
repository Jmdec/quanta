// File: app/api/auth/logout/route.ts
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { authHeaders } from "@/lib/auth-headers";

export const dynamic = "force-dynamic";

// TODO: must match the cookie name your login route sets
// (check lib/auth-headers.ts — it reads this same cookie).
const TOKEN_COOKIE = "auth_token";

export async function POST() {
  // 1) Revoke the token in Laravel. Best effort: even if this fails
  //    (expired token, network), we still log the user out locally.
  try {
    const headers = await authHeaders();
    await fetch(`${getApiUrl()}/api/auth/logout`, {
      method: "POST",
      headers: { Accept: "application/json", ...headers },
      cache: "no-store",
    });
  } catch (error) {
    console.error("POST /api/auth/logout (laravel) error:", error);
  }

  // 2) Always clear the session cookie.
  const store = await cookies();
  store.delete(TOKEN_COOKIE);

  return NextResponse.json({ success: true, message: "Logged out." });
}
