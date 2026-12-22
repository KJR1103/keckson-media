import "server-only";
import { createHmac } from "node:crypto";
import { secret } from "./auth";
import { db, isDbConfigured } from "./db";
import { withVercelHistory, type HistoryUse } from "./vercel-history";
import { PERIODS, type AnalyticsReport, type Dimension, type Period, type Row, type Section } from "./vercel-analytics";

/**
 * Mesure d'audience intégrée au site : chaque page publique ouverte ajoute une ligne dans page_views.
 * Ni cookie ni adresse IP enregistrée : le visiteur est une empreinte anonyme qui change chaque jour.
 */

const BOTS = /bot|crawl|spider|slurp|facebookexternalhit|facebookcatalog|whatsapp\/|preview|lighthouse|headless|monitor|curl|wget|python|axios|node-fetch/i;
const MAX_PER_MINUTE = 60;
const KEEP_DAYS = 400;

function device(ua: string) {
  if (/ipad|tablet|kindle|silk/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) return "tablet";
  return /mobi|iphone|ipod|android/i.test(ua) ? "mobile" : "desktop";
}

function system(ua: string) {
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS";
  if (/android/i.test(ua)) return "Android";
  if (/windows/i.test(ua)) return "Windows";
  if (/cros/i.test(ua)) return "Chrome OS";
  if (/mac os x|macintosh/i.test(ua)) return "Mac";
  if (/linux/i.test(ua)) return "GNU/Linux";
  return null;
}

