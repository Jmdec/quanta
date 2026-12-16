import Image from "next/image";
import { greenBg } from "./ui";
import type { AboutData } from "@/lib/about";

export function Hero({ hero }: { hero: AboutData["hero"] }) {
  return (
    <section
      className={`relative overflow-hidden ${greenBg} pt-40 pb-10 text-white`}
    >
      {/* Default background art: hindi dynamic */}
      <Image
        src="/images/MAIN-BANNER-2.png"
        alt=""
        fill
        priority
        unoptimized
        aria-hidden
        className="pointer-events-none object-cover object-[75%_center]"
      />

      <div className="relative mx-auto grid w-full max-w-[1240px] items-center gap-12 px-6 sm:px-8 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.25em]">
            About us
          </p>

          {/* DYNAMIC: headline */}
          <h1 className="mt-5 text-5xl font-bold leading-[1.02] tracking-tight sm:text-6xl">
            {hero.title}
          </h1>

          {/* DYNAMIC: intro text */}
          <p className="mt-6 max-w-md text-base leading-8 text-white/85">
            {hero.copy}
          </p>

          <a
            href="#history"
            className="mt-8 inline-flex rounded-full border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold transition hover:bg-white/20"
          >
            Explore the Quanta story ↗
          </a>
        </div>

        {/* DYNAMIC: photo inside the card */}
        <div className="rounded-3xl border border-white/20 bg-white/5 p-4 sm:p-5">
          <div className="relative aspect-[1.45] overflow-hidden rounded-2xl">
            <Image
              src={hero.image}
              alt={hero.imageAlt}
              fill
              priority
              sizes="(min-width: 1024px) 700px, 100vw"
              quality={90}
              className="object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
