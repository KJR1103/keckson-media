"use client";

import { usePathname } from "next/navigation";
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/**
 * Mesure d'audience Vercel Web Analytics (sans cookie) des pages publiques.
 * L'espace rédaction n'est jamais compté : cela évite aussi d'envoyer les liens d'activation (jetons) à un tiers.
 */
function beforeSend(event: BeforeSendEvent) {
  const url = new URL(event.url);
  if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/api")) return null;
  return event;
}

export default function SiteAnalytics() {
  const pathname = usePathname();
  // Pas de script de mesure dans l'espace rédaction (le filtre ci-dessus couvre les navigations internes).
  if (pathname?.startsWith("/admin")) return null;
  return <Analytics beforeSend={beforeSend} />;
}
