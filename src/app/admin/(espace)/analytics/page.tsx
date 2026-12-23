import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import AnalyticsChart from "@/components/admin/AnalyticsChart";
import {
  getAnalyticsReport,
  isAnalyticsConfigured,
  PERIODS,
  type Dimension,
  type Metrics,
  type Period,
  type Row,
  type Section,
} from "@/lib/server/vercel-analytics";
import { getSiteReport, type SiteReport } from "@/lib/server/site-analytics";

export const metadata = { title: "Statistiques" };
export const dynamic = "force-dynamic";

const nf = new Intl.NumberFormat("fr-FR");
const regionNames = new Intl.DisplayNames(["fr"], { type: "region" });

function flag(code: string) {
  return /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : "🌍";
}

const DEVICES: Record<string, string> = { desktop: "🖥 Ordinateur", mobile: "📱 Mobile", tablet: "📟 Tablette" };

function label(dim: Dimension | "event", key: string) {
  if (!key || key === "null") {
    if (dim === "referrerHostname") return "Accès direct / inconnu";
    return "Inconnu";
  }
  if (key === "Others" || key === "others") return "Autres";
  if (dim === "country") {
    let name = key;
    try {
      name = regionNames.of(key) ?? key;
    } catch {
      /* code inconnu */
    }
    return `${flag(key)} ${name}`;
  }
  if (dim === "deviceType") return DEVICES[key.toLowerCase()] ?? key;
  return key;
}

function Delta({ now, before }: { now: number; before: number | null }) {
  if (before === null) return null;
  if (before === 0) return now > 0 ? <span className="anDelta up">nouveau</span> : null;
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return <span className="anDelta">= période précédente</span>;
  return <span className={`anDelta ${pct > 0 ? "up" : "down"}`}>{pct > 0 ? "▲" : "▼"} {Math.abs(pct)} %</span>;
}

function Unavailable({ error }: { error: string }) {
  return <p className="anNa">Non disponible — {error}</p>;
}

/** Lignes visibles avant « Voir tout ». */
const PREVIEW = 6;

function Panel({ title, dim, section, linkPaths, total }: { title: string; dim: Dimension | "event"; section: Section<Row[]>; linkPaths?: boolean; /** Total des visiteurs : affiche des pourcentages. */ total?: number }) {
  const rows = section.ok ? section.data : [];
  const max = Math.max(...rows.map((r) => r.visitors), 1);
  const list = (items: Row[]) => (
    <ol className="anBars">
      {items.map((r, i) => (
        <li key={`${r.key}-${i}`} style={{ "--w": `${Math.max(2, (r.visitors / max) * 100)}%`, "--i": Math.min(i, 10) } as React.CSSProperties}>
          <span className="anBarLabel" title={r.key}>
            {linkPaths && r.key.startsWith("/") ? (
              <a href={r.key} target="_blank" rel="noopener noreferrer">{r.key}</a>
            ) : dim === "country" && r.key === "Others" ? (
              "🌍 Autres pays"
            ) : (
              label(dim, r.key)
            )}
          </span>
          {total ? <span className="anPct">{Math.min(100, Math.round((r.visitors / total) * 100))} %</span> : null}
          <b className="anNum">{nf.format(r.visitors)}</b>
          <span className="anNum" title={r.pageviews === null ? "Pages vues non relevées" : undefined}>{r.pageviews === null ? "—" : nf.format(r.pageviews)}</span>
        </li>
      ))}
    </ol>
  );
  return (
    <section className="admCard anPanel">
      <div className="anPanelHead">
        <h2>{title}</h2>
        {rows.length > 0 && <div className="anCols"><span>Visiteurs</span><span>Vues</span></div>}
      </div>
      {!section.ok ? (
        <Unavailable error={section.error} />
      ) : rows.length === 0 ? (
        <p className="anEmpty">{dim === "event" ? "Aucun événement personnalisé sur cette période." : "Aucune donnée sur cette période."}</p>
      ) : (
        <>
          {list(rows.slice(0, PREVIEW))}
          {rows.length > PREVIEW && (
            <details className="anMore">
              <summary><span className="more">Voir tout ({rows.length})</span><span className="less">Réduire</span></summary>
              {list(rows.slice(PREVIEW))}
            </details>
          )}
        </>
      )}
    </section>
  );
}

