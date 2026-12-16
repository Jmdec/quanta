// app/api/admin/about/[resource]/route.ts
import { NextRequest } from "next/server";
import {
  isAboutResource,
  proxyAbout,
  unknownResource,
} from "@/lib/about-proxy";

type Ctx = { params: Promise<{ resource: string }> };

export async function GET(_request: NextRequest, { params }: Ctx) {
  const { resource } = await params;
  if (!isAboutResource(resource)) return unknownResource();
  return proxyAbout(`about/${resource}`, "GET");
}

export async function POST(request: NextRequest, { params }: Ctx) {
  const { resource } = await params;
  if (!isAboutResource(resource)) return unknownResource();
  return proxyAbout(`about/${resource}`, "POST", request);
}
