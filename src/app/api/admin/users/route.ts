// File: app/api/admin/users/route.ts
import { proxyToLaravel } from "@/lib/admin-proxy";

export async function GET() {
  return proxyToLaravel("users");
}

export async function POST(request: Request) {
  return proxyToLaravel("users", {
    method: "POST",
    body: await request.text(),
  });
}
