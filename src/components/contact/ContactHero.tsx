"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";

export function ContactHero() {
  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#00693e] via-[#006239] to-[#005a34] text-white">
      {/* Q background: subtle so it doesn't fight with the text */}
      <div
        aria-hidden
        className="pointer-events-none absolute right-0 top-0 -z-10 aspect-[2576/978] h-full opacity-40 md:opacity-70"
        style={{
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, black 45%)",
          maskImage: "linear-gradient(to right, transparent 0%, black 45%)",
        }}
      >
        <Image
          src="/images/MAIN-BANNER-2.png"
          alt=""
          fill
          sizes="(min-width: 768px) 1200px, 100vw"
          quality={90}
          className="object-cover"
        />
      </div>

      {/* Top padding clears the fixed navbar (set --navbar-height if it changes) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="relative mx-auto max-w-3xl px-6 pb-20 pt-[calc(var(--navbar-height,90px)+3rem)] text-center md:pb-28 md:pt-[calc(var(--navbar-height,90px)+4.5rem)]"
      >
        <nav
          aria-label="Breadcrumb"
          className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[11px] font-medium text-white/90 ring-1 ring-white/15"
        >
          <Link href="/" className="hover:underline">
            Home
          </Link>
          <span aria-hidden className="text-white/50">
            /
          </span>
          <span aria-current="page">Contact</span>
        </nav>

        <p className="mt-8 text-[11px] font-bold uppercase tracking-[0.25em] text-white/80">
          Let&rsquo;s connect
        </p>

        <h1 className="mt-4 text-4xl font-bold leading-[1.05] tracking-[-0.04em] sm:text-5xl md:text-6xl">
          Tell us what you need. We&rsquo;ll find the right team.
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-[15px] leading-[1.9] text-white/80">
          Questions about our products, business quotations, distribution
          opportunities, or customer support? Send us a message and we&rsquo;ll
          route it to the right department.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="#inquiry"
            className="inline-flex items-center gap-3 rounded-full bg-white px-6 py-3.5 text-xs font-bold text-[#0b6b3a] transition-colors hover:bg-[#eaf4ec] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Send an Inquiry <ArrowDown className="h-3.5 w-3.5" />
          </Link>
          <a
            href="mailto:wecare@quantapaper.com"
            className="inline-flex items-center gap-3 rounded-full px-6 py-3.5 text-xs font-bold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Email Us <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </motion.div>
    </section>
  );
}
