import Link from "next/link";
import { can, requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { isMailConfigured } from "@/lib/server/mailer";
import { isBlobConfigured, isDirectUploadAvailable, isStorageAvailable, storageProblem } from "@/lib/server/storage";
import { categoryLabel } from "@/lib/categories";
import { formatDateTimeFr } from "@/lib/dates";
import { StatusPill } from "@/components/admin/StatusPill";

export const metadata = { title: "Tableau de bord" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ refus?: string; bienvenue?: string }> }) {
  const user = await requireUser();
  const { refus, bienvenue } = await searchParams;
  const sql = await db();
  const seeAll = can(user, "articles.all");
  const isAdmin = can(user, "articles.publish");
  const mine = seeAll ? sql`` : sql`WHERE author_id = ${user.id}`;

  const [stats] = await sql<{ publie: number; en_attente: number; brouillon: number; refuse: number }[]>`
    SELECT
      COUNT(*) FILTER (WHERE status = 'publie')::int AS publie,
      COUNT(*) FILTER (WHERE status = 'en_attente')::int AS en_attente,
      COUNT(*) FILTER (WHERE status = 'brouillon')::int AS brouillon,
      COUNT(*) FILTER (WHERE status = 'refuse')::int AS refuse
    FROM articles ${mine}
  `;
  const queue = await sql<{ id: number; title: string; category: string; status: string; author_name: string | null; updated_at: Date }[]>`
    SELECT a.id, a.title, a.category, CASE WHEN a.revision_status = 'en_attente' AND a.status = 'publie' THEN 'modif' ELSE a.status END AS status, CASE WHEN u.is_owner AND ${!user.isMainOwner} THEN 'Rédaction Keckson Media' ELSE u.name END AS author_name, GREATEST(a.updated_at, a.revision_at) AS updated_at
    FROM articles a LEFT JOIN users u ON u.id = a.author_id
    ${isAdmin ? sql`WHERE (a.status = 'en_attente' OR a.revision_status = 'en_attente') ${seeAll ? sql`` : sql`AND a.author_id = ${user.id}`}` : sql`WHERE a.author_id = ${user.id}`}
    ORDER BY a.updated_at DESC LIMIT 8
  `;
  // Articles en ligne, modifiables directement depuis le tableau de bord.
  const online = isAdmin
    ? await sql<{ id: number; title: string; slug: string; category: string; author_name: string | null; published_at: Date | null; revision_status: string | null }[]>`
        SELECT a.id, a.title, a.slug, a.category, CASE WHEN u.is_owner AND ${!user.isMainOwner} THEN 'Rédaction Keckson Media' ELSE u.name END AS author_name, a.published_at, a.revision_status
        FROM articles a LEFT JOIN users u ON u.id = a.author_id
        WHERE a.status = 'publie' ${seeAll ? sql`` : sql`AND a.author_id = ${user.id}`}
        ORDER BY a.published_at DESC NULLS LAST LIMIT 8
      `
    : [];
  const extra = user.permissions.some((p) => p !== "articles.publish" && p !== "articles.all")
    ? (
        await sql<{ talents: number; requests: number; messages: number; team: number }[]>`
          SELECT (SELECT COUNT(*) FROM talents WHERE status = 'nouveau')::int AS talents,
                 (SELECT COUNT(*) FROM partner_requests WHERE status = 'nouveau')::int AS requests,
                 (SELECT COUNT(*) FROM contact_messages WHERE created_at > NOW() - INTERVAL '7 days')::int AS messages,
                 (SELECT COUNT(*) FROM users WHERE active)::int AS team`
      )[0]
    : null;

  const checks = user.isOwner
    ? [
        { ok: true, label: "Base de données reliée" },
        { ok: isMailConfigured(), label: "Envoi des e-mails (formulaires → votre boîte)" },
        {
          ok: isStorageAvailable(),
          label: isStorageAvailable()
            ? isBlobConfigured()
              ? `Stockage photos & vidéos (Vercel Blob${isDirectUploadAvailable() ? ", vidéos lourdes acceptées" : ", 4 Mo max par fichier"})`
              : "Stockage photos & vidéos (local, développement)"
            : `Stockage photos & vidéos — ${storageProblem()}`,
        },
        { ok: Boolean(process.env.YOUTUBE_API_KEY), label: "API YouTube" },
      ]
    : [];

  return (
    <>
      <header className="admHead">
        <div>
          <span className="kickLine">Bonjour {user.name.split(" ")[0]} 👋</span>
          <h1 className="hd">Tableau de bord</h1>
        </div>
        <Link className="btn" href="/admin/articles/nouveau">+ Rédiger un article</Link>
      </header>
      {refus && <div className="formMsg ko">Vous n&apos;avez pas la permission d&apos;accéder à cette section. Demandez-la à un administrateur.</div>}
      {bienvenue && <div className="formMsg ok">Votre compte est activé. Bienvenue dans l&apos;espace rédaction !</div>}

      <div className="statGrid">
        <Link href="/admin/articles?statut=publie" className="stat" style={{ "--c": "#18bda5" } as React.CSSProperties}><b>{stats.publie}</b><span>Publiés</span></Link>
        <Link href="/admin/articles?statut=en_attente" className="stat" style={{ "--c": "#f2b134" } as React.CSSProperties}><b>{stats.en_attente}</b><span>En attente de validation</span></Link>
        <Link href="/admin/articles?statut=brouillon" className="stat" style={{ "--c": "#a7b4c5" } as React.CSSProperties}><b>{stats.brouillon}</b><span>Brouillons</span></Link>
        <Link href="/admin/articles?statut=refuse" className="stat" style={{ "--c": "#f87171" } as React.CSSProperties}><b>{stats.refuse}</b><span>À retravailler</span></Link>
      </div>

      <section className="admCard">
        <div className="cardHead">
          <h2>{isAdmin ? "Articles à valider" : "Mes derniers articles"}</h2>
          <Link className="more" href={isAdmin ? "/admin/articles?statut=en_attente" : "/admin/articles"}>Tout voir →</Link>
        </div>
        {queue.length === 0 ? (
          <p className="mutedText">{isAdmin ? "Aucun article en attente. 🎉" : "Vous n'avez pas encore d'article. Lancez-vous !"}</p>
        ) : (
          <ul className="rowList">
            {queue.map((a) => (
              <li key={a.id}>
                <Link href={`/admin/articles/${a.id}`}>
                  <b>{a.title}</b>
                  <small>{categoryLabel(a.category)} · {a.author_name ?? "—"} · {formatDateTimeFr(a.updated_at)}</small>
                </Link>
                <StatusPill status={a.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {isAdmin && (
        <section className="admCard">
          <div className="cardHead">
            <h2>Articles en ligne</h2>
            <Link className="more" href="/admin/articles?statut=publie">Tous les articles publiés →</Link>
          </div>
          {online.length === 0 ? (
            <p className="mutedText">Aucun article publié pour l&apos;instant.</p>
          ) : (
            <ul className="rowList">
              {online.map((a) => (
                <li key={a.id}>
                  <Link href={`/admin/articles/${a.id}`}>
                    <b>{a.title}</b>
                    <small>{categoryLabel(a.category)} · {a.author_name ?? "—"} · publié le {formatDateTimeFr(a.published_at)}</small>
                  </Link>
                  <div className="btnRow">
                    {a.revision_status === "en_attente" && <StatusPill status="modif" />}
                    <Link className="btn small" href={`/admin/articles/${a.id}`}>✎ Modifier</Link>
                    <Link className="linkBtn" href={`/articles/${a.slug}`} target="_blank">Voir ↗</Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {extra && (
        <div className="statGrid small">
          {can(user, "talents") && <Link href="/admin/talents" className="stat"><b>{extra.talents}</b><span>Nouvelles candidatures talents</span></Link>}
          {can(user, "partners") && <Link href="/admin/partenaires" className="stat"><b>{extra.requests}</b><span>Demandes de partenariat</span></Link>}
          {can(user, "messages") && <Link href="/admin/messages" className="stat"><b>{extra.messages}</b><span>Messages (7 jours)</span></Link>}
          {can(user, "team") && <Link href="/admin/utilisateurs" className="stat"><b>{extra.team}</b><span>Membres de l&apos;équipe</span></Link>}
        </div>
      )}

      {checks.length > 0 && (
        <section className="admCard">
          <div className="cardHead"><h2>État de la configuration</h2></div>
          <ul className="checks">
            {checks.map((c) => (
              <li key={c.label} className={c.ok ? "ok" : "ko"}>{c.ok ? "✓" : "!"} {c.label}{c.ok || c.label.includes("—") ? "" : " — à configurer"}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
