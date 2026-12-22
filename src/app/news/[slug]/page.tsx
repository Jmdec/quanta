// app/news/[slug]/page.tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { NewsGallery } from "@/components/news/NewsGallery";
import { FitImage } from "@/components/news/FitImage";
import { ArticleBody } from "@/components/news/ArticleBody";
import { getNews, getNewsBySlug, formatDate } from "@/lib/news";
import { parseStory } from "@/lib/news-story";

type Props = { params: Promise<{ slug: string }> };

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.quantapapercorporation.com"
).replace(/\/$/, "");

// Facebook & co. need an absolute, public image URL.
const absolute = (url: string) =>
  /^https?:\/\//i.test(url)
    ? url
    : `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getNewsBySlug(slug);
  if (!article) return { title: "Story not found" };

  const description =
    article.excerpt?.trim() ||
    `${article.title}: a story from the Quanta Paper newsroom.`;
  // `||` so an empty string also falls back to the first gallery photo.
  const image =
    article.cover?.trim() || article.gallery.find((g) => g?.trim()) || null;

  // Served as a 2400x1260 optimized JPEG through /api/og.
  // Bump `v` whenever the image processing changes, to bypass old caches.
  const images = image
    ? [
        {
          url: `${SITE_URL}/api/og?v=2&src=${encodeURIComponent(absolute(image))}`,
          width: 2400,
          height: 1260,
          type: "image/jpeg",
          alt: article.title,
        },
      ]
    : undefined;

  const url = `${SITE_URL}/news/${article.slug}`;

  return {
    title: article.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: article.title,
      description,
      siteName: "Quanta Paper Corporation",
      publishedTime: article.date,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description,
      images: images?.map((i) => i.url),
    },
  };
}

// Shared page container: same left edge as the header logo and the news list.
const CONTAINER = "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8";

// Small green title with a line after it (used by the sidebar blocks).
function SidebarHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 text-sm font-bold uppercase tracking-wide text-[#0B6E3E]">
      <span>{children}</span>
      <span aria-hidden className="h-px flex-1 bg-[#0B6E3E]/70" />
    </h2>
  );
}

export default async function NewsArticlePage({ params }: Props) {
  const { slug } = await params;
  const [article, all] = await Promise.all([getNewsBySlug(slug), getNews()]);
  if (!article) notFound();

  // Old link (the title was renamed) -> 301 to the current URL.
  if (article.slug !== slug) permanentRedirect(`/news/${article.slug}`);

  const { blocks, rest } = parseStory(
    article.content ?? "",
    article.gallery,
    article.cover,
  );

  // Sidebar: 3 newest other stories + category counts (A–Z).
  const recent = all.filter((a) => a.slug !== article.slug).slice(0, 3);
  const counts = new Map<string, number>();
  all.forEach((a) => counts.set(a.category, (counts.get(a.category) ?? 0) + 1));
  const categories = Array.from(counts.entries()).sort(([a], [b]) =>
    a.localeCompare(b),
  );

  return (
    <main className="min-h-screen bg-[#F7F5EC]">
      <div className={`${CONTAINER} pb-14 pt-28 sm:pt-36`}>
        {/* Left: title + cover + text. Right: sidebar, starting at the top. */}
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-14">
          <article className="min-w-0">
            {/* Heading: category, title, date (copied from the reference) */}
            <header>
              <Link
                href="/news"
                className="mb-6 inline-block text-xs font-bold text-[#1B3F34] hover:text-[#0B6E3E]"
              >
                ← Back to News &amp; Events
              </Link>
              <p className="text-sm font-bold text-[#0B6E3E]">
                {article.category}
              </p>
              <h1 className="mt-3 text-3xl font-semibold uppercase leading-[1.15] tracking-tight text-[#1B3F34] sm:text-4xl lg:text-[2.6rem]">
                {article.title}
              </h1>
              <p className="mt-5 text-sm text-[#1B3F34]/50">
                <time dateTime={article.date}>{formatDate(article.date)}</time>
              </p>
            </header>

            {article.cover && (
              <FitImage
                src={article.cover}
                className="mt-8 aspect-[16/9] w-full rounded-2xl shadow-sm"
              />
            )}

            {/* Text body: unchanged */}
            {blocks.length > 0 && (
              <div className="mt-10 max-w-3xl">
                <ArticleBody blocks={blocks} />
              </div>
            )}
          </article>

          <aside className="space-y-12 lg:sticky lg:top-28 lg:self-start">
            {recent.length > 0 && (
              <section>
                <SidebarHeading>Recent posts</SidebarHeading>
                <ul className="mt-5">
                  {recent.map((a) => (
                    <li
                      key={a.id}
                      className="border-b border-[#1B3F34]/15 py-4 first:pt-0"
                    >
                      <Link
                        href={`/news/${a.slug}`}
                        className="group flex gap-4"
                      >
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded bg-[#E9F0E6]">
                          {a.cover && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={a.cover}
                              alt=""
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#0B6E3E]">
                            {a.category}
                          </p>
                          <p className="mt-1 line-clamp-2 text-[13px] font-bold leading-snug text-[#1B3F34] group-hover:text-[#0B6E3E]">
                            {a.title}
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {categories.length > 0 && (
              <section>
                <SidebarHeading>Categories</SidebarHeading>
                <ul className="mt-4">
                  {categories.map(([name, count]) => (
                    <li
                      key={name}
                      className="border-b border-[#1B3F34]/15 last:border-b-0"
                    >
                      <Link
                        href={`/news?category=${encodeURIComponent(name)}#stories`}
                        className={`flex items-center justify-between gap-3 py-3 text-sm font-bold hover:text-[#0B6E3E] ${
                          name === article.category
                            ? "text-[#0B6E3E]"
                            : "text-[#1B3F34]"
                        }`}
                      >
                        <span className="truncate">{name}</span>
                        <span className="shrink-0 font-normal text-[#1B3F34]/50">
                          ({count})
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </div>

      {rest.length > 0 && (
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
            <NewsGallery shots={rest} />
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
