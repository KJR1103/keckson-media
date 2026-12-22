"use client";

import { useState, useSyncExternalStore } from "react";

import { SITE_URL } from "@/lib/seo";

const subscribe = () => () => {};

export default function ShareButtons({ path, title }: { path: string; title: string }) {
  // Adresse réellement visitée : le lien partagé s'ouvre même si le domaine officiel n'est pas encore relié.
  const origin = useSyncExternalStore(subscribe, () => window.location.origin, () => SITE_URL);
  const url = `${origin}${path}`;
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent;
  return (
    <div className="shareRow" aria-label="Partager l'article">
      <span>Partager</span>
      <a className="shareBtn" href={`https://wa.me/?text=${enc(`${title} ${url}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <a className="shareBtn" href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`} target="_blank" rel="noopener noreferrer">Facebook</a>
      <a className="shareBtn" href={`https://x.com/intent/post?url=${enc(url)}&text=${enc(title)}`} target="_blank" rel="noopener noreferrer">X</a>
      <button
        type="button"
        className="shareBtn"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {}
        }}
      >
        {copied ? "Lien copié ✓" : "Copier le lien"}
      </button>
    </div>
  );
}
