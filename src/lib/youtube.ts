import "server-only";
import { cleanDisplayTitle } from "./youtube-media";

export { watchUrl, shortsUrl, thumbUrl, thumbFallbackUrl } from "./youtube-media";

export interface YouTubeVideo {
  id: string;
  title: string;
  published: string;
  description?: string;
  thumb?: string;
}

export interface LiveState {
  liveNow: YouTubeVideo[];
  upcoming: YouTubeVideo[];
}

const CHANNEL_ID = "UCXbvOQgJQheEhSx8MHnfSsA";
const UPLOADS_PLAYLIST = "UUXbvOQgJQheEhSx8MHnfSsA";
const REVALIDATE = 600; // 10 min
const RSS_REVALIDATE = 1800; // 30 min

export const CHANNEL_URL = "https://www.youtube.com/@Keckson_Media";
export const LIVE_URL = "https://www.youtube.com/@Keckson_Media/live";

function decodeXmlEntities(text: string) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

async function fetchJson(url: string, revalidate = REVALIDATE): Promise<unknown | null> {
  try {
    const res = await fetch(url, { next: { revalidate } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

interface PlaylistItemsResponse {
  items?: { contentDetails?: { videoId?: string }; snippet?: { title?: string; publishedAt?: string; description?: string } }[];
}

interface SearchResponse {
  items?: { id?: { videoId?: string }; snippet?: { title?: string; publishedAt?: string; liveBroadcastContent?: string } }[];
}

async function getPlaylistVideos(playlistId: string): Promise<YouTubeVideo[] | null> {
  const data = (await fetchJson(
    `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet%2CcontentDetails&playlistId=${encodeURIComponent(playlistId)}&maxResults=50&key=${encodeURIComponent(process.env.YOUTUBE_API_KEY ?? "")}`
  )) as PlaylistItemsResponse | null;
  if (!data?.items || data.items.length === 0) return null;
  const videos = data.items
    .map((it) => ({
      id: it.contentDetails?.videoId ?? "",
      title: cleanDisplayTitle(it.snippet?.title ?? ""),
      published: it.snippet?.publishedAt ?? "",
      description: it.snippet?.description ?? "",
    }))
    .filter((v) => v.id && v.title);
  return videos.length > 0 ? videos : null;
}

async function searchByEventType(type: "live" | "upcoming"): Promise<YouTubeVideo[]> {
  const data = (await fetchJson(
    `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${CHANNEL_ID}&eventType=${type}&type=video&maxResults=10&key=${process.env.YOUTUBE_API_KEY}`
  )) as SearchResponse | null;
  if (!data?.items) return [];
  return data.items
    .map((it) => ({
      id: it.id?.videoId ?? "",
      title: cleanDisplayTitle(it.snippet?.title ?? ""),
      published: it.snippet?.publishedAt ?? "",
    }))
    .filter((v) => v.id && v.title);
}

export async function getLiveState(): Promise<LiveState> {
  if (!process.env.YOUTUBE_API_KEY) return { liveNow: [], upcoming: [] };
  const [liveNow, upcoming] = await Promise.all([searchByEventType("live"), searchByEventType("upcoming")]);
  return { liveNow, upcoming };
}

async function fetchFeed(url: string, revalidate: number): Promise<YouTubeVideo[] | null> {
  try {
    const res = await fetch(url, { next: { revalidate } });
    if (!res.ok) return null;
    const xml = await res.text();
    const entries = xml.split("<entry>").slice(1);
    const videos: YouTubeVideo[] = [];
    for (const entry of entries) {
      const id = /<yt:videoId>([^<]+)<\/yt:videoId>/.exec(entry)?.[1];
      const title = /<title>([^<]+)<\/title>/.exec(entry)?.[1];
      const published = /<published>([^<]+)<\/published>/.exec(entry)?.[1];
      if (id && title) {
        videos.push({ id, title: cleanDisplayTitle(decodeXmlEntities(title)), published: published ?? "" });
      }
    }
    return videos;
  } catch {
    return null;
  }
}

export async function getVideoById(id: string): Promise<YouTubeVideo | null> {
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return null;

  const [channel, rencontre, hit10] = await Promise.all([
    getChannelVideos(),
    getRencontreVideos(),
    getHit10Videos(),
  ]);
  return [...(channel ?? []), ...(rencontre ?? []), ...(hit10 ?? [])].find((video) => video.id === id) ?? null;
}

export async function getChannelVideos(): Promise<YouTubeVideo[] | null> {
  if (process.env.YOUTUBE_API_KEY) {
    const api = await getPlaylistVideos(UPLOADS_PLAYLIST);
    if (api) return api;
  }
  return fetchFeed(
    `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`,
    RSS_REVALIDATE
  );
}

export async function getRencontreVideos(): Promise<YouTubeVideo[] | null> {
  const playlistId = process.env.YT_PLAYLIST_RENCONTRE;
  if (playlistId && process.env.YOUTUBE_API_KEY) {
    const videos = await getPlaylistVideos(playlistId);
    if (videos && videos.length > 0) return videos;
  }
  const channel = await getChannelVideos();
  if (!channel) return null;
  return channel.filter((v) => /rencontre/i.test(v.title));
}

export async function getHit10Videos(): Promise<YouTubeVideo[] | null> {
  const playlistId = process.env.YT_PLAYLIST_HIT10;
  if (playlistId && process.env.YOUTUBE_API_KEY) {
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
