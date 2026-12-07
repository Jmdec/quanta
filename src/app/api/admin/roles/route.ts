// File: app/api/admin/roles/route.ts
import { proxyToLaravel } from "@/lib/admin-proxy";

export async function GET() {
  return proxyToLaravel("roles");
}
