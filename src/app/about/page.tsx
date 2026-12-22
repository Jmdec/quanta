import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import { getAbout } from "@/lib/about";
import { Hero } from "@/components/about/Hero";
// import { SectionNav } from "@/components/about/SectionNav";
import { OurHistory } from "@/components/about/OurHistory";
import { MissionVision } from "@/components/about/MissionVision";
import { CoreValues } from "@/components/about/CoreValues";
import { Locations } from "@/components/about/Locations";
import { DistributionCenters } from "@/components/about/DistributionCenters";
import { ClosingCta } from "@/components/about/ClosingCta";

const body = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-body",
});

// File: app/about/page.tsx
export const metadata: Metadata = {
  title: "About Us",
  description:
    "Established in 2003, Quanta Paper Corporation is built on quality, sustainability, and care for the Filipino household.",
  alternates: { canonical: "/about" },
};

// Bagong data mula sa admin pagkalipas ng max 30 seconds
export const revalidate = 30;

export default async function AboutPage() {
  const a = await getAbout();

  return (
    <main
      className={`${body.variable} font-[var(--font-body)] text-[var(--ink)] [scroll-behavior:smooth]`}
      style={
        {
          "--ink": "#222826",
          "--green": "#006b3f",
          "--green-deep": "#0b3b22",
          "--paper": "#f7f6f2",
        } as React.CSSProperties
      }
    >
      <Hero hero={a.hero} />
      {/* <SectionNav /> */}
      <OurHistory milestones={a.milestones} specs={a.specs} />
      <MissionVision vision={a.vision} mission={a.mission} />
      <CoreValues values={a.values} descriptions={a.descriptions} />
      <Locations
        places={a.places}
        landline={a.landline}
        mobile={a.mobile}
        contacts={a.contacts}
        email={a.email}
      />
      <DistributionCenters centers={a.centers} pins={a.pins} />
      <ClosingCta />
    </main>
  );
}
