"use client";

import { useState } from "react";
import { isVideoFile, youtubeIdFromUrl } from "@/lib/content";

/** Lecteur léger : la vidéo YouTube n'est chargée qu'au clic. */
export default function LiteVideo({ src, title, poster }: { src: string; title: string; poster?: string | null }) {
  const [active, setActive] = useState(false);
  const youtubeId = youtubeIdFromUrl(src);

  if (!youtubeId) {
    if (!isVideoFile(src) && !src.includes("blob.vercel-storage.com") && !src.startsWith("/uploads/")) {
      return (
        <a className="btn ghost" href={src} target="_blank" rel="noopener noreferrer">
          Voir la vidéo
        </a>
      );
    }
    return (
      <div className="videoFrame">
        <video src={src} controls playsInline preload="metadata" poster={poster ?? undefined} title={title} />
      </div>
    );
  }

  return (
    <div className="videoFrame liteYt">
      {active ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setActive(true)} aria-label={`Lire la vidéo : ${title}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poster || `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`} alt="" loading="lazy" />
          <span className="play" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
          </span>
        </button>
      )}
    </div>
  );
}
