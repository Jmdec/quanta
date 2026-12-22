// app/api/og/route.ts
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";

export const runtime = "nodejs";

const MAX_INPUT_BYTES = 30 * 1024 * 1024; // admin allows up to 25MB
const MAX_OUTPUT_BYTES = 600 * 1024; // keep light for chat apps
const WIDTH = 2400; // 2x the standard 1200x630
const HEIGHT = 1260;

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

    // Resize once into a lossless intermediate.
    const base = await sharp(buffer)
      .rotate() // respect phone EXIF orientation
      .resize(WIDTH, HEIGHT, { fit: "cover", position: "attention" })
      .flatten({ background: "#ffffff" }) // transparent PNGs would turn black
      .sharpen({ sigma: 0.6 })
      .png({ compressionLevel: 1 })
      .toBuffer();

    // Use the highest quality that fits under the size target.
    let out: Buffer = Buffer.alloc(0);
    for (const quality of [92, 86, 80, 74]) {
      out = await sharp(base)
        .jpeg({ quality, mozjpeg: true, chromaSubsampling: "4:4:4" })
        .toBuffer();
      if (out.length <= MAX_OUTPUT_BYTES) break;
    }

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
