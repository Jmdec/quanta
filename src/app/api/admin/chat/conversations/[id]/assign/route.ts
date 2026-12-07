// app/api/admin/chat/conversations/[id]/assign/route.ts
import { proxy } from "@/lib/proxy";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return proxy(`/api/admin/chat/conversations/${id}/assign`, {
    auth: true,
    method: "POST",
    body: await req.json(),
  });
}
