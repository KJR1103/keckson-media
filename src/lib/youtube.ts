export interface YouTubeVideo {
  id: string;
  title: string;
  published: string;
}

const CHANNEL_ID = "UCXbvOQgJQheEhSx8MHnfSsA";
const REVALIDATE = 1800; // 30 min

const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

export const CHANNEL_URL = "https://www.youtube.com/@keckson_media";
export const LIVE_URL = "https://www.youtube.com/@keckson_media/live";

export function watchUrl(id: string) {
  return `https://www.youtube.com/watch?v=${id}`;
}

export function shortsUrl(id: string) {
  return `https://www.youtube.com/shorts/${id}`;
}

export function thumbUrl(id: string) {
  return `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
}

export function thumbFallbackUrl(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

function decodeXmlEntities(text: string) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

async function fetchFeed(url: string): Promise<YouTubeVideo[] | null> {
  try {
    const res = await fetch(url, { next: { revalidate: REVALIDATE } });
    if (!res.ok) return null;
    const xml = await res.text();
    const entries = xml.split("<entry>").slice(1);
    const videos: YouTubeVideo[] = [];
    for (const entry of entries) {
      const id = /<yt:videoId>([^<]+)<\/yt:videoId>/.exec(entry)?.[1];
      const title = /<title>([^<]+)<\/title>/.exec(entry)?.[1];
      const published = /<published>([^<]+)<\/published>/.exec(entry)?.[1];
      if (id && title) {
        videos.push({ id, title: decodeXmlEntities(title), published: published ?? "" });
      }
    }
    return videos;
  } catch {
    return null;
  }
}

export async function getChannelVideos(): Promise<YouTubeVideo[] | null> {
  return fetchFeed(FEED_URL);
}

async function getPlaylistVideos(playlistId: string): Promise<YouTubeVideo[] | null> {
  return fetchFeed(`https://www.youtube.com/feeds/videos.xml?playlist_id=${playlistId}`);
}

export async function getRencontreVideos(): Promise<YouTubeVideo[] | null> {
  const playlistId = process.env.YT_PLAYLIST_RENCONTRE;
  if (playlistId) {
    const videos = await getPlaylistVideos(playlistId);
    if (videos && videos.length > 0) return videos;
  }
  const channel = await getChannelVideos();
  if (!channel) return null;
  return channel.filter((v) => /rencontre/i.test(v.title));
}

export async function getHit10Videos(): Promise<YouTubeVideo[] | null> {
  const playlistId = process.env.YT_PLAYLIST_HIT10;
  if (playlistId) {
    const videos = await getPlaylistVideos(playlistId);
    if (videos && videos.length > 0) return videos;
  }
  const channel = await getChannelVideos();
  if (!channel) return null;
  return channel.filter((v) => /hit\s*10/i.test(v.title));
}

export function formatDate(iso: string) {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function truncate(text: string, max: number) {
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}
