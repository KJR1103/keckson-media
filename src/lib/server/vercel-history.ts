import "server-only";
import type { Dimension, Period, Point, Row } from "./vercel-analytics";
import type { SiteReport } from "./site-analytics";

/**
 * Visites d'avant le compteur intégré, relevées sur le tableau de bord Vercel le 22 décembre 2026 à 23 h 50
 * (« 7 derniers jours »). Non relevés : pages vues par jour, navigateurs et lignes masquées dans les listes.
 * Le pic du 18 est déduit du total ; appareils et systèmes sont convertis depuis les pourcentages affichés.
 */
const TOTAL = { visitors: 146, pageviews: 328 };
const DAYS: [string, number][] = [
  ["2026-12-18", 79],
  ["2026-12-19", 23],
  ["2026-12-20", 22],
  ["2026-12-21", 10],
  ["2026-12-22", 12],
];
/** [clé, visiteurs, pages vues si relevées] */
const ROWS: Partial<Record<Dimension, [string, number, number?][]>> = {
  requestPath: [
    ["/", 46],
    ["/articles/le-melangeur-dopamine-3", 40],
    ["/articles/booba-peut-pas-mourir-avec-nous", 33],
    ["/articles/himra-fait-le-sold-out", 13],
    ["/articles/iama-wouya", 10],
    ["/articles/thiird-clash-a-nouveau-keckson", 10],
    ["/articles/opinel-12", 9],
  ],
  referrerHostname: [["facebook.com", 61], ["m.facebook.com", 23], ["lm.facebook.com", 11], ["google.com", 7]],
  // Relevé complet jusqu'à la Libye ; « Others » = le reste du total (3 visiteurs, 3 pages vues).
  country: [
    ["GN", 76, 196],
    ["US", 39, 95],
    ["CI", 4, 6],
    ["DE", 4, 7],
    ["FR", 4, 4],
    ["SE", 4, 5],
    ["CA", 3, 3],
    ["GM", 2, 2],
    ["IE", 2, 2],
    ["CN", 1, 1],
    ["EG", 1, 1],
    ["ES", 1, 1],
    ["GA", 1, 1],
    ["LY", 1, 1],
    ["Others", 3, 3],
  ],
  deviceType: [["mobile", 112], ["desktop", 34]],
  osName: [["iOS", 79], ["Android", 34], ["Windows", 26], ["GNU/Linux", 4], ["Mac", 3]],
};

/** "complet" : tout l'historique est dans la période ; "partiel" : seulement certains jours (visiteurs uniquement). */
export type HistoryUse = "complet" | "partiel" | null;

/** Ajoute l'historique Vercel à un rapport du compteur intégré. */
export function withVercelHistory(report: SiteReport, period: Period): SiteReport {
  if (period === "jour") return report; // pas de détail par heure
  const days = DAYS.filter(([d]) => Date.parse(d) >= Date.parse(report.since) && Date.parse(d) <= Date.parse(report.until));
  if (days.length === 0 || !report.totals.ok) return report;
  const full = days.length === DAYS.length;
  const visitors = days.reduce((sum, [, v]) => sum + v, 0);
  const bucket = (day: string) => (report.period.by === "month" ? day.slice(0, 7) : day);

  const breakdowns = { ...report.breakdowns };
  if (full) {
    for (const dim of Object.keys(ROWS) as Dimension[]) {
      const current = breakdowns[dim];
      if (!current.ok) continue;
      const rows = new Map<string, Row>(current.data.map((r) => [r.key, r]));
      for (const [key, v, views] of ROWS[dim]!) {
        const own = rows.get(key);
        const ownViews = own ? own.pageviews : 0;
        rows.set(key, { key, visitors: v + (own?.visitors ?? 0), pageviews: views === undefined || ownViews === null ? null : views + ownViews });
      }
      breakdowns[dim] = { ok: true, data: [...rows.values()].sort((a, b) => Number(a.key === "Others") - Number(b.key === "Others") || b.visitors - a.visitors || (b.pageviews ?? 0) - (a.pageviews ?? 0)) };
    }
  }

  return {
    ...report,
    history: full ? "complet" : "partiel",
    totals: {
      ok: true,
      data: { visitors: report.totals.data.visitors + visitors, pageviews: report.totals.data.pageviews + (full ? TOTAL.pageviews : 0) },
    },
    series: report.series.ok
      ? {
          ok: true,
          data: report.series.data.map((p): Point => {
            const added = days.filter(([d]) => bucket(d) === bucket(p.t.slice(0, 10)));
            if (added.length === 0) return p;
            const all = added.length === DAYS.length;
            return {
              t: p.t,
              visitors: p.visitors + added.reduce((sum, [, v]) => sum + v, 0),
              pageviews: all && p.pageviews !== null ? p.pageviews + TOTAL.pageviews : null,
            };
          }),
        }
      : report.series,
    breakdowns,
  };
}