function browser(ua: string) {
  if (/FBAN|FBAV|FB_IAB/.test(ua)) return "Facebook (application)";
  if (/instagram/i.test(ua)) return "Instagram (application)";
  if (/tiktok|musical_ly|bytedance/i.test(ua)) return "TikTok (application)";
  if (/edg(e|a|ios)?\//i.test(ua)) return "Edge";
  if (/opr\/|opera|opt\//i.test(ua)) return "Opera";
  if (/samsungbrowser/i.test(ua)) return "Samsung Internet";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/chrome|crios/i.test(ua)) return "Chrome";
  if (/safari/i.test(ua)) return "Safari";
  return null;
}

/** Site d'où vient le visiteur ; "" = navigation interne, null = accès direct. */
function referrerHost(referrer: unknown, ownHost: string) {
  if (typeof referrer !== "string" || !referrer) return null;
  try {
    const strip = (host: string) => host.toLowerCase().replace(/^www\./, "");
    const url = new URL(referrer);
    if (!url.hostname) return null;
    return strip(url.host) === strip(ownHost) ? "" : strip(url.hostname).slice(0, 120);
  } catch {
    return null;
  }
}

/** Enregistre une page vue. Renvoie false si la visite n'a pas à être comptée. */
export async function recordView(headers: Headers, body: { path?: unknown; referrer?: unknown; internal?: unknown }) {
  // Les aperçus Vercel partagent la base de production : on ne les compte pas.
  if (!isDbConfigured() || process.env.VERCEL_ENV === "preview") return false;
  const ua = headers.get("user-agent") ?? "";
  if (!ua || BOTS.test(ua)) return false;
  if (typeof body.path !== "string" || !/^\/(?!\/)[^\s?#]*$/.test(body.path) || body.path.length > 300) return false;
  let path = body.path;
  try {
    path = decodeURI(path);
  } catch {
    /* adresse mal encodée : gardée telle quelle */
  }
  if (/^\/(admin|api)(\/|$)/.test(path) || path.includes("\u0000")) return false;

  const ip = (headers.get("x-forwarded-for")?.split(",")[0] || headers.get("x-real-ip") || "local").trim();
  const day = new Date().toISOString().slice(0, 10);
  const visitor = createHmac("sha256", secret()).update(`visite|${day}|${ip}|${ua}`).digest("base64url").slice(0, 22);
  const country = headers.get("x-vercel-ip-country")?.toUpperCase() ?? "";
  const referrer = body.internal === true ? "" : referrerHost(body.referrer, headers.get("host") ?? "");

  const sql = await db();
  await sql`
    INSERT INTO page_views (visitor, path, referrer, country, device, browser, os)
    SELECT ${visitor}, ${path}, ${referrer}, ${/^[A-Z]{2}$/.test(country) ? country : null}, ${device(ua)}, ${browser(ua)}, ${system(ua)}
    WHERE (SELECT COUNT(*) FROM page_views WHERE visitor = ${visitor} AND at > NOW() - INTERVAL '1 minute') < ${MAX_PER_MINUTE}
  `;
  // Ménage occasionnel : les visites de plus de 13 mois sont effacées.
  if (Math.random() < 0.002) await sql`DELETE FROM page_views WHERE at < NOW() - make_interval(days => ${KEEP_DAYS})`;
  return true;
}

const COLUMNS: Record<Dimension, string> = {
  requestPath: "path",
  referrerHostname: "referrer",
  country: "country",
  deviceType: "device",
  browserName: "browser",
  osName: "os",
};

async function section<T>(fn: () => Promise<T>): Promise<Section<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    console.error("[statistiques]", error instanceof Error ? error.message : error);
    return { ok: false, error: "Lecture de la base impossible pour l'instant." };
  }
}

export interface SiteReport extends AnalyticsReport {
  /** Visiteurs actifs dans les 5 dernières minutes. */
  online: number;
  /** Visiteurs et pages vues mesurés par le compteur intégré seul. */
  own: { visitors: number; pageviews: number };
  /** Historique Vercel ajouté au rapport. */
  history: HistoryUse;
  /** Date de la première visite comptée. */
  firstView: string | null;
}

/** Statistiques d'une période, calculées dans la base du site (heure de Conakry = UTC). */
export async function getSiteReport(periodKey: Period): Promise<SiteReport> {
  const period = PERIODS.find((p) => p.key === periodKey) ?? PERIODS[1];
  const sql = await db();
  const now = new Date();
  // Jours entiers, aujourd'hui compris (mois entiers pour la vue sur 12 mois).
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (period.by === "month") start.setUTCMonth(start.getUTCMonth() - 11, 1);
  else start.setUTCDate(start.getUTCDate() - (period.days - 1));
  const prevStart = new Date(start.getTime() - (now.getTime() - start.getTime()));
  const range = { since: start.toISOString(), until: now.toISOString() };

  const count = async (from: Date, to: Date) =>
    (
      await sql<{ visitors: number; pageviews: number }[]>`
        SELECT COUNT(DISTINCT visitor)::int AS visitors, COUNT(*)::int AS pageviews
        FROM page_views WHERE at >= ${from} AND at <= ${to}`
    )[0];

  const breakdown = (dim: Dimension) =>
    section(async () => {
      const col = sql(COLUMNS[dim]);
      return [
        ...(await sql<Row[]>`
          SELECT COALESCE(${col}, '') AS key, COUNT(DISTINCT visitor)::int AS visitors, COUNT(*)::int AS pageviews
          FROM page_views
          WHERE at >= ${start} AND at <= ${now} ${dim === "referrerHostname" ? sql`AND referrer IS DISTINCT FROM ''` : sql``}
          GROUP BY 1 ORDER BY 2 DESC, 3 DESC, 1 LIMIT 60`),
      ];
    });

  const [meta] = await sql<{ online: number; first: Date | null }[]>`
    SELECT (SELECT COUNT(DISTINCT visitor)::int FROM page_views WHERE at > NOW() - INTERVAL '5 minutes') AS online,
           (SELECT MIN(at) FROM page_views) AS first`;
  const step = `1 ${period.by}`;
  const [totals, previous, series, requestPath, referrerHostname, country, deviceType, browserName, osName] = await Promise.all([
    section(() => count(start, now)),
    // Pas de comparaison tant que la période précédente n'a pas été mesurée en entier.
    meta.first && meta.first <= prevStart
      ? section(() => count(prevStart, start))
      : Promise.resolve<Section<never>>({ ok: false, error: "Période précédente non mesurée." }),
    section(async () => {
      const rows = await sql<{ t: Date; visitors: number; pageviews: number }[]>`
        SELECT s.t AT TIME ZONE 'UTC' AS t, COUNT(DISTINCT v.visitor)::int AS visitors, COUNT(v.id)::int AS pageviews
        FROM generate_series(${range.since}::timestamptz AT TIME ZONE 'UTC', ${range.until}::timestamptz AT TIME ZONE 'UTC', ${step}::interval) AS s(t)
        LEFT JOIN page_views v ON v.at >= s.t AT TIME ZONE 'UTC' AND v.at < (s.t + ${step}::interval) AT TIME ZONE 'UTC'
        GROUP BY s.t ORDER BY s.t`;
      return rows.map((r) => ({ t: r.t.toISOString(), visitors: r.visitors, pageviews: r.pageviews }));
    }),
    breakdown("requestPath"),
    breakdown("referrerHostname"),
    breakdown("country"),
    breakdown("deviceType"),
    breakdown("browserName"),
    breakdown("osName"),
  ]);

  const report: SiteReport = {
    period,
    ...range,
    totals,
    previous,
    series,
    events: { ok: true, data: [] },
    breakdowns: { requestPath, referrerHostname, country, deviceType, browserName, osName },
    fetchedAt: now.toISOString(),
    online: meta.online,
    own: totals.ok ? totals.data : { visitors: 0, pageviews: 0 },
    history: null,
    firstView: meta.first?.toISOString() ?? null,
  };
  const merged = withVercelHistory(report, period.key);
  for (const dim of Object.keys(merged.breakdowns) as Dimension[]) {
    const s = merged.breakdowns[dim];
    if (s.ok) merged.breakdowns[dim] = { ok: true, data: s.data.slice(0, dim === "requestPath" ? 15 : 10) };
  }
  return merged;
}
