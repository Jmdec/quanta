// lib/news-story.ts
// Pure helpers (no "use client") so both server and client components can use them.

export type Shot = { src: string; caption: string };

export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "quote"; text: string }
  | { type: "photos"; layout: "full" | "gallery"; shots: Shot[] };

// Body format (plain text from the admin editor):
//   blank line                     -> new paragraph
//   "## Text"                      -> section heading
//   "> Text"                       -> pull quote
//   "[[photo:N]]"                  -> Nth photo, full size (old format)
//   "[[photo:N|full|Caption]]"     -> Nth photo, full size, with description
//   "[[photo:N|gallery|Caption]]"  -> Nth photo, in a gallery grid
//   "[[caption:N|Caption]]"        -> description of a photo in the end gallery
//   short first line with no ending punctuation, followed by more lines
//                                  -> treated as a heading, rest is a paragraph
const PHOTO_RE = /^\[\[photo:(\d+)(?:\|(full|gallery))?(?:\|([^\]|]*))?\]\]$/;
const CAPTION_RE = /^\[\[caption:(\d+)\|([^\]|]*)\]\]$/;

const dec = (s?: string) => {
  if (!s) return "";
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

// `skipSrc` = the cover image URL. A photo that is already the cover is not
// shown again in the story or in the bottom gallery.
export function parseStory(
  content: string,
  gallery: string[],
  skipSrc?: string | null,
): { blocks: Block[]; rest: Shot[] } {
  const chunks = content
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((c) => c.trim())
    .filter(Boolean);

  const blocks: Block[] = [];
  const captions: Record<number, string> = {}; // 1-based photo number
  const used = new Set<number>();

  for (const chunk of chunks) {
    const cap = chunk.match(CAPTION_RE);
    if (cap) {
      captions[Number(cap[1])] = dec(cap[2]);
      continue;
    }

    const m = chunk.match(PHOTO_RE);
    if (m) {
      const n = Number(m[1]);
      const src = gallery[n - 1];
      if (!src || used.has(n)) continue;
      used.add(n);
      if (skipSrc && src === skipSrc) continue; // already shown as the cover
      const layout = (m[2] as "full" | "gallery" | undefined) ?? "full";
      const shot: Shot = { src, caption: dec(m[3]) };
      const last = blocks[blocks.length - 1];
      if (last?.type === "photos" && last.layout === layout) {
        last.shots.push(shot);
      } else {
        blocks.push({ type: "photos", layout, shots: [shot] });
      }
      continue;
    }

    if (chunk.startsWith("## ")) {
      const [first, ...others] = chunk.split("\n");
      blocks.push({ type: "h2", text: first.slice(3).trim() });
      const body = others.join("\n").trim();
      if (body) blocks.push({ type: "p", text: body });
      continue;
    }

    if (chunk.startsWith("> ")) {
      blocks.push({ type: "quote", text: chunk.slice(2).trim() });
      continue;
    }

    const lines = chunk.split("\n");
    const first = lines[0].trim();
    const looksLikeHeading =
      lines.length > 1 && first.length <= 80 && !/[.!?:,;"”’)]$/.test(first);

    if (looksLikeHeading) {
      blocks.push({ type: "h2", text: first });
      blocks.push({ type: "p", text: lines.slice(1).join("\n").trim() });
    } else {
      blocks.push({ type: "p", text: chunk });
    }
  }

  // Photos that were not placed inside the story -> "Photo gallery" at the bottom.
  const rest: Shot[] = gallery
    .map((src, i) => ({ src, caption: captions[i + 1] ?? "", n: i + 1 }))
    .filter(({ n, src }) => !used.has(n) && !(skipSrc && src === skipSrc))
    .map(({ src, caption }) => ({ src, caption }));

  return { blocks, rest };
}
