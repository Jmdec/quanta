import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";

export const runtime = "nodejs";

const MAX_INPUT_BYTES = 30 * 1024 * 1024; // admin allows up to 25MB

// Only images from our own backend may be processed (prevents abuse).
function isAllowedSource(src: string): boolean {
  const bases = [process.env.LARAVEL_API_URL, process.env.NEXT_PUBLIC_API_URL]
    .filter((b): b is string => Boolean(b))
    .map((b) => b.replace(/\/$/, "") + "/");
  return bases.some((base) => src.startsWith(base));
}

export async function GET(req: NextRequest) {
  const src = req.nextUrl.searchParams.get("src");
  if (!src) return new NextResponse("Missing src", { status: 400 });
  if (!isAllowedSource(src))
    return new NextResponse("Forbidden", { status: 403 });

  try {
    const res = await fetch(src);
    if (!res.ok) return new NextResponse("Not found", { status: 404 });

    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length > MAX_INPUT_BYTES) {
      return new NextResponse("Image too large", { status: 413 });
    }

    // Check the source size: smaller than 1200x630 means it gets upscaled.
    const meta = await sharp(buffer).metadata();
    console.log("OG source:", meta.width, "x", meta.height, src);

    const out = await sharp(buffer)
      .rotate() // respect phone EXIF orientation
      .resize(1200, 630, { fit: "cover", position: "attention" })
      .jpeg({ quality: 92, chromaSubsampling: "4:4:4", mozjpeg: true })
      .toBuffer();

    return new NextResponse(new Uint8Array(out), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("OG image error:", error);
    return new NextResponse("Could not process image", { status: 502 });
  }
}