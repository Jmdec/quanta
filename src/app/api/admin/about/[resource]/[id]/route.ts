// app/api/admin/about/[resource]/[id]/route.ts
import { NextRequest } from "next/server";
import {
  isAboutResource,
  proxyAbout,
  unknownResource,
} from "@/lib/about-proxy";

type Ctx = { params: Promise<{ resource: string; id: string }> };

export async function PUT(request: NextRequest, { params }: Ctx) {
  const { resource, id } = await params;
  if (!isAboutResource(resource) || !/^\d+$/.test(id)) return unknownResource();
  return proxyAbout(`about/${resource}/${id}`, "PUT", request);
}

export async function DELETE(_request: NextRequest, { params }: Ctx) {
  const { resource, id } = await params;
  if (!isAboutResource(resource) || !/^\d+$/.test(id)) return unknownResource();
  return proxyAbout(`about/${resource}/${id}`, "DELETE");
}
