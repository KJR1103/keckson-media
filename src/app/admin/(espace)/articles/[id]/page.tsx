import Link from "next/link";
import { notFound } from "next/navigation";
import ArticleEditor from "@/components/admin/ArticleEditor";
import { ConfirmButton } from "@/components/admin/AdminForms";
import { StatusPill } from "@/components/admin/StatusPill";
import { cancelRevision, deleteArticle, reviewArticle } from "../../../actions";
import { categoryLabel } from "@/lib/categories";
import { can, requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { isDirectUploadAvailable, isStorageAvailable, storageProblem } from "@/lib/server/storage";
import { getChannelVideos } from "@/lib/youtube";
import { formatDateTimeFr } from "@/lib/dates";

export const metadata = { title: "Modifier l'article" };

const OK_MESSAGES: Record<string, string> = {
  publie: "Article publié sur le site ✅",
  en_attente: "Article envoyé à l'administrateur pour validation.",
  brouillon: "Brouillon enregistré.",
  publier: "Article validé et publié ✅ — le rédacteur a été prévenu par e-mail.",
  refuser: "Article renvoyé au rédacteur avec votre commentaire.",
  depublier: "Article retiré du site (repassé en brouillon).",
  appliquer: "Modification appliquée : l'article en ligne est à jour ✅ — l'auteur a été prévenu.",
  refuser_modif: "Modification renvoyée avec votre commentaire. La version en ligne n'a pas changé.",
  annuler_modif: "Modification abandonnée. L'article en ligne n'a pas changé.",
};

interface Revision {
  title: string;
  excerpt: string;
  category: string;
  content: string;
  cover_url: string | null;
  video_url: string | null;
}

const FIELD_LABELS: Record<keyof Revision, string> = {
  title: "Titre",
  excerpt: "Chapô",
  category: "Rubrique",
  content: "Contenu",
  cover_url: "Image de couverture",
  video_url: "Vidéo",
};

export default async function EditArticle({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const { ok } = await searchParams;
  const sql = await db();
  const [article] = await sql<{
    id: number; slug: string; title: string; excerpt: string; content: string; category: string; cover_url: string | null;
    video_url: string | null; featured: boolean; status: string; author_id: number | null; author_name: string | null;
    review_note: string | null; reviewer_name: string | null; created_at: Date; submitted_at: Date | null; published_at: Date | null;
    revision: Revision | null; revision_status: string | null; revision_at: Date | null; revision_note: string | null; reviser_name: string | null;
  }[]>`
    SELECT a.*,
      CASE WHEN u.is_owner AND ${!user.isMainOwner} THEN 'Rédaction Keckson Media' ELSE u.name END AS author_name,
      CASE WHEN r.is_owner AND ${!user.isMainOwner} THEN 'Keckson Media' ELSE r.name END AS reviewer_name,
      CASE WHEN v.is_owner AND ${!user.isMainOwner} THEN 'Rédaction Keckson Media' ELSE v.name END AS reviser_name
    FROM articles a LEFT JOIN users u ON u.id = a.author_id LEFT JOIN users r ON r.id = a.reviewer_id
      LEFT JOIN users v ON v.id = a.revision_by
    WHERE a.id = ${Number(id) || 0}
  `;
  if (!article) notFound();
  const canPublish = can(user, "articles.publish");
  if (!can(user, "articles.all") && article.author_id !== user.id) notFound();

  const isPublished = article.status === "publie";
  const rev = isPublished ? article.revision : null;
  const revPending = rev && article.revision_status === "en_attente";
  // Le rédacteur reprend toujours sa modification en cours ; l'administrateur voit la version proposée quand elle attend sa validation.
  const showRevision = rev && (!canPublish || revPending);
  const shown = showRevision ? rev : article;
  const changed = rev ? (Object.keys(FIELD_LABELS) as (keyof Revision)[]).filter((k) => (rev[k] ?? "") !== (article[k] ?? "")) : [];
  const readOnly = false;
  const videos = (await getChannelVideos()) ?? [];
  const advanced = canPublish && can(user, "articles.all")
    ? {
        authors: await sql<{ id: number; name: string }[]>`SELECT id, CASE WHEN is_owner AND ${!user.isMainOwner} THEN 'Rédaction Keckson Media' ELSE name END AS name FROM users WHERE active OR id = ${article.author_id} ORDER BY name`,
        slug: article.slug,
        authorId: article.author_id,
        publishedAt: article.published_at ? article.published_at.toISOString().slice(0, 16) : "",
      }
    : undefined;
  const canDelete = (canPublish && (article.author_id === user.id || can(user, "articles.all"))) || (article.author_id === user.id && article.status !== "publie");

  return (
    <>
      <header className="admHead">
        <div>
          <span className="kickLine">
            <StatusPill status={article.status} /> · par {article.author_name ?? "—"} · créé le {formatDateTimeFr(article.created_at)}
          </span>
          <h1 className="hd">{article.title}</h1>
        </div>
        {article.status === "publie" && <Link className="btn ghost" href={`/articles/${article.slug}`} target="_blank">Voir en ligne ↗</Link>}
      </header>

      {ok && OK_MESSAGES[ok] && <div className="formMsg ok">{OK_MESSAGES[ok]}</div>}

      {article.status === "refuse" && article.review_note && (
        <div className="reviewNote">
          <b>Commentaire de {article.reviewer_name ?? "l'administrateur"} :</b>
          <p>{article.review_note}</p>
          {!canPublish && <small>Corrigez l&apos;article puis cliquez sur « Soumettre à validation ».</small>}
        </div>
      )}

      {canPublish && article.status === "en_attente" && (
        <section className="reviewBox">
          <div>
            <h2>Validation</h2>
            <p>Soumis par <b>{article.author_name}</b> le {formatDateTimeFr(article.submitted_at)}. Relisez l&apos;article (onglet « Aperçu »), puis décidez.</p>
          </div>
          <form action={reviewArticle} className="reviewForm">
            <input type="hidden" name="id" value={article.id} />
            <textarea name="note" rows={2} placeholder="Commentaire pour le rédacteur (obligatoire en cas de renvoi)" />
            <div className="row2">
              <button className="btn" name="decision" value="publier" type="submit">✓ Valider et publier</button>
              <button className="btn ghost warn" name="decision" value="refuser" type="submit">↩ Renvoyer pour corrections</button>
            </div>
          </form>
        </section>
      )}

      {canPublish && revPending && (
        <section className="reviewBox">
          <div>
            <h2>Modification à valider</h2>
            <p>
              <b>{article.reviser_name ?? "Un rédacteur"}</b> propose une modification le {formatDateTimeFr(article.revision_at)}.
              La version actuelle reste en ligne tant que vous n&apos;avez pas validé. L&apos;éditeur ci-dessous affiche la <b>version proposée</b>.
            </p>
            <p className="mutedText">Changements : {changed.length ? changed.map((k) => FIELD_LABELS[k]).join(", ") : "aucun"}
              {changed.includes("category") && rev && <> (rubrique : {categoryLabel(article.category)} → {categoryLabel(rev.category)})</>}</p>
          </div>
          <form action={reviewArticle} className="reviewForm">
            <input type="hidden" name="id" value={article.id} />
            <textarea name="note" rows={2} placeholder="Commentaire pour le rédacteur (obligatoire en cas de renvoi)" />
            <div className="row2">
              <button className="btn" name="decision" value="appliquer" type="submit">✓ Appliquer la modification</button>
              <button className="btn ghost warn" name="decision" value="refuser_modif" type="submit">↩ Renvoyer pour corrections</button>
            </div>
          </form>
        </section>
      )}

      {!canPublish && isPublished && (
        <div className={`formMsg ${article.revision_status === "refuse" ? "ko" : "ok"}`}>
          {!rev && <>Cet article est en ligne. Vous pouvez le modifier : vos changements seront envoyés à un administrateur et la version actuelle restera visible jusqu&apos;à validation.</>}
          {rev && article.revision_status === "brouillon" && <>Modification en cours (brouillon, non visible sur le site). Cliquez sur « Soumettre la modification » quand elle est prête.</>}
          {revPending && <>Votre modification du {formatDateTimeFr(article.revision_at)} attend la validation d&apos;un administrateur. La version actuelle reste en ligne.</>}
          {rev && article.revision_status === "refuse" && <>Modification à retravailler — commentaire de l&apos;administrateur : « {article.revision_note} »</>}
        </div>
      )}

      <ArticleEditor
        article={{
          id: article.id,
          title: shown.title,
          excerpt: shown.excerpt,
          content: shown.content,
          category: shown.category,
          cover_url: shown.cover_url,
          video_url: shown.video_url,
          featured: article.featured,
          status: article.status,
        }}
        role={canPublish ? "admin" : "redacteur"}
        channelVideos={videos.slice(0, 50).map((v) => ({ id: v.id, title: v.title }))}
        blobEnabled={isDirectUploadAvailable()}
        storageHelp={storageProblem()}
        storageAvailable={isStorageAvailable()}
        readOnly={readOnly}
        advanced={advanced}
      />

      <div className="dangerZone">
        {rev && (
          <form action={cancelRevision}>
            <input type="hidden" name="id" value={article.id} />
            <ConfirmButton label="Abandonner la modification" message="Abandonner cette modification ? L'article en ligne ne change pas." className="linkBtn" />
          </form>
        )}
        {canPublish && article.status === "publie" && (
          <form action={reviewArticle}>
            <input type="hidden" name="id" value={article.id} />
            <input type="hidden" name="decision" value="depublier" />
            <ConfirmButton label="Retirer du site" message="Retirer cet article du site ? Il repassera en brouillon." className="linkBtn" />
          </form>
        )}
        {canDelete && (
          <form action={deleteArticle}>
            <input type="hidden" name="id" value={article.id} />
            <ConfirmButton label="Supprimer l'article" message="Supprimer définitivement cet article ?" />
          </form>
        )}
      </div>
    </>
  );
}
