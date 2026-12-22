import Link from "next/link";
import { can, requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { categoryLabel } from "@/lib/categories";
import { formatDateTimeFr } from "@/lib/dates";
import { StatusPill } from "@/components/admin/StatusPill";

export const metadata = { title: "Articles" };

const FILTERS = [
  { key: "", label: "Tous" },
  { key: "en_attente", label: "À valider" },
  { key: "modif", label: "Modifications" },
  { key: "publie", label: "Publiés" },
  { key: "brouillon", label: "Brouillons" },
  { key: "refuse", label: "À retravailler" },
];

export default async function ArticlesAdmin({ searchParams }: { searchParams: Promise<{ statut?: string; ok?: string }> }) {
  const user = await requireUser();
  const seeAll = can(user, "articles.all");
  const { statut = "", ok } = await searchParams;
  const sql = await db();
  const filter = FILTERS.some((f) => f.key === statut) ? statut : "";
  const rows = await sql<{ id: number; title: string; slug: string; category: string; status: string; author_name: string | null; updated_at: Date; featured: boolean; revision_status: string | null }[]>`
    SELECT a.id, a.title, a.slug, a.category, a.status, a.featured, CASE WHEN u.is_owner AND ${!user.isMainOwner} THEN 'Rédaction Keckson Media' ELSE u.name END AS author_name, a.updated_at, a.revision_status
    FROM articles a LEFT JOIN users u ON u.id = a.author_id
    WHERE TRUE
      ${seeAll ? sql`` : sql`AND a.author_id = ${user.id}`}
      ${filter === "modif" ? sql`AND a.revision_status IS NOT NULL` : filter ? sql`AND a.status = ${filter}` : sql``}
    ORDER BY CASE WHEN a.status = 'en_attente' OR a.revision_status = 'en_attente' THEN 0 ELSE 1 END, a.updated_at DESC
    LIMIT 200
  `;

  return (
    <>
      <header className="admHead">
        <div>
          <span className="kickLine">{seeAll ? "Rédaction" : "Mes contenus"}</span>
          <h1 className="hd">{seeAll ? "Articles" : "Mes articles"}</h1>
        </div>
        <Link className="btn" href="/admin/articles/nouveau">+ Nouvel article</Link>
      </header>
      {ok === "supprime" && <div className="formMsg ok">Article supprimé.</div>}
      <nav className="filterTabs" aria-label="Filtrer par statut">
        {FILTERS.map((f) => (
          <Link key={f.key} href={f.key ? `/admin/articles?statut=${f.key}` : "/admin/articles"} aria-current={filter === f.key ? "page" : undefined}>
            {f.label}
          </Link>
        ))}
      </nav>
      <section className="admCard">
        {rows.length === 0 ? (
          <p className="mutedText">Aucun article dans cette liste.</p>
        ) : (
          <table className="admTable">
            <thead>
              <tr><th>Titre</th><th>Rubrique</th>{seeAll && <th>Auteur</th>}<th>Statut</th><th>Modifié</th></tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>
                    <Link href={`/admin/articles/${a.id}`} className="titleLink">{a.featured ? "★ " : ""}{a.title}</Link>
                    {a.status === "publie" && <Link className="tiny" href={`/articles/${a.slug}`} target="_blank">voir en ligne ↗</Link>}
                  </td>
                  <td>{categoryLabel(a.category)}</td>
                  {seeAll && <td>{a.author_name ?? "—"}</td>}
                  <td><StatusPill status={a.status} />{a.revision_status && <> <span className={`pill s-${a.revision_status === "refuse" ? "refuse" : "en_attente"}`}>{a.revision_status === "en_attente" ? "Modif. à valider" : a.revision_status === "refuse" ? "Modif. à revoir" : "Modif. en cours"}</span></>}</td>
                  <td className="nowrap">{formatDateTimeFr(a.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
