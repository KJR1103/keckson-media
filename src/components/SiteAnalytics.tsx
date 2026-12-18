"use client";

import { Analytics as VercelAnalytics } from "@vercel/analytics/next";

/** Collecte uniquement les pages publiques, jamais l'espace admin ni les API. */
export function SiteAnalytics() {
  return (
    <VercelAnalytics
      beforeSend={(event) => {
        const pathname = new URL(event.url).pathname;
        if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/")) {
          return null;
        }
        return event;
      }}
    />
  );
}
