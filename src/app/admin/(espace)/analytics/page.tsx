import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import AnalyticsChart from "@/components/admin/AnalyticsChart";
import {
  analyticsConfig,
  getAnalyticsReport,
  isAnalyticsConfigured,
  PERIODS,
  type Dimension,
  type Metrics,
  type Period,
  type Row,
  type Section,
} from "@/lib/server/vercel-analytics";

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

function Panel({ title, dim, section, linkPaths }: { title: string; dim: Dimension | "event"; section: Section<Row[]>; linkPaths?: boolean }) {
  return (
    <section className="admCard anPanel">
      <div className="anPanelHead">
        <h2>{title}</h2>
        <span>Visiteurs</span>
      </div>
      {!section.ok ? (
        <Unavailable error={section.error} />
      ) : section.data.length === 0 ? (
        <p className="anEmpty">{dim === "event" ? "Aucun événement personnalisé sur cette période." : "Aucune donnée sur cette période."}</p>
      ) : (
        <ol className="anBars">
          {(() => {
            const max = Math.max(...section.data.map((r) => r.visitors), 1);
            return section.data.map((r, i) => (
              <li key={`${r.key}-${i}`} style={{ "--w": `${Math.max(2, (r.visitors / max) * 100)}%`, "--i": i } as React.CSSProperties}>
                <span className="anBarLabel" title={r.key}>
                  {linkPaths && r.key.startsWith("/") ? (
                    <a href={r.key} target="_blank" rel="noopener noreferrer">{r.key}</a>
                  ) : (
                    label(dim, r.key)
                  )}
                </span>
                <span className="anBarVal">
                  {nf.format(r.visitors)}
                  <small>{nf.format(r.pageviews)} vues</small>
                </span>
              </li>
            ));
          })()}
        </ol>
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

function SetupGuide() {
  const cfg = analyticsConfig();
  return (
    <section className="admCard anSetup">
      <h2>Brancher les statistiques Vercel</h2>
      <p className="mutedText">
        Le site envoie déjà ses visites à Vercel Web Analytics (sans cookie, espace rédaction exclu). Pour les afficher ici, il
        reste deux réglages à faire une seule fois dans Vercel :
      </p>
      <ol className="anSteps">
        <li>
          <b>Activer Web Analytics</b> : vercel.com → projet <code>keckson-media</code> → onglet <b>Analytics</b> → <b>Enable</b>.
        </li>
        <li>
          <b>Créer un jeton de lecture</b> : vercel.com/account/tokens → <b>Create</b> → nom <code>statistiques-site</code>, scope : l&apos;équipe
          qui contient le projet, expiration : <i>No expiration</i> (ou 1 an) → <b>Create</b>, puis copiez le jeton.
        </li>
        <li>
          <b>L&apos;ajouter au projet</b> : projet → <b>Settings → Environment Variables</b> → Key <code>VERCEL_API_TOKEN</code>, Value : le jeton,
          environnement <i>Production</i> → <b>Save</b>.
        </li>
        <li>
          <b>Redéployer</b> : <b>Deployments → ⋯ → Redeploy</b>. Les chiffres apparaissent ici (les visites sont comptées à partir de l&apos;activation).
        </li>
      </ol>
      <p className="mutedText">
        Projet interrogé : <code>{cfg.projectId}</code>
        {cfg.teamId ? <> · équipe <code>{cfg.teamId}</code></> : null}. En cas d&apos;erreur « projet introuvable », ajoutez aussi la variable
        <code> VERCEL_TEAM_ID</code> (Vercel → Settings de l&apos;équipe → General → Team ID).
      </p>
    </section>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ periode?: string; actualiser?: string }> }) {
  const user = await requireUser();
  if (!user.isOwner) redirect("/admin");
  const { periode, actualiser } = await searchParams;
  const period = (PERIODS.some((p) => p.key === periode) ? periode : "30j") as Period;

  const head = (
    <header className="admHead">
      <div>
        <span className="kickLine">Audience du site · Vercel Web Analytics</span>
        <h1 className="hd">Statistiques</h1>
      </div>
    </header>
  );

  if (!isAnalyticsConfigured()) {
    return (
      <>
        {head}
        <SetupGuide />
      </>
    );
  }

  const report = await getAnalyticsReport(period, actualiser === "1");
  const totals: Metrics | null = report.totals.ok ? report.totals.data : null;
  const prev: Metrics | null = report.previous.ok ? report.previous.data : null;
  const perVisitor = totals && totals.visitors > 0 ? totals.pageviews / totals.visitors : totals ? 0 : null;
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
        <Panel title="Pays" dim="country" section={b.country} />
        <Panel title="Appareils" dim="deviceType" section={b.deviceType} />
        <Panel title="Navigateurs" dim="browserName" section={b.browserName} />
        <Panel title="Systèmes d'exploitation" dim="osName" section={b.osName} />
        <Panel title="Événements personnalisés" dim="event" section={report.events} />
      </div>

      <p className="anFoot mutedText">
        Données Vercel Web Analytics du site en production, sans cookie. L&apos;espace rédaction n&apos;est pas compté. Comparaison avec la
        période précédente de même durée. Les chiffres sont mis en cache 5 minutes.
      </p>
    </>
  );
}
