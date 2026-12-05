import type { ReactNode } from "react";
import Link from "next/link";
import Thumb from "./Thumb";

export function VideoCard16x9({
  videoId,
  title,
  children,
  rank,
  priority = false,
}: {
  videoId: string;
  title: string;
  children?: ReactNode;
  rank?: number;
  priority?: boolean;
}) {
  const videoPath = `/videos/${encodeURIComponent(videoId)}`;

  return (
    <article className="card">
      <Link className="ph" href={videoPath} aria-label={`${rank ? `Rang ${rank} : ` : ""}voir la vidéo : ${title}`}>
        <Thumb videoId={videoId} alt="" />
        {rank && <span className="rankBadge">{rank}</span>}
      </Link>
      {children}
      <div className="videoActions">
        <Link className="more" href={videoPath}>Voir la fiche vidéo</Link>
        <a
          href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="more"
        >
          YouTube
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m7 17 10-10M9 7h8v8" />
          </svg>
        </a>
      </div>
    </article>
  );
}

export function ShortCard9x16({ videoId, title }: { videoId: string; title: string }) {
  return (
    <article className="card">
      <Link className="ph shortFrame" href={`/videos/${encodeURIComponent(videoId)}`} aria-label={`Voir le Short : ${title}`}>
        <Thumb videoId={videoId} alt="" />
      </Link>
      <h3 className="hd">{title}</h3>
      <a
        href={`https://www.youtube.com/shorts/${encodeURIComponent(videoId)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="more"
      >
        Regarder sur YouTube
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="m7 17 10-10M9 7h8v8" />
        </svg>
      </a>
    </article>
  );
}

export function FeedUnavailable({ what }: { what: string }) {
  return (
    <div className="empty">
      <h3 className="hd">Indisponible pour le moment</h3>
      <p>
        {what} n&apos;a pas pu être chargé depuis YouTube. Réessayez dans quelques minutes ou rendez-vous
        directement sur notre{" "}
        <a href="https://www.youtube.com/@keckson_media" target="_blank" rel="noopener noreferrer" className="more">
          chaîne YouTube
        </a>
        .
      </p>
    </div>
  );
}

export function WatchButton({ href }: { href: string }) {
  return (
    <a className="btn" href={href} target="_blank" rel="noopener noreferrer">
      Regarder sur YouTube
    </a>
  );
}
