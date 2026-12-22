import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Toaster } from "sonner";

import RootLayout from "@/components/RootLayout";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: "variable",
  axes: ["opsz", "SOFT", "WONK"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const siteUrl = "https://www.quantapapercorporation.com";
const siteName = "Quanta Paper Corporation";
const siteTitle = "Tissue Paper Manufacturer Philippines | Quanta Paper";
const siteDescription =
  "Quanta Paper Corporation makes affordable, hygienic, eco-friendly tissue and paper products for Filipino homes and businesses, for over 20 years.";

// NOTE: walang canonical o openGraph.url dito, kasi mamanahin ng LAHAT ng
// page. Ilagay ang canonical sa bawat page.tsx.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: siteTitle, template: `%s | ${siteName}` },
  description: siteDescription,
  applicationName: siteName,
  authors: [{ name: siteName, url: siteUrl }],
  creator: siteName,
  publisher: siteName,
  category: "Manufacturing",
  referrer: "origin-when-cross-origin",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  formatDetection: { email: false, address: false, telephone: false },
  openGraph: {
    type: "website",
    locale: "en_PH",
    siteName,
    title: siteTitle,
    description: siteDescription,
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: siteName }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@quantapaper",
    title: siteTitle,
    description: siteDescription,
    images: ["/og-image.jpg"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "32x32" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  // verification: { google: "code-galing-sa-Search-Console" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0B3B22",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: siteName,
      alternateName: "Quanta Paper",
      url: siteUrl,
      logo: `${siteUrl}/logo.png`,
      image: `${siteUrl}/og-image.jpg`,
      description: siteDescription,
      foundingDate: "2003",
      numberOfEmployees: { "@type": "QuantitativeValue", minValue: 1000 },
      address: {
        "@type": "PostalAddress",
        streetAddress: "149-A Rev. Aglipay St., Bgy. Old Zañiga",
        addressLocality: "Mandaluyong City",
        addressRegion: "Metro Manila",
        addressCountry: "PH",
      },
      contactPoint: {
        "@type": "ContactPoint",
        telephone: "+63-2-8533-9250",
        contactType: "customer service",
        email: "wecare@quantapaper.com",
        areaServed: "PH",
        availableLanguage: ["en", "fil"],
      },
      sameAs: [
        "https://www.facebook.com/quantapaper/",
        "https://www.instagram.com/quantapaper_ph/",
        "https://www.youtube.com/channel/UCpm4vyQ1WcpBVkAd7ElQsEQ",
        "https://www.tiktok.com/@quantapaper",
        "https://twitter.com/quantapaper",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: siteName,
      alternateName: "Quanta Paper",
      url: siteUrl,
      inLanguage: "en-PH",
      publisher: { "@id": `${siteUrl}/#organization` },
    },
  ],
};

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en-PH"
      className={`${fraunces.variable} ${manrope.variable} h-full antialiased overflow-x-hidden`}
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <RootLayout>
          <Toaster richColors position="top-right" closeButton />
          {children}
        </RootLayout>
        <Analytics />
      </body>
    </html>
  );
}
