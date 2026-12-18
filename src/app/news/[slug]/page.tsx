// app/news/[slug]/page.tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NewsGallery } from "@/components/news/NewsGallery";
import { FitImage } from "@/components/news/FitImage";
import { getNewsBySlug, formatDate } from "@/lib/news";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getNewsBySlug(slug);
  return {
    title: article?.title ?? "Story not found",
    description: article?.excerpt ?? undefined,
  };
}

// Shared page container: same left edge as the header logo and the news list.
const CONTAINER = "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8";

type Block =
  | { type: "h2"; text: string }
  | { type: "quote"; text: string }
  | { type: "photo"; n: number }
  | { type: "p"; text: string };

// Body format (plain text from the admin editor):
//   blank line          -> new paragraph
//   "## Text"           -> section heading
//   "> Text"            -> pull quote
//   "[[photo:N]]"       -> the Nth gallery photo, shown right here
//                          (several in a row are shown together)
//   short first line with no ending punctuation, followed by more lines
//                       -> treated as a heading, rest is a paragraph
function parseContent(content: string): Block[] {
  const blocks: Block[] = [];
  const chunks = content
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((c) => c.trim())
    .filter(Boolean);

  for (const chunk of chunks) {
    const photo = chunk.match(/^\[\[photo:(\d+)\]\]$/);
    if (photo) {
      blocks.push({ type: "photo", n: Number(photo[1]) });
      continue;
    }

    if (chunk.startsWith("## ")) {
      const [first, ...rest] = chunk.split("\n");
      blocks.push({ type: "h2", text: first.slice(3).trim() });
      if (rest.join("\n").trim()) {
        blocks.push({ type: "p", text: rest.join("\n").trim() });
      }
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
  return blocks;
}

// Bolds a leading "November 7, 2026 —" dateline in the lead paragraph.
function Lead({ text }: { text: string }) {
  const m = text.match(/^([A-Z][a-z]+ \d{1,2}, \d{4})\s*([—–-])\s*/);
  return (
    <p className="whitespace-pre-line text-lg leading-[1.8] text-[#1B3F34] sm:text-xl">
      {m ? (
        <>
          <strong className="font-bold">
            {m[1]} {m[2]}
          </strong>{" "}
          {text.slice(m[0].length)}
        </>
      ) : (
        text
      )}
    </p>
  );
}

// One or more photos placed inside the article body.
function PhotoRow({ srcs }: { srcs: string[] }) {
  const many = srcs.length > 1;
  return (
    <div
      className={`my-8 grid gap-3 ${
        many ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
      }`}
    >
      {srcs.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`${src}-${i}`}
          src={src}
          alt=""
          loading="lazy"
          className={`w-full rounded-2xl object-cover shadow-sm ${
            many && srcs.length % 2 === 1 && i === srcs.length - 1
              ? "sm:col-span-2"
              : ""
          }`}
        />
      ))}
    </div>
  );
}

function ArticleBody({
  content,
  gallery,
}: {
  content: string;
  gallery: string[];
}) {
  const blocks = parseContent(content);
  const out: ReactNode[] = [];
  let leadDone = false;

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];

    if (b.type === "photo") {
      // Group photos that sit next to each other.
      const srcs: string[] = [];
      let j = i;
      while (j < blocks.length) {
        const nb = blocks[j];
        if (nb.type !== "photo") break;
        const src = gallery[nb.n - 1];
        if (src) srcs.push(src);
        j++;
      }
      if (srcs.length > 0)
        out.push(<PhotoRow key={`photos-${i}`} srcs={srcs} />);
      i = j - 1;
      continue;
    }

    if (b.type === "h2") {
      out.push(
        <h2
          key={i}
          className="mb-3 mt-12 text-2xl font-bold tracking-tight text-[#1B3F34] sm:text-3xl"
        >
          {b.text}
        </h2>,
      );
      continue;
    }

    if (b.type === "quote") {
      out.push(
        <blockquote
          key={i}
          className="my-8 border-l-2 border-[#0B6E3E] bg-[#EEF4EA] px-6 py-5 text-lg italic leading-relaxed text-[#0B6E3E]"
        >
          {b.text}
        </blockquote>,
      );
      continue;
    }

    if (!leadDone) {
      leadDone = true;
      out.push(
        <div key={i} className="mb-6">
          <Lead text={b.text} />
        </div>,
      );
      continue;
    }

    out.push(
      <p
        key={i}
        className="mb-5 whitespace-pre-line text-[15px] leading-[2] text-[#1B3F34]/75"
      >
        {b.text}
      </p>,
    );
  }

  return <div>{out}</div>;
}

