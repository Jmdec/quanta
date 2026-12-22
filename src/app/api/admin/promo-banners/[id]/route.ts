// File: app/api/admin/promo-banners/[id]/route.ts
import { NextRequest } from "next/server";
import { proxy } from "@/lib/proxy";

type Context = { params: Promise<{ id: string }> };

const path = async (params: Context["params"]) =>
  `/api/admin/promo-banners/${encodeURIComponent((await params).id)}`;

// POST (not PUT) because PHP only reads uploaded files on POST.
export async function POST(request: NextRequest, { params }: Context) {
  return proxy(await path(params), {
    method: "POST",
    body: await request.formData(),
    auth: true,
  });
}

export async function DELETE(_request: NextRequest, { params }: Context) {
  return proxy(await path(params), { method: "DELETE", auth: true });
}
