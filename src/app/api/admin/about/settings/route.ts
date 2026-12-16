// app/api/admin/about/settings/route.ts
import { NextRequest } from "next/server";
import { proxyAbout } from "@/lib/about-proxy";

// Single-record content (hero text, vision, mission, main email).
export async function GET() {
  return proxyAbout("about/settings", "GET");
}

export async function PUT(request: NextRequest) {
  return proxyAbout("about/settings", "PUT", request);
}
