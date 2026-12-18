import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/server/auth";

export const metadata = { title: "Audience et statistiques" };
export const dynamic = "force-dynamic";

type VisitCount = { pageviews?: number; visitors?: number; data?: { pageviews?: number; visitors?: number } };
type PageRow = { requestPath?: string; pageviews?: number; visitors?: number };
type Aggregate = { data?: PageRow[] };

const PROJECT_ID = "prj_1aAI9BUkGtQ8wnb1DB2DSxuVGkUW";
const TEAM_ID = "team_SPSrJI7wfIlhaUVHEKedurVj";
const API_BASE = "https://api.vercel.com/v1/query/web-analytics/visits";

function dateDaysAgo(days: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString();
}

function formatNumber(value: number | undefined) {
  return new Intl.NumberFormat("fr-FR").format(Number.isFinite(value) ? Number(value) : 0);
}

async function queryVercel<T>(endpoint: string, token: string, params: Record<string, string>): Promise<T> {
  const url = new URL(`${API_BASE}/${endpoint}`);
  url.searchParams.set("projectId", PROJECT_ID);
  url.searchParams.set("teamId", TEAM_ID);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    // Do not expose provider response details or credentials in the admin UI.
    throw new Error(`Vercel Analytics API returned ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export default async function AnalyticsAdminPage() {
  const user = await requireUser();
  if (!user.isOwner) redirect("/admin");

  const token = process.env.VERCEL_ANALYTICS_TOKEN || process.env.VERCEL_TOKEN;
  const since7d = dateDaysAgo(7);
  const since30d = dateDaysAgo(30);
  const until = new Date().toISOString();

  let stats7d: VisitCount["data"] | null = null;
  let stats30d: VisitCount["data"] | null = null;
  let topPages: PageRow[] = [];
  let error = "";

  if (token) {
    try {
      const [week, month, pages] = await Promise.all([
        queryVercel<VisitCount>("count", token, { since: since7d, until }),
        queryVercel<VisitCount>("count", token, { since: since30d, until }),
        queryVercel<Aggregate>("aggregate", token, {
          since: since7d,
          until,
          by: "requestPath",
          limit: "8",
        }),
      ]);
      stats7d = week.data ?? null;
      stats30d = month.data ?? null;
      topPages = (pages.data ?? []).filter((row) => row.requestPath && !row.requestPath.startsWith("/admin") && !row.requestPath.startsWith("/api"));
      topPages.sort((a, b) => (b.pageviews ?? 0) - (a.pageviews ?? 0));
    } catch (cause) {
      console.error("[admin-analytics] Unable to load Vercel Web Analytics", cause);
      error = "Les données n'ont pas pu être récupérées. Vérifiez le jeton Vercel, les autorisations et la configuration du projet.";
    }
  }

  return (
    <>
      <header className="admHead">
        <div>
          <span className="kickLine">Mesure de l'audience</span>
          <h1 className="hd">Audience & statistiques</h1>
          <p className="mutedText">Données réelles de Vercel Web Analytics, actualisées à chaque chargement.</p>
        </div>
        <a className="btn" href="https://vercel.com/dashboard" target="_blank" rel="noreferrer">Ouvrir Vercel ↗</a>
      </header>

      {!token ? (
        <section className="admCard">
          <div className="cardHead"><h2>Connexion aux statistiques</h2><span className="pill">Configuration requise</span></div>
          <p className="mutedText">Pour afficher les chiffres directement ici, ajoutez un jeton d'accès Vercel en variable d'environnement du projet.</p>
          <ol className="checks">
            <li>Dans Vercel, créez un Access Token avec accès en lecture au projet Keckson Media.</li>
            <li>Dans Settings → Environment Variables, ajoutez <code>VERCEL_ANALYTICS_TOKEN</code> avec ce jeton pour l'environnement Production (et Preview si nécessaire).</li>
            <li>Redéployez le site pour charger la variable côté serveur.</li>
          </ol>
          <p className="mutedText">Le jeton est utilisé uniquement côté serveur. Il n'est jamais envoyé au navigateur ni affiché dans cette page. Ne le placez jamais dans une variable commençant par NEXT_PUBLIC_.</p>
          <p><a className="btn" href="https://vercel.com/account/tokens" target="_blank" rel="noreferrer">Créer un Access Token Vercel ↗</a></p>
        </section>
      ) : error ? (
        <section className="admCard">
          <div className="cardHead"><h2>Statistiques indisponibles</h2><span className="pill">À vérifier</span></div>
          <p className="mutedText">{error}</p>
          <p className="mutedText">Le jeton doit appartenir à un compte ayant accès au projet et autoriser la lecture des données Analytics.</p>
          <a className="btn" href="https://vercel.com/dashboard" target="_blank" rel="noreferrer">Ouvrir Vercel ↗</a>
        </section>
      ) : (
        <>
          <section className="admCard">
            <div className="cardHead">
              <h2>Les 7 derniers jours</h2>
              <span className="pill s-publie">Données réelles</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 16 }}>
              <div style={{ padding: 18, borderRadius: 12, background: "var(--adm-soft, rgba(127,127,127,.08))" }}>
                <p className="mutedText">Personnes / visiteurs uniques</p>
                <strong style={{ display: "block", fontSize: 34, lineHeight: 1.2 }}>{formatNumber(stats7d?.visitors)}</strong>
                <span className="mutedText">Visiteurs mesurés sur 7 jours</span>
              </div>
              <div style={{ padding: 18, borderRadius: 12, background: "var(--adm-soft, rgba(127,127,127,.08))" }}>
                <p className="mutedText">Pages vues</p>
                <strong style={{ display: "block", fontSize: 34, lineHeight: 1.2 }}>{formatNumber(stats7d?.pageviews)}</strong>
                <span className="mutedText">Pages chargées sur 7 jours</span>
              </div>
            </div>
          </section>
          <section className="admCard">
            <div className="cardHead"><h2>Les 30 derniers jours</h2></div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 16 }}>
              <div><p className="mutedText">Visiteurs uniques</p><strong style={{ fontSize: 28 }}>{formatNumber(stats30d?.visitors)}</strong></div>
              <div><p className="mutedText">Pages vues</p><strong style={{ fontSize: 28 }}>{formatNumber(stats30d?.pageviews)}</strong></div>
            </div>
          </section>
          <section className="admCard">
            <div className="cardHead"><h2>Pages les plus consultées · 7 jours</h2></div>
            {topPages.length ? (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                  <thead><tr><th style={{ padding: "10px 8px" }}>Page</th><th style={{ padding: "10px 8px", textAlign: "right" }}>Visiteurs</th><th style={{ padding: "10px 8px", textAlign: "right" }}>Pages vues</th></tr></thead>
                  <tbody>{topPages.map((page) => (
                    <tr key={page.requestPath} style={{ borderTop: "1px solid var(--adm-border, rgba(127,127,127,.2))" }}>
                      <td style={{ padding: "10px 8px", overflowWrap: "anywhere" }}>{page.requestPath}</td>
                      <td style={{ padding: "10px 8px", textAlign: "right" }}>{formatNumber(page.visitors)}</td>
                      <td style={{ padding: "10px 8px", textAlign: "right" }}>{formatNumber(page.pageviews)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <p className="mutedText">Aucune page publique n'est encore remontée sur cette période.</p>}
          </section>
        </>
      )}

      <section className="admCard">
        <div className="cardHead"><h2>À savoir sur les chiffres</h2></div>
        <ul className="checks">
          <li className="ok"><b>Visiteurs uniques</b> — estimation des visiteurs distincts selon la méthode de mesure respectueuse de la vie privée de Vercel.</li>
          <li className="ok"><b>Pages vues</b> — nombre total de chargements de pages suivis ; un même visiteur peut générer plusieurs vues.</li>
          <li className="ok"><b>Actualisation</b> — les chiffres proviennent de l'API officielle Vercel, pas d'un compteur simulé.</li>
        </ul>
        <p className="mutedText">Les visiteurs Vercel sont calculés avec un identifiant anonymisé qui est renouvelé chaque jour ; ce chiffre ne représente donc pas un suivi individuel permanent.</p>
        <p><a className="btn" href="https://vercel.com/dashboard" target="_blank" rel="noreferrer">Consulter le tableau de bord Vercel ↗</a></p>
      </section>
      <p className="mutedText">Les statistiques sont réservées au propriétaire du site. <Link href="/">Retour au site public</Link>.</p>
    </>
  );
}
