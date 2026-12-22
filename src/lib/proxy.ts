// File: lib/proxy.ts
import { NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { authHeaders } from "@/lib/auth-headers";
import { forwardJson } from "@/lib/forward-json";

/** Small helper so each proxy route is a few lines. Pass auth:true for admin routes. */
export async function proxy(
  path: string,
  opts: { method?: string; body?: unknown; auth?: boolean } = {},
) {
  try {
    const auth = opts.auth ? await authHeaders() : {};
    const hasBody = opts.body !== undefined;
    const isForm = opts.body instanceof FormData;
    const headers = new Headers({ Accept: "application/json", ...auth });
    // For FormData, fetch must set Content-Type itself (it adds the boundary).
    if (isForm) headers.delete("Content-Type");
    else if (hasBody) headers.set("Content-Type", "application/json");

    const res = await fetch(`${getApiUrl()}${path}`, {
      method: opts.method ?? "GET",
      headers,
      body: isForm
        ? (opts.body as FormData)
        : hasBody
          ? JSON.stringify(opts.body)
          : undefined,
      cache: "no-store",
    });
    return await forwardJson(res);
  } catch (error) {
    console.error(`proxy ${opts.method ?? "GET"} ${path} error:`, error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
