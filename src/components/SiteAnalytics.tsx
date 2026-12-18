"use client";

import { Analytics as VercelAnalytics } from "@vercel/analytics/next";

/** Collecte uniquement les pages publiques, jamais l'espace admin ni les API. */
export function SiteAnalytics() {
  return (
    <VercelAnalytics
      beforeSend={(event) => {
        if (event.url.includes("/admin") || event.url.includes("/api/")) {
          return null;
        }
        return event;
      }}
    />
  );
}
