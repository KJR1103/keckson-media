"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

export interface SlideArticle {
  slug: string;
  title: string;
  excerpt: string;
  image: string | null;
  category: { label: string; color: string } | null;
  author: string;
  date: string;
  hasVideo: boolean;
}

const AUTOPLAY_MS = 7000;

/**
 * Carrousel des derniers articles de l'accueil : on fait défiler les articles (flèches, points,
 * miniatures, glissement au doigt, clavier) et on lit leur résumé sans quitter la page.
 */
export default function ArticleSlider({ articles }: { articles: SlideArticle[] }) {
  const track = useRef<HTMLDivElement>(null);
  const thumbs = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = articles.length;

  const goTo = useCallback(
    (i: number) => {
      const el = track.current;
      if (!el || count === 0) return;
      const next = (i + count) % count;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    },
    [count]
  );

  // La diapositive affichée suit le défilement (flèches, doigt, trackpad…).
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth))));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // La miniature active reste visible dans sa bande.
  useEffect(() => {
    const strip = thumbs.current;
    const active = strip?.children[index] as HTMLElement | undefined;
    if (!strip || !active) return;
    const left = active.offsetLeft - (strip.clientWidth - active.clientWidth) / 2;
    strip.scrollTo({ left, behavior: "smooth" });
  }, [index]);

  // Défilement automatique, suspendu au survol, au focus, onglet caché ou mouvements réduits.
  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => {
      if (document.visibilityState === "visible") goTo(index + 1);
    }, AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [index, paused, count, goTo]);

  if (count === 0) return null;

  const onKey = (ev: React.KeyboardEvent) => {
    if (ev.key === "ArrowRight") { ev.preventDefault(); goTo(index + 1); }
    if (ev.key === "ArrowLeft") { ev.preventDefault(); goTo(index - 1); }
  };

  return (
    <div
      className="aSlider"
      role="region"
      aria-roledescription="carrousel"
      aria-label="Derniers articles"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onKeyDown={onKey}
    >
      <div className="asViewport">
        <div className="asTrack" ref={track} tabIndex={0} aria-live={paused ? "polite" : "off"}>
          {articles.map((a, i) => {
            const href = `/articles/${a.slug}`;
            return (
              <article
                className="asSlide"
                key={a.slug}
                role="group"
                aria-roledescription="diapositive"
                aria-label={`${i + 1} sur ${count}`}
                aria-hidden={i !== index}
              >
                <Link className="asPh" href={href} tabIndex={i === index ? 0 : -1} aria-label={a.title}>
                  {a.image ? (
                    <>
                      {/* Fond flou de la même photo : la photo elle-même est affichée en entier, jamais rognée. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="asBg" src={a.image} alt="" aria-hidden="true" loading={i < 2 ? "eager" : "lazy"} />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="asImg" src={a.image} alt="" loading={i < 2 ? "eager" : "lazy"} />
                    </>
                  ) : (
                    <span className="phFallback" aria-hidden="true">KECKSON</span>
                  )}
                  {a.hasVideo && (
                    <span className="vidBadge" aria-label="Contient une vidéo">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                    </span>
                  )}
                </Link>
                <div className="asCopy">
                  {a.category && (
                    <span className="catBadge static asCat" style={{ "--c": a.category.color } as React.CSSProperties}>
                      {a.category.label}
                    </span>
                  )}
                  <h3 className="hd asTitle">{a.title}</h3>
                  <div className="meta">
                    <b>{a.author}</b> · {a.date}
                  </div>
                  {a.excerpt && <p className="asExcerpt">{a.excerpt}</p>}
                  <Link className="btn shine asRead" href={href} tabIndex={i === index ? 0 : -1}>
                    Lire l&apos;article
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
        {count > 1 && (
          <>
            <button type="button" className="asArrow prev" onClick={() => goTo(index - 1)} aria-label="Article précédent">‹</button>
            <button type="button" className="asArrow next" onClick={() => goTo(index + 1)} aria-label="Article suivant">›</button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="asNav">
          <span className="asCount" aria-hidden="true">
            {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
          <div className="asDots">
            {articles.map((a, i) => (
              <button
                type="button"
                key={a.slug}
                className={i === index ? "on" : ""}
                aria-label={`Aller à l'article ${i + 1} : ${a.title}`}
                aria-current={i === index}
                onClick={() => goTo(i)}
              >
                {i === index && !paused && <i style={{ animationDuration: `${AUTOPLAY_MS}ms` }} />}
              </button>
            ))}
          </div>
        </div>
      )}

      {count > 1 && (
        <div className="asThumbs" ref={thumbs}>
          {articles.map((a, i) => (
            <button
              type="button"
              key={a.slug}
              className={i === index ? "asThumb on" : "asThumb"}
              onClick={() => goTo(i)}
              aria-label={`Afficher : ${a.title}`}
            >
              {a.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="asThumbImg" src={a.image} alt="" loading="lazy" />
              ) : (
                <span className="phFallback" aria-hidden="true">K</span>
              )}
              <span className="asThumbText">
                {a.category && <small style={{ color: a.category.color }}>{a.category.label}</small>}
                <span>{a.title}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
