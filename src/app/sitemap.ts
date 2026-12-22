// app/sitemap.ts
import type { MetadataRoute } from "next";

const siteUrl = "https://www.quantapapercorporation.com";

// Idagdag dito ang mga TOTOONG page, hal. "/about", "/products"
const routes = [""];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((route) => ({ url: `${siteUrl}${route}` }));
}
