"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/**
 * Mesure d'audience (sans cookie) des pages publiques : compteur du site (/api/visite) et Vercel Web Analytics.
 * L'espace rédaction n'est jamais compté : cela évite aussi d'envoyer les liens d'activation (jetons) à un tiers.
 */
function beforeSend(event: BeforeSendEvent) {
  const url = new URL(event.url);
  if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/api")) return null;
  return event;
}

// Dernière page vue dans cet onglet : évite les doublons et distingue l'arrivée sur le site des clics internes.
let lastPath: string | null = null;

export default function SiteAnalytics() {
  const pathname = usePathname();
  const isAdmin = !pathname || pathname.startsWith("/admin");

  useEffect(() => {
    if (!pathname || pathname === lastPath) return;
    const internal = lastPath !== null;
    lastPath = pathname;
    if (isAdmin) return;
    fetch("/api/visite", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname, internal, referrer: internal ? "" : document.referrer.slice(0, 2000) }),
    }).catch(() => {});
  }, [pathname, isAdmin]);

  // Pas de script de mesure dans l'espace rédaction (le filtre ci-dessus couvre les navigations internes).
  if (isAdmin) return null;
  return <Analytics beforeSend={beforeSend} />;
}
