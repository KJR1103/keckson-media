import type { MetadataRoute } from "next";
import { getChannelVideos, getHit10Videos, getRencontreVideos } from "@/lib/youtube";
import { absoluteUrl } from "@/lib/seo";
import { CATEGORIES } from "@/lib/categories";
import { getAllPublishedSlugs } from "@/lib/server/data";

export const revalidate = 600;

const routes = [
  ["", 1.0, "weekly"],
  ["/actualites", 0.9, "hourly"],
  ["/videos", 0.9, "hourly"],
  ["/rencontre", 0.8, "weekly"],
  ["/hit10", 0.8, "weekly"],
  ["/podcasts", 0.8, "weekly"],
  ["/talents", 0.7, "monthly"],
  ["/agenda", 0.6, "monthly"],
  ["/a-propos", 0.5, "yearly"],
  ["/contact", 0.5, "yearly"],
  ["/partenaires", 0.6, "monthly"],
  ["/mentions-legales", 0.2, "yearly"],
  ["/confidentialite", 0.2, "yearly"],
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [channel, rencontre, hit10, articles] = await Promise.all([
    getChannelVideos(),
    getRencontreVideos(),
    getHit10Videos(),
    getAllPublishedSlugs(),
  ]);
  const videos = [...(channel ?? []), ...(rencontre ?? []), ...(hit10 ?? [])];
  const uniqueVideos = [...new Map(videos.map((video) => [video.id, video])).values()];

  const pageEntries: MetadataRoute.Sitemap = routes.map(([path, priority, changeFrequency]) => ({
    url: absoluteUrl(path),
    changeFrequency,
    priority,
  }));

  const videoEntries: MetadataRoute.Sitemap = uniqueVideos.map((video) => ({
    url: absoluteUrl(`/videos/${encodeURIComponent(video.id)}`),
    changeFrequency: "monthly",
    priority: 0.7,
    ...(video.published && Number.isFinite(Date.parse(video.published))
      ? { lastModified: new Date(video.published) }
      : {}),
  }));

  const categoryEntries: MetadataRoute.Sitemap = CATEGORIES.map((c) => ({
    url: absoluteUrl(`/actualites/${c.slug}`),
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const articleEntries: MetadataRoute.Sitemap = articles.map((a) => ({
    url: absoluteUrl(`/articles/${a.slug}`),
    changeFrequency: "weekly",
    priority: 0.8,
    lastModified: a.updated_at,
  }));

  return [...pageEntries, ...categoryEntries, ...articleEntries, ...videoEntries];
}
