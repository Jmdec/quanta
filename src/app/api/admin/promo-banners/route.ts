// File: app/api/admin/promo-banners/route.ts
import { NextRequest } from "next/server";
import { proxy } from "@/lib/proxy";

export async function GET() {
  return proxy("/api/admin/promo-banners", { auth: true });
}

export async function POST(request: NextRequest) {
  return proxy("/api/admin/promo-banners", {
    method: "POST",
    body: await request.formData(),
    auth: true,
  });
}
