"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function saveData() {
  if (typeof navigator === "undefined" || !("connection" in navigator)) return false;
  const c = (navigator as { connection?: { saveData?: boolean } }).connection;
  return c?.saveData === true;
}

export default function Hero() {
  const [showVideo, setShowVideo] = useState(false);

  useEffect(() => {
    if (!prefersReducedMotion() && !saveData()) setShowVideo(true);
  }, []);

  return (
    <section className="hero">
      <div className="heroBg" aria-hidden="true">
        {showVideo ? (
          <video autoPlay muted loop playsInline preload="metadata" poster="/hero-keckson.jpg">
            <source src="/hero.mp4" type="video/mp4" />
          </video>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/hero-keckson.jpg" alt="" />
        )}
      </div>
      <div className="w">
        <div>
          <div className="kick">
            <span className="tag">Keckson Media</span>
            <span>Conakry, Guinée</span>
          </div>
          <h1 className="hd">La voix de la culture. 1er sur les news.</h1>
          <p>
            Actualités, interviews, classements et découvertes : Keckson Media raconte la jeune scène
            guinéenne et la culture qui bouge, chaque jour.
          </p>
          <Link className="btn" href="/actualites">
            Voir les actualités
          </Link>
          <div className="sl" aria-label="Navigation du slider">
            <i className="on" />
            <i />
            <i />
            <i />
          </div>
        </div>
        <div className="vid">
          <div className="play">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="#F4F7FA" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <span className="cap">Vidéo à la une</span>
        </div>
      </div>
    </section>
  );
}