export default async function NewsArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getNewsBySlug(slug);
  if (!article) notFound();

  // Photos already placed inside the article are not repeated in the
  // "Photo gallery" at the bottom.
  const inlineNums = new Set(
    Array.from((article.content ?? "").matchAll(/\[\[photo:(\d+)\]\]/g), (m) =>
      Number(m[1]),
    ),
  );
  const galleryRest = article.gallery.filter((_, i) => !inlineNums.has(i + 1));

  return (
    <main className="min-h-screen bg-[#F7F5EC]">
      <header className="bg-[#E9F0E6] pb-12 pt-28 sm:pt-32">
        <div className={CONTAINER}>
          <Link
            href="/news"
            className="text-xs font-bold text-[#1B3F34] hover:text-[#0B6E3E]"
          >
            ← Back to News &amp; Events
          </Link>
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#1B3F34]/60">
            News › {article.category}
          </p>
          <p className="mt-5 text-[11px] font-bold uppercase tracking-wider text-[#0B6E3E]">
            {article.category} &nbsp; {formatDate(article.date)}
          </p>
          <h1 className="mt-3 max-w-4xl text-3xl font-bold leading-tight text-[#1B3F34] sm:text-5xl">
            {article.title}
          </h1>
          {article.excerpt && (
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-[#1B3F34]/60">
              {article.excerpt}
            </p>
          )}
        </div>
      </header>

      <article className={`${CONTAINER} py-10`}>
        {/* Whole cover is shown (no cropping) */}
        {article.cover && (
          <FitImage
            src={article.cover}
            className="mb-10 aspect-[16/9] w-full rounded-2xl shadow-sm"
          />
        )}
        {/* Text column is left-aligned with the image, not centered */}
        {article.content && (
          <div className="max-w-3xl">
            <ArticleBody content={article.content} gallery={article.gallery} />
          </div>
        )}
      </article>

      {galleryRest.length > 0 && (
        <section className="bg-[#EEF4EA] py-14">
          <div className={CONTAINER}>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B6E3E]">
              Through the lens
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#1B3F34]">
              Photo gallery
            </h2>
            <p className="mt-1 text-xs text-[#1B3F34]/60">
              Browse the moments captured from this story.
            </p>
            <NewsGallery images={galleryRest} />
          </div>
        </section>
      )}

      {/* CTA card: sits inside the container so it never touches the footer */}
      <div className={`${CONTAINER} pb-16 pt-12 sm:pb-20`}>
        <div className="relative overflow-hidden rounded-3xl bg-[#1B3F34] px-6 py-10 text-white sm:px-10 sm:py-12">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/10"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 right-24 h-72 w-72 rounded-full border border-white/5"
          />

          <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#00A651]">
                Stay connected
              </p>
              <h2 className="mt-3 text-2xl font-bold leading-tight sm:text-3xl">
                There’s always more to our story.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                Read more from the Quanta newsroom, or reach out to our team.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/contact"
                className="inline-flex items-center justify-center rounded-full bg-[#00A651] px-7 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#00B85A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Get in Touch ↗
              </Link>
              <Link
                href="/news"
                className="inline-flex items-center justify-center rounded-full border border-white/40 px-7 py-3.5 text-sm font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                ← All Stories
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
