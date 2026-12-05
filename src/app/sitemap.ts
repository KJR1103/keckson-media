import type { MetadataRoute } from "next";
import { getChannelVideos, getHit10Videos, getRencontreVideos } from "@/lib/youtube";
import { absoluteUrl } from "@/lib/seo";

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
  ["/publicite", 0.5, "monthly"],
  ["/mentions-legales", 0.2, "yearly"],
  ["/confidentialite", 0.2, "yearly"],
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [channel, rencontre, hit10] = await Promise.all([
    getChannelVideos(),
    getRencontreVideos(),
    getHit10Videos(),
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

  return [...pageEntries, ...videoEntries];
}
