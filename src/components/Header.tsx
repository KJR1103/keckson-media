"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LIVE_URL, NAV_LINKS } from "@/lib/links";

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

function BurgerIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h10" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export default function Header() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header className="w bar">
        <Link className="brand" href="/">
          <span className="mono" role="img" aria-label="Logo Keckson Media" />
          KECKSON MEDIA
        </Link>
        <nav className="nav" aria-label="Rubriques">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>
        <Link href="/recherche" className="ic" aria-label="Rechercher">
          <SearchIcon />
        </Link>
        <a className="live" href={LIVE_URL} target="_blank" rel="noopener noreferrer">
          <span className="dot" />
          LIVE
        </a>
        <button className="ic burger" aria-label="Ouvrir le menu" onClick={() => setOpen(true)}>
          <BurgerIcon />
        </button>
      </header>

      {open && (
        <div className="mobileMenu" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="closeRow">
            <Link className="brand" href="/" onClick={() => setOpen(false)}>
              <span className="mono" role="img" aria-label="Logo Keckson Media" />
              KECKSON MEDIA
            </Link>
            <button className="ic" aria-label="Fermer le menu" onClick={() => setOpen(false)}>
              <CloseIcon />
            </button>
          </div>
          <nav aria-label="Rubriques mobiles">
            {NAV_LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ))}
            <a href={LIVE_URL} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
              <span className="dot" style={{ display: "inline-block", marginRight: 10 }} />
              LIVE
            </a>
          </nav>
        </div>
      )}
    </>
  );
}
