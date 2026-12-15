"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Thumb from "./Thumb";

type FeaturedVideo = { id: string; title: string } | null;

export default function Hero({ featured }: { featured?: FeaturedVideo }) {
  const [showVideo, setShowVideo] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const smallScreen = window.matchMedia("(max-width: 640px)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;

    const updateVideoPreference = () => {
      setShowVideo(!reducedMotion.matches && !smallScreen.matches && connection?.saveData !== true);
    };

    updateVideoPreference();
    reducedMotion.addEventListener("change", updateVideoPreference);
    smallScreen.addEventListener("change", updateVideoPreference);

    return () => {
      reducedMotion.removeEventListener("change", updateVideoPreference);
      smallScreen.removeEventListener("change", updateVideoPreference);
    };
  }, []);

  return (
    <section className="hero" aria-labelledby="home-title">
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
        <div className="heroCopy">
          <div className="rings" aria-hidden="true"><i /><i /><i /></div>
          <div className="kick">
            <span className="tag">Keckson Media</span>
            <span>Conakry, Guinée</span>
          </div>
          <h1 className="hd heroTitle" id="home-title" aria-label="La voix de la culture. 1er sur les news.">
            {"La voix de la culture. 1er sur les news.".split(" ").map((word, i) => (
              <span key={i} aria-hidden="true">
                <span className="word" style={{ "--i": i } as React.CSSProperties}>{word}</span>{" "}
              </span>
            ))}
          </h1>
          <p>
            Actualités, interviews, classements et découvertes : Keckson Media raconte la jeune scène
            guinéenne et la culture qui bouge, chaque jour.
          </p>
          <Link className="btn shine heroCta" href="/actualites">
            Voir les actualités
          </Link>
        </div>
        {featured && (
          <a
            className="heroFeature heroIn"
            href={`https://www.youtube.com/watch?v=${encodeURIComponent(featured.id)}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Regarder : ${featured.title} sur YouTube`}
          >
            <Thumb videoId={featured.id} alt="" loading="eager" fetchPriority="high" />
            <span className="play" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
            <span className="cap">
              <strong>À la une</strong>
              <span>{featured.title}</span>
            </span>
          </a>
        )}
      </div>
    </section>
  );
}