function Kpi({ title, value, before, hint }: { title: string; value: number | null; before: number | null; hint: string }) {
  return (
    <div className="anKpi">
      <span className="anKpiTitle">{title}</span>
      <b>{value === null ? "—" : Number.isInteger(value) ? nf.format(value) : value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}</b>
      {value !== null && <Delta now={value} before={before} />}
      <small>{hint}</small>
    </div>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ periode?: string; actualiser?: string }> }) {
  const user = await requireUser();
  if (!user.isOwner) redirect("/admin");
  const { periode, actualiser } = await searchParams;
  const period = (PERIODS.some((p) => p.key === periode) ? periode : "7j") as Period;

  // Avec un jeton Vercel, on lit Vercel ; sinon (ou s'il ne répond pas) le compteur intégré au site prend le relais.
  const vercel = isAnalyticsConfigured() ? await getAnalyticsReport(period, actualiser === "1") : null;
  const site: SiteReport | null = vercel?.totals.ok ? null : await getSiteReport(period);
  const report = site ?? vercel!;

  const head = (
    <header className="admHead">
      <div>
        <span className="kickLine">Audience du site</span>
        <h1 className="hd">Statistiques</h1>
      </div>
      {site && (
        <span className="anOnline"><i aria-hidden="true" /> {nf.format(site.online)} en ligne</span>
      )}
    </header>
  );

  const totals: Metrics | null = report.totals.ok ? report.totals.data : null;
  const prev: Metrics | null = report.previous.ok ? report.previous.data : null;
  // Historique partiel : ses pages vues et ses listes ne sont pas connues jour par jour, on s'appuie alors sur le compteur seul.
  const detail: Metrics | null = site?.history === "partiel" ? site.own : totals;
  const browsers = site ? site.own.visitors : totals?.visitors;
  const perVisitor = detail && detail.visitors > 0 ? detail.pageviews / detail.visitors : detail ? 0 : null;
  const prevPerVisitor = prev && prev.visitors > 0 ? prev.pageviews / prev.visitors : null;
  const updated = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Conakry" }).format(new Date(report.fetchedAt));
  const b = report.breakdowns;

  return (
    <>
      {head}
      <div className="anToolbar">
        <nav className="anPeriods" aria-label="Période">
          {PERIODS.map((p) => (
            <Link key={p.key} href={`/admin/analytics?periode=${p.key}`} aria-current={p.key === period ? "true" : undefined} scroll={false}>
              {p.label}
            </Link>
          ))}
        </nav>
        <div className="anRefresh">
          <small>Mis à jour à {updated}</small>
          <Link className="btn ghost" href={`/admin/analytics?periode=${period}&actualiser=1`} scroll={false}>↻ Actualiser</Link>
        </div>
      </div>

      {!report.totals.ok && <div className="formMsg ko">{report.totals.error}</div>}

      <section className="anKpis">
        <Kpi title="Visiteurs" value={totals?.visitors ?? null} before={prev?.visitors ?? null} hint="Personnes différentes" />
        <Kpi title="Pages vues" value={totals?.pageviews ?? null} before={prev?.pageviews ?? null} hint="Total des pages ouvertes" />
        <Kpi title="Pages par visiteur" value={perVisitor} before={prevPerVisitor} hint="Intérêt pour le contenu" />
      </section>

      <section className="admCard anChartCard">
        <div className="anPanelHead">
          <h2>Évolution</h2>
          <span>{report.period.label}</span>
        </div>
        {report.series.ok ? <AnalyticsChart points={report.series.data} granularity={report.period.by} /> : <Unavailable error={report.series.error} />}
      </section>

      <div className="anGridPanels">
        <Panel title="Pages les plus vues" dim="requestPath" section={b.requestPath} linkPaths />
        <Panel title="Sources de trafic" dim="referrerHostname" section={b.referrerHostname} />
        <Panel title="Pays" dim="country" section={b.country} total={detail?.visitors} />
        <Panel title="Appareils" dim="deviceType" section={b.deviceType} total={detail?.visitors} />
        <Panel title="Navigateurs" dim="browserName" section={b.browserName} total={browsers} />
        <Panel title="Systèmes d'exploitation" dim="osName" section={b.osName} total={detail?.visitors} />
        {!site && <Panel title="Événements personnalisés" dim="event" section={report.events} />}
      </div>

      <p className="anFoot mutedText">
        {site ? (
          <>
            Visites comptées par le site lui-même, sans cookie, en temps réel
            {site.firstView && <> depuis le {new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Africa/Conakry" }).format(new Date(site.firstView))}</>}.{" "}
            {site.history && (
              <>
                Les visites du 18 au 22 décembre 2026 viennent du tableau de bord Vercel (relevé du 22 décembre) ; leurs navigateurs et
                leurs pages vues par jour n&apos;ont pas été relevés
                {site.history === "partiel" && ", et sur cette période seul leur nombre de visiteurs est ajouté"}.{" "}
              </>
            )}
            Un visiteur qui revient un autre jour est compté à nouveau, comme chez Vercel.
          </>
        ) : (
          <>Données Vercel Web Analytics du site en production, sans cookie, mises en cache 5 minutes.</>
        )}{" "}
        L&apos;espace rédaction n&apos;est pas compté.
      </p>
    </>
  );
}
