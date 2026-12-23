import "server-only";

/**
 * Lecture des statistiques Vercel Web Analytics (API officielle /v1/query/web-analytics).
 * Le jeton reste côté serveur : il n'est jamais envoyé au navigateur.
 */

// VERCEL_ANALYTICS_API_URL : uniquement pour les tests locaux (serveur simulé).
const API = process.env.VERCEL_ANALYTICS_API_URL || "https://api.vercel.com/v1/query/web-analytics";

export type Period = "jour" | "7j" | "30j" | "90j" | "12m";

export const PERIODS: { key: Period; label: string; days: number; by: "hour" | "day" | "month" }[] = [
  { key: "jour", label: "Aujourd'hui", days: 1, by: "hour" },
  { key: "7j", label: "7 jours", days: 7, by: "day" },
  { key: "30j", label: "30 jours", days: 30, by: "day" },
  { key: "90j", label: "90 jours", days: 90, by: "day" },
  { key: "12m", label: "12 mois", days: 365, by: "month" },
];

export type Dimension = "requestPath" | "referrerHostname" | "country" | "deviceType" | "browserName" | "osName";

export interface Metrics {
  visitors: number;
  pageviews: number;
}
/** Pages vues : null quand elles ne sont pas connues à ce niveau de détail. */
export interface Point {
  t: string;
  visitors: number;
  pageviews: number | null;
}
export interface Row {
  key: string;
  visitors: number;
  pageviews: number | null;
}

export type Section<T> = { ok: true; data: T } | { ok: false; error: string };

export interface AnalyticsReport {
  period: (typeof PERIODS)[number];
  since: string;
  until: string;
  totals: Section<Metrics>;
  previous: Section<Metrics>;
  series: Section<Point[]>;
  breakdowns: Record<Dimension, Section<Row[]>>;
  events: Section<Row[]>;
  fetchedAt: string;
}

export function analyticsConfig() {
  const token = process.env.VERCEL_API_TOKEN || process.env.VERCEL_TOKEN || "";
  return {
    token,
    // Identifiant ou nom du projet ; VERCEL_PROJECT_ID est fourni automatiquement par Vercel sur les déploiements.
    projectId: process.env.VERCEL_ANALYTICS_PROJECT || process.env.VERCEL_PROJECT_ID || "keckson-media",
    teamId: process.env.VERCEL_TEAM_ID || "",
    slug: process.env.VERCEL_TEAM_SLUG || "",
  };
}

export function isAnalyticsConfigured() {
  return Boolean(analyticsConfig().token);
}

class AnalyticsError extends Error {}

function explain(status: number, body: string) {
  if (status === 401) return "Le jeton VERCEL_API_TOKEN est invalide ou expiré. Créez-en un nouveau (vercel.com/account/tokens).";
  if (status === 403) return "Le jeton n'a pas accès à ce projet : à sa création, choisissez l'équipe (scope) qui contient le projet keckson-media, ou ajoutez VERCEL_TEAM_ID.";
  if (status === 404) {
    return /web analytics/i.test(body)
      ? "Web Analytics n'est pas activé sur ce projet, ou aucune visite n'a encore été enregistrée. Activez-le dans Vercel → projet → Analytics."
      : "Projet introuvable : vérifiez VERCEL_PROJECT_ID (ou le nom du projet) et VERCEL_TEAM_ID.";
  }
  if (status === 429) return "Trop de requêtes vers Vercel. Réessayez dans une minute.";
  if (status === 400 && /range|retention|since|until/i.test(body)) return "Période non disponible avec votre formule Vercel (historique limité).";
  return `Vercel a répondu ${status}${body ? ` : ${body.slice(0, 140)}` : ""}.`;
}

