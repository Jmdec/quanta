// lib/about-proxy.ts
import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { authHeaders } from "@/lib/auth-headers";

// Collections the admin can manage. Anything else returns 404.
export const ABOUT_RESOURCES = [
  "milestones",
  "specs",
  "values",
  "places",
  "phones",
  "contacts",
  "centers",
] as const;

export const isAboutResource = (value: string) =>
  (ABOUT_RESOURCES as readonly string[]).includes(value);

export const unknownResource = () =>
  NextResponse.json(
    { success: false, message: "Unknown resource" },
    { status: 404 },
  );

type Method = "GET" | "POST" | "PUT" | "DELETE";

/** Forwards a request to Laravel: {API}/api/admin/{path} */
export async function proxyAbout(
  path: string,
  method: Method,
  request?: NextRequest,
) {
  try {
    const headers = await authHeaders();
    const hasBody = method === "POST" || method === "PUT";
    const res = await fetch(`${getApiUrl()}/api/admin/${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body:
        hasBody && request ? JSON.stringify(await request.json()) : undefined,
      cache: "no-store",
    });
    return await forwardJson(res);
  } catch (error) {
    console.error(`${method} /api/admin/${path} error:`, error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}

// Reads the body as text first so a malformed/non-JSON response from
// Laravel can be logged instead of throwing an opaque JSON.parse error.
async function forwardJson(res: Response) {
  const raw = await res.text();
  if (raw.trim() === "") {
    return NextResponse.json(
      { success: res.ok },
      { status: res.ok ? 200 : res.status },
    );
  }
  try {
    return NextResponse.json(JSON.parse(raw), { status: res.status });
  } catch {
    console.error("Non-JSON response from Laravel:", res.status, raw);
    return NextResponse.json(
      {
        success: false,
        message: "Backend returned an invalid response.",
        // remove in production once diagnosed
        debug: raw.slice(0, 2000),
      },
      { status: 502 },
    );
  }
}
