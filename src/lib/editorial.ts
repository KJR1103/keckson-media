import type { YouTubeVideo } from "./youtube";
import { getChannelVideos, getRencontreVideos, getHit10Videos } from "./youtube";

export interface Editorial {
  featured: YouTubeVideo | null;
  rencontre: YouTubeVideo[];
  hit10: YouTubeVideo[];
  all: YouTubeVideo[];
}

const MANAGED_IDS = new Set<string>();

function pickFirst(videos: YouTubeVideo[] | null, id?: string): YouTubeVideo | null {
  if (!videos || videos.length === 0) return null;
  if (id) {
    const found = videos.find((v) => v.id === id);
    if (found) return found;
  }
  return null;
}

export async function getEditorial(): Promise<Editorial> {
  const [all, rencontre, hit10] = await Promise.all([
    getChannelVideos(),
    getRencontreVideos(),
    getHit10Videos(),
  ]);

  const featured = pickFirst(all) ?? pickFirst(rencontre) ?? pickFirst(hit10);

  return {
    featured,
    rencontre: rencontre ?? [],
    hit10: hit10 ?? [],
    all: all ?? [],
  };
}

export function isManaged(id: string) {
  return MANAGED_IDS.has(id);
}
