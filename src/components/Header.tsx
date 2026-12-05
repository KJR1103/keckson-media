"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LIVE_URL, NAV_LINKS } from "@/lib/links";

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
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
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback(() => {
    setOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
        return;
      }

      if (event.key !== "Tab" || !menuRef.current) return;
      const focusable = menuRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, closeMenu]);

  return (
    <>
      <a className="skipLink" href="#main-content">Aller au contenu</a>
      <header className="w bar">
        <Link className="brand" href="/" aria-label="Keckson Media, accueil">
          <span className="mono" aria-hidden="true" />
          KECKSON MEDIA
        </Link>
        <nav className="nav" aria-label="Rubriques principales">
          {NAV_LINKS.map((item) => (
            <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
        <Link href="/recherche" className="ic" aria-label="Rechercher sur Keckson Media">
          <SearchIcon />
        </Link>
        <a className="live" href={LIVE_URL} target="_blank" rel="noopener noreferrer">
          <span className="dot" aria-hidden="true" />
          LIVE
        </a>
        <button
          ref={menuButtonRef}
          className="ic burger"
          type="button"
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen(true)}
        >
          <BurgerIcon />
        </button>
      </header>

      <div
        ref={menuRef}
        className="mobileMenu"
        id="mobile-navigation"
        role="dialog"
        aria-modal="true"
        aria-label="Menu de navigation"
        hidden={!open}
      >
        <div className="closeRow">
          <Link className="brand" href="/" onClick={closeMenu}>
            <span className="mono" aria-hidden="true" />
            KECKSON MEDIA
          </Link>
          <button ref={closeButtonRef} className="ic" type="button" aria-label="Fermer le menu" onClick={closeMenu}>
            <CloseIcon />
          </button>
        </div>
        <nav aria-label="Rubriques mobiles">
          {NAV_LINKS.map((item) => (
            <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined} onClick={closeMenu}>
              {item.label}
            </Link>
          ))}
          <a href={LIVE_URL} target="_blank" rel="noopener noreferrer" onClick={closeMenu}>
            <span className="dot" aria-hidden="true" />
            LIVE
          </a>
        </nav>
      </div>
    </>
  );
}
