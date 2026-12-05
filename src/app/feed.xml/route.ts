import { getChannelVideos } from "@/lib/youtube";
import { absoluteUrl, SITE_NAME } from "@/lib/seo";
import { thumbFallbackUrl } from "@/lib/youtube-media";

export const revalidate = 600;

function escapeXml(value: string) {
  return value.replace(/[<>&'\"]/g, (character) => {
    const entities: Record<string, string> = {
      "<": "&lt;",
      ">": "&gt;",
      "&": "&amp;",
      "'": "&apos;",
      '"': "&quot;",
    };
    return entities[character];
  });
}

export async function GET() {
  const videos = (await getChannelVideos()) ?? [];
  const items = videos.map((video) => {
    const published = video.published && Number.isFinite(Date.parse(video.published))
      ? `<pubDate>${new Date(video.published).toUTCString()}</pubDate>`
      : "";
    const videoUrl = absoluteUrl(`/videos/${encodeURIComponent(video.id)}`);
    const description = video.description?.trim() || video.title;

    return `<item><title>${escapeXml(video.title)}</title><link>${escapeXml(videoUrl)}</link><guid isPermaLink="false">${escapeXml(video.id)}</guid>${published}<description>${escapeXml(description)}</description><media:thumbnail url="${escapeXml(thumbFallbackUrl(video.id))}" /></item>`;
  }).join("");

  const feedUrl = absoluteUrl("/feed.xml");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>${SITE_NAME} — Vidéos</title><link>${escapeXml(absoluteUrl("/"))}</link><description>Les dernières vidéos publiées sur la chaîne Keckson Media.</description><language>fr</language><atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />${items}</channel></rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600",
    },
  });
}
