import type { ReactNode } from "react";
import Thumb from "./Thumb";

export function VideoCard16x9({ videoId, title, children }: { videoId: string; title: string; children?: ReactNode }) {
  return (
    <article className="card">
      <div className="ph" style={{ aspectRatio: "16 / 9", height: "auto" }}>
        <Thumb videoId={videoId} alt={title} />
      </div>
      {children}
      <a
        href={`https://www.youtube.com/watch?v=${videoId}`}
        target="_blank"
        rel="noopener noreferrer"
        className="more"
        style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 8 }}
      >
        Regarder sur YouTube
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M7 17L17 7M9 7h8v8" />
        </svg>
      </a>
    </article>
  );
}

export function ShortCard9x16({ videoId, title }: { videoId: string; title: string }) {
  return (
    <article className="card">
      <div className="ph" style={{ aspectRatio: "9 / 16", height: "auto" }}>
        <Thumb videoId={videoId} alt={title} />
      </div>
      <h3 className="hd" style={{ fontSize: 20, margin: "14px 0 8px" }}>
        {title}
      </h3>
      <a
        href={`https://www.youtube.com/shorts/${videoId}`}
        target="_blank"
        rel="noopener noreferrer"
        className="more"
        style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
      >
        Regarder sur YouTube
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M7 17L17 7M9 7h8v8" />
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
        {what} n'a pas pu être chargé depuis YouTube. Réessayez dans quelques minutes ou rendez-vous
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
