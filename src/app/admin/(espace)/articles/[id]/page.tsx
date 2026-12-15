import Link from "next/link";
import { notFound } from "next/navigation";
import ArticleEditor from "@/components/admin/ArticleEditor";
import { ConfirmButton } from "@/components/admin/AdminForms";
import { StatusPill } from "@/components/admin/StatusPill";
import { deleteArticle, reviewArticle } from "../../../actions";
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
  }[]>`
    SELECT a.*, u.name AS author_name, r.name AS reviewer_name
    FROM articles a LEFT JOIN users u ON u.id = a.author_id LEFT JOIN users r ON r.id = a.reviewer_id
    WHERE a.id = ${Number(id) || 0}
  `;
  if (!article) notFound();
  const canPublish = can(user, "articles.publish");
  if (!can(user, "articles.all") && article.author_id !== user.id) notFound();

  const readOnly = !canPublish && article.status === "publie";
  const videos = (await getChannelVideos()) ?? [];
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

      {readOnly && <div className="formMsg ok">Cet article est publié. Pour le modifier, contactez un administrateur.</div>}

      <ArticleEditor
        article={{
          id: article.id,
          title: article.title,
          excerpt: article.excerpt,
          content: article.content,
          category: article.category,
          cover_url: article.cover_url,
          video_url: article.video_url,
          featured: article.featured,
          status: article.status,
        }}
        role={canPublish ? "admin" : "redacteur"}
        channelVideos={videos.slice(0, 50).map((v) => ({ id: v.id, title: v.title }))}
        blobEnabled={isDirectUploadAvailable()}
        storageHelp={storageProblem()}
        storageAvailable={isStorageAvailable()}
        readOnly={readOnly}
      />

      <div className="dangerZone">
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
