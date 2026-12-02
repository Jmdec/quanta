"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Building2 } from "lucide-react";
import { GroupOfCompaniesSkeleton } from "../skeleton/HomeSkeleton";
import type {
  ApiListResponse,
  ContentBlock,
  GroupCompany,
} from "@/types/group-company";

function getDescription(content: ContentBlock[]): string {
  return content
    .flatMap((block) => {
      switch (block.type) {
        case "paragraph":
          return [block.text];
        case "heading":
          return [block.text];
        case "bullets":
        case "cards":
          return block.items;
        case "columns":
          return block.items.map((item) => `${item.title}: ${item.text}`);
        case "stats":
          return block.items.map((item) => `${item.value} ${item.label}`);
        case "image":
          return [];
      }
    })
    .map((text) => text.trim())
    .filter(Boolean)
    .join(" ");
}

export function GroupOfCompanies() {
  const [companies, setCompanies] = useState<GroupCompany[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function loadCompanies() {
      try {
        const response = await fetch("/api/group-companies", {
          cache: "no-store",
        });
        const json: ApiListResponse<GroupCompany> = await response.json();

        if (!response.ok || !json.success || !Array.isArray(json.data)) {
          throw new Error(json.message || "Failed to load group companies.");
        }

        if (!ignore) setCompanies(json.data);
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load group companies.",
          );
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    loadCompanies();

    return () => {
      ignore = true;
    };
  }, []);

  if (isLoading) return <GroupOfCompaniesSkeleton />;

  return (
    <section className="relative overflow-hidden bg-[var(--color-cream)] py-24 px-6 md:px-16">
      <div className="mx-auto max-w-6xl">
        <div className="mb-16 text-center">
          <motion.div
            initial={{ opacity: 0, y: 200 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true, amount: 0.3 }}
          >
            <span className="mb-4 inline-block rounded-full border border-[var(--color-sun)]/50 px-4 py-1 text-xs uppercase tracking-widest text-[var(--color-forest-deep)]">
              Our Network
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 200 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
            viewport={{ once: true, amount: 0.3 }}
          >
            <h2 className="font-serif font-bold text-3xl text-[var(--color-forest)] md:text-4xl">
              Our Group of Companies
            </h2>
          </motion.div>
        </div>

        {/* connector line + node markers, giving literal shape to "network" */}
        <div className="relative">
          <motion.div
            initial={{ opacity: 0, y: 200 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2 }}
          >
            <div className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-[15px] hidden h-px border-t border-dashed border-[var(--color-sun)]/50 md:block" />
          </motion.div>
          <div className="grid items-start gap-8 grid-cols-1 sm:grid-cols-2 md:grid-cols-2 xl:grid-cols-4">
            {error ? (
              <p className="col-span-full text-center text-sm text-[var(--color-forest-deep)]">
                {error}
              </p>
            ) : companies.length === 0 ? (
              <p className="col-span-full text-center text-sm text-[var(--color-forest-deep)]">
                No active companies to show yet.
              </p>
            ) : (
              companies.map((company, index) => (
                <motion.div
                  key={company.id}
                  initial={{ opacity: 0, y: 200 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.8,
                    delay: index * 0.2,
                    ease: "easeOut",
                  }}
                  viewport={{ once: true, amount: 0.3 }}
                >
                  <div className="flex flex-col items-center gap-3">
                    <span className="relative z-10 mb-6 h-[9px] w-[9px] rounded-full bg-[var(--color-sun)]" />

                    <div
                      className="group flex h-[300px] max-h-[300px] w-full flex-col gap-3 rounded-2xl p-7 text-left shadow-lg transition-transform duration-300 hover:-translate-y-1"
                      style={
                        {
                          background:
                            "linear-gradient(160deg, var(--color-forest-light) 0%, var(--color-forest-vivid) 55%, var(--color-forest) 100%)",
                        } as React.CSSProperties
                      }
                    >
                      <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-sun)]/40 bg-white/5">
                        <Building2 className="h-5 w-5 text-[var(--color-sun-light)]" />
                      </span>
                      <h3 className="font-serif text-lg leading-snug text-[var(--color-cream)]">
                        {company.full_name}
                      </h3>
                      {company.tagline && (
                        <p className="text-sm font-medium text-[var(--color-sun-light)]">
                          {company.tagline}
                        </p>
                      )}
                      <p className="line-clamp-4 text-sm leading-relaxed text-[var(--color-cream)]/70">
                        {getDescription(company.content) || company.short_name}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 200 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2 }}
          viewport={{ once: true, amount: 0.3 }}
        >
          <div className="mt-14 text-center">
            <Button
              asChild
              variant="outline"
              className="border-[var(--color-sun)] text-[var(--color-forest-deep)] hover:bg-[var(--color-forest-deep)] hover:text-[var(--color-cream)]"
            >
              <Link href="/group-of-companies">See Full Group</Link>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
