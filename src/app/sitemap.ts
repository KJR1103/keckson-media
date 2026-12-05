import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://kecksonmedia.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    ["", 1.0],
    ["/actualites", 0.9],
    ["/videos", 0.9],
    ["/rencontre", 0.8],
    ["/hit10", 0.8],
    ["/podcasts", 0.8],
    ["/talents", 0.7],
    ["/agenda", 0.6],
    ["/a-propos", 0.5],
    ["/contact", 0.5],
    ["/publicite", 0.5],
    ["/recherche", 0.4],
    ["/mentions-legales", 0.2],
    ["/confidentialite", 0.2],
  ] as const;

  return routes.map(([path, priority]) => ({
    url: `${SITE_URL}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" || path === "/actualites" ? "hourly" : "weekly",
    priority,
  }));
}
