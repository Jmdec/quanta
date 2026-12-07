// File: app/api/admin/users/[id]/route.ts
import { proxyToLaravel } from "@/lib/admin-proxy";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const { id } = await params;
  return proxyToLaravel(`users/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: await request.text(),
  });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  return proxyToLaravel(`users/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