async function call(path: "visits/count" | "visits/aggregate" | "events/aggregate", params: Record<string, string | string[] | number>) {
  const cfg = analyticsConfig();
  const qs = new URLSearchParams();
  qs.set("projectId", cfg.projectId);
  if (cfg.teamId) qs.set("teamId", cfg.teamId);
  else if (cfg.slug) qs.set("slug", cfg.slug);
  for (const [k, v] of Object.entries(params)) {
    for (const item of Array.isArray(v) ? v : [v]) qs.append(k, String(item));
  }
  let res: Response;
  try {
    res = await fetch(`${API}/${path}?${qs}`, {
      headers: { Authorization: `Bearer ${cfg.token}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new AnalyticsError("Impossible de joindre Vercel pour l'instant. Réessayez plus tard.");
  }
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error(`[analytics] ${path} → ${res.status} ${body.slice(0, 300)}`);
    throw new AnalyticsError(explain(res.status, body));
  }
  return (await res.json()) as { data: unknown };
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const metrics = (o: Record<string, unknown>): Metrics => ({ visitors: num(o.visitors), pageviews: num(o.pageviews) });

async function section<T>(fn: () => Promise<T>): Promise<Section<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    return { ok: false, error: error instanceof AnalyticsError ? error.message : "Donnée non disponible." };
  }
}

const cache = new Map<string, { at: number; report: AnalyticsReport }>();
const TTL = 5 * 60_000;

/** Toutes les statistiques d'une période. Mises en cache 5 minutes (sauf actualisation demandée). */
export async function getAnalyticsReport(periodKey: Period, fresh = false): Promise<AnalyticsReport> {
  const period = PERIODS.find((p) => p.key === periodKey) ?? PERIODS[2];
  const cached = cache.get(period.key);
  if (!fresh && cached && Date.now() - cached.at < TTL) return cached.report;

  const now = new Date();
  const start = new Date(now);
  if (period.key === "jour") start.setHours(0, 0, 0, 0);
  else start.setTime(now.getTime() - period.days * 86_400_000);
  const prevStart = new Date(start.getTime() - (now.getTime() - start.getTime()));
  const range = { since: start.toISOString(), until: now.toISOString() };

  const dims: Dimension[] = ["requestPath", "referrerHostname", "country", "deviceType", "browserName", "osName"];
  const [totals, previous, series, events, ...lists] = await Promise.all([
    section(async () => metrics(((await call("visits/count", range)).data ?? {}) as Record<string, unknown>)),
    section(async () => metrics(((await call("visits/count", { since: prevStart.toISOString(), until: start.toISOString() })).data ?? {}) as Record<string, unknown>)),
    section(async () => {
      const { data } = await call("visits/aggregate", { ...range, by: period.by });
      return ((data as Record<string, unknown>[]) ?? [])
        .map((r) => ({ t: String(r.timestamp ?? ""), ...metrics(r) }))
        .filter((p) => p.t)
        .sort((a, b) => a.t.localeCompare(b.t));
    }),
    section(async () => {
      const { data } = await call("events/aggregate", { ...range, by: "eventName", limit: 10 });
      return ((data as Record<string, unknown>[]) ?? []).map((r) => ({ key: String(r.eventName ?? ""), ...metrics(r) }));
    }),
    ...dims.map((dim) =>
      section(async () => {
        const { data } = await call("visits/aggregate", { ...range, by: dim, limit: dim === "requestPath" ? 15 : 10 });
        return ((data as Record<string, unknown>[]) ?? [])
          .map((r) => ({ key: String(r[dim] ?? ""), ...metrics(r) }))
          .sort((a, b) => b.visitors - a.visitors || num(b.pageviews) - num(a.pageviews));
      })
    ),
  ]);

  const report: AnalyticsReport = {
    period,
    ...range,
    totals,
    previous,
    series,
    events,
    breakdowns: Object.fromEntries(dims.map((d, i) => [d, lists[i]])) as AnalyticsReport["breakdowns"],
    fetchedAt: now.toISOString(),
  };
  // On ne garde en cache qu'un rapport utile (au moins une donnée reçue).
  if (totals.ok || series.ok) cache.set(period.key, { at: Date.now(), report });
  return report;
}
