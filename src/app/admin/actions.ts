"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/server/db";
import {
  can,
  checkLogin,
  clearSessionCookie,
  consumeTokenAndSetPassword,
  createUserToken,
  hashPassword,
  passwordProblem,
  requireUser,
  revokeSessions,
  startSession,
  verifyPassword,
  type SessionUser,
} from "@/lib/server/auth";
import { isPermission, ROLE_DEFAULTS, type Permission } from "@/lib/permissions";
import { sendMail, sendMailResult, teamInboxes } from "@/lib/server/mailer";
import { renderEmail, INLINE_BASE } from "@/lib/server/email-template";
import { saveUpload, IMAGE_TYPES } from "@/lib/server/storage";
import { EMAIL_RE, field, normalizeUrl, rateLimited } from "@/lib/server/form-guard";
import { getCategory } from "@/lib/categories";
import { slugify, youtubeIdFromUrl, isSafeUrl } from "@/lib/content";
import type { FormState } from "@/lib/form-state";
import { SITE_URL } from "@/lib/seo";

/** Nom montré aux autres membres : le propriétaire principal apparaît comme « L'équipe Keckson Media ». */
function publicName(user: SessionUser) {
  return user.isMainOwner ? "L'équipe Keckson Media" : user.name;
}

function refreshPublic() {
  revalidatePath("/", "layout");
}

/* ------------------------------------------------------------------ */
/* Connexion                                                           */
/* ------------------------------------------------------------------ */

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  if (await rateLimited("login", 10, 15 * 60_000)) {
    return { ok: false, message: "Trop de tentatives. Patientez 15 minutes." };
  }
  const email = field(formData, "email", 200);
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { ok: false, message: "Saisissez votre e-mail et votre mot de passe." };
  let result: Awaited<ReturnType<typeof checkLogin>>;
  try {
    result = await checkLogin(email, password);
  } catch (error) {
    console.error("[auth]", error);
    return { ok: false, message: "Base de données indisponible. Vérifiez la configuration (DATABASE_URL)." };
  }
  if (!("user" in result)) {
    console.warn(`[connexion] échec (${result.failure}) pour un compte @${email.split("@")[1] ?? "?"}`);
    if (result.failure === "inactive") {
      return { ok: false, message: "Ce compte est désactivé. Demandez à un administrateur de le réactiver." };
    }
    if (result.failure === "not_activated" && result.userId) {
      // Compte invité qui n'a jamais choisi son mot de passe : on renvoie le lien d'activation.
      const { mailed } = await sendAccessLink(
        { id: result.userId, name: result.name ?? "", email: email.trim().toLowerCase(), role: result.role ?? "redacteur" },
        "invitation"
      );
      return {
        ok: false,
        message: mailed
          ? "Ce compte n'est pas encore activé : aucun mot de passe n'a été choisi. Un nouveau lien d'activation vient d'être envoyé à votre e-mail (pensez aux spams)."
          : "Ce compte n'est pas encore activé : aucun mot de passe n'a été choisi. Demandez à un administrateur de vous renvoyer l'invitation.",
      };
    }
    return {
      ok: false,
      message: "E-mail ou mot de passe incorrect. Vérifiez le verrouillage majuscules et le mot de passe enregistré par votre navigateur, ou cliquez sur « Mot de passe oublié ? ».",
    };
  }
  const user = result.user;
  await startSession(user.id);
  redirect("/admin");
}

export async function logout() {
  await clearSessionCookie();
  redirect("/admin/connexion");
}

/* ------------------------------------------------------------------ */
/* Articles                                                            */
/* ------------------------------------------------------------------ */

async function uniqueSlug(base: string, ignoreId?: number) {
  const sql = await db();
  let slug = slugify(base);
  for (let i = 2; i < 50; i++) {
    const rows = await sql`SELECT id FROM articles WHERE slug = ${slug} ${ignoreId ? sql`AND id <> ${ignoreId}` : sql``} LIMIT 1`;
    if (rows.length === 0) return slug;
    slug = `${slugify(base)}-${i}`;
  }
  return `${slugify(base)}-${Date.now()}`;
}

async function notifyReviewers(articleId: number, title: string, author: SessionUser, category: string, isRevision = false) {
  const sql = await db();
  const admins = await sql<{ email: string }[]>`
    SELECT email FROM users
    WHERE active = TRUE AND password_hash IS NOT NULL
      AND (is_owner OR co_owner OR 'articles.publish' = ANY(COALESCE(permissions, CASE WHEN role = 'admin' THEN ARRAY['articles.publish'] ELSE ARRAY[]::text[] END)))
  `;
  const to = [...new Set([...(await teamInboxes()), ...admins.map((a) => a.email.toLowerCase())].filter(Boolean))];
  const { html, text } = renderEmail({
    preheader: isRevision ? `${author.name} propose une modification de « ${title} »` : `${author.name} a soumis « ${title} »`,
    badge: isRevision ? "Modification à valider" : "Article à valider",
    title,
    intro: isRevision
      ? `${author.name} propose une modification d'un article déjà publié. La version en ligne reste visible tant que vous n'avez pas validé.`
      : `${author.name} vient de soumettre un article. Relisez-le puis publiez-le ou renvoyez-le avec un commentaire.`,
    icon: "article",
    sections: [
      {
        heading: "Détails",
        rows: [
          { label: "Rédacteur", value: `${author.name} (${author.email})` },
          { label: "Rubrique", value: getCategory(category)?.label ?? category },
        ],
      },
    ],
    cta: { label: "Relire et valider", url: `${SITE_URL}/admin/articles/${articleId}` },
  });
  await sendMail({ to, subject: `📝 ${isRevision ? "Modification à valider" : "À valider"} — ${title}`, html, text, inline: [...INLINE_BASE, "article"] });
}

export async function saveArticle(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const sql = await db();

  const id = Number(formData.get("id")) || 0;
  const intent = field(formData, "intent", 20) as "draft" | "submit" | "publish";
  const title = field(formData, "title", 200);
  const excerpt = field(formData, "excerpt", 400);
  const category = field(formData, "category", 40);
  const content = String(formData.get("content") ?? "").slice(0, 60000);
  const coverRaw = field(formData, "cover_url", 600);
  const videoRaw = field(formData, "video_url", 600);
  const canPublish = can(user, "articles.publish");
  const canAll = can(user, "articles.all");
  const featured = canPublish && formData.get("featured") === "on";

  const errors: Record<string, string> = {};
  if (title.length < 5) errors.title = "Le titre doit contenir au moins 5 caractères.";
  if (!getCategory(category)) errors.category = "Choisissez une rubrique.";
  if (intent !== "draft") {
    if (excerpt.length < 20) errors.excerpt = "Le chapô doit contenir au moins 20 caractères.";
    if (content.trim().length < 80) errors.content = "Le contenu est trop court pour être publié.";
    if (!coverRaw && !videoRaw) errors.cover_url = "Ajoutez une image de couverture ou une vidéo.";
  }
  if (coverRaw && !isSafeUrl(coverRaw)) errors.cover_url = "URL d'image invalide (https:// requis).";
  if (videoRaw && !isSafeUrl(videoRaw)) errors.video_url = "URL de vidéo invalide (https:// requis).";
  if (Object.keys(errors).length) return { ok: false, message: "Vérifiez les champs signalés.", errors };

  const youtubeId = videoRaw ? youtubeIdFromUrl(videoRaw) : null;

  // Réglages avancés (auteur, date de publication, adresse) : réservés à qui publie et gère tous les articles.
  const advanced = canPublish && canAll && formData.get("advanced") === "1";
  let customSlug: string | null = null;
  let customAuthor: number | null = null;
  let customDate: Date | null = null;
  if (advanced) {
    const slugInput = field(formData, "slug", 120);
    if (slugInput) {
      customSlug = slugify(slugInput);
      const taken = await sql`SELECT 1 FROM articles WHERE slug = ${customSlug} ${id ? sql`AND id <> ${id}` : sql``} LIMIT 1`;
      if (taken.length) return { ok: false, message: "Cette adresse est déjà utilisée par un autre article.", errors: { slug: "Adresse déjà utilisée." } };
    }
    const authorInput = Number(formData.get("author_id")) || 0;
    if (authorInput) {
      const [author] = await sql`SELECT 1 FROM users WHERE id = ${authorInput} LIMIT 1`;
      if (!author) return { ok: false, message: "Auteur introuvable.", errors: { author_id: "Auteur introuvable." } };
      customAuthor = authorInput;
    }
    const dateInput = field(formData, "published_at", 30);
    if (dateInput) {
      // Saisie « AAAA-MM-JJTHH:MM » à l'heure de Conakry (UTC+0).
      const parsed = new Date(`${dateInput.length === 16 ? `${dateInput}:00` : dateInput}Z`);
      if (Number.isNaN(parsed.getTime())) return { ok: false, message: "Date de publication invalide.", errors: { published_at: "Date invalide." } };
      customDate = parsed;
    }
  }

  let existing: { id: number; author_id: number | null; status: string; slug: string; published_at: Date | null } | undefined;
  if (id) {
    [existing] = await sql<{ id: number; author_id: number | null; status: string; slug: string; published_at: Date | null }[]>`
      SELECT id, author_id, status, slug, published_at FROM articles WHERE id = ${id}
    `;
    if (!existing) return { ok: false, message: "Article introuvable." };
    if (existing.author_id !== user.id && !canAll) return { ok: false, message: "Vous ne pouvez modifier que vos propres articles." };
  }

  // Article déjà en ligne modifié par quelqu'un qui ne peut pas publier :
  // la modification est enregistrée à part et la version publiée reste visible jusqu'à validation.
  if (existing && existing.status === "publie" && !canPublish) {
    if (intent === "publish") return { ok: false, message: "Vous n'avez pas la permission de publier." };
    const submitted = intent === "submit";
    const revision = { title, excerpt, category, content, cover_url: coverRaw || null, video_url: videoRaw || null };
    const [prev] = await sql<{ revision_status: string | null }[]>`SELECT revision_status FROM articles WHERE id = ${id}`;
    await sql`
      UPDATE articles SET revision = ${sql.json(revision)}, revision_status = ${submitted ? "en_attente" : "brouillon"},
        revision_by = ${user.id}, revision_at = NOW(), revision_note = ${submitted ? null : sql`revision_note`}
      WHERE id = ${id}
    `;
    if (submitted && prev?.revision_status !== "en_attente") await notifyReviewers(id, title, user, category, true);
    revalidatePath("/admin", "layout");
    return {
      ok: true,
      stamp: Date.now(),
      message: submitted
        ? "Modification envoyée pour validation. La version actuelle reste en ligne jusque-là."
        : "Modification enregistrée en brouillon (pas encore visible sur le site).",
    };
  }

  let status: string;
  if (intent === "publish") {
    if (!canPublish) return { ok: false, message: "Vous n'avez pas la permission de publier." };
    status = "publie";
  } else if (intent === "submit") {
    status = canPublish && existing?.status === "publie" ? "publie" : "en_attente";
  } else {
    status = existing?.status === "publie" && canPublish ? "publie" : "brouillon";
  }

  const slug = customSlug ?? existing?.slug ?? (await uniqueSlug(title));
  const publishedAt = status === "publie" ? customDate ?? existing?.published_at ?? new Date() : null;
  const slugChanged = Boolean(existing && customSlug && customSlug !== existing.slug);

  let articleId = id;
  if (existing) {
    await sql`
      UPDATE articles SET title = ${title}, excerpt = ${excerpt}, category = ${category}, content = ${content},
        cover_url = ${coverRaw || null}, video_url = ${videoRaw || null}, youtube_id = ${youtubeId},
        featured = ${canPublish ? featured : sql`featured`},
        status = ${status}, published_at = ${publishedAt}, updated_at = NOW(),
        submitted_at = ${status === "en_attente" && existing.status !== "en_attente" ? new Date() : sql`submitted_at`},
        reviewer_id = ${intent === "publish" ? user.id : sql`reviewer_id`},
        review_note = ${status === "en_attente" || status === "publie" ? null : sql`review_note`},
        revision = ${status === "publie" ? null : sql`revision`},
        revision_status = ${status === "publie" ? null : sql`revision_status`},
        slug = ${slug},
        old_slugs = ${slugChanged ? sql`array_append(array_remove(old_slugs, ${slug}), ${existing!.slug})` : sql`old_slugs`},
        author_id = ${customAuthor ?? sql`author_id`}
      WHERE id = ${id}
    `;
  } else {
    const [row] = await sql<{ id: number }[]>`
      INSERT INTO articles (slug, title, excerpt, content, category, cover_url, video_url, youtube_id, status, featured,
        author_id, reviewer_id, submitted_at, published_at)
      VALUES (${slug}, ${title}, ${excerpt}, ${content}, ${category}, ${coverRaw || null}, ${videoRaw || null}, ${youtubeId},
        ${status}, ${featured}, ${customAuthor ?? user.id}, ${intent === "publish" ? user.id : null},
        ${status === "en_attente" ? new Date() : null}, ${publishedAt})
      RETURNING id
    `;
    articleId = row.id;
  }

  if (status === "en_attente" && existing?.status !== "en_attente") {
    await notifyReviewers(articleId, title, user, category);
  }
  if (slugChanged) {
    // L'ancienne adresse ne doit plus être revendiquée par un autre article.
    await sql`UPDATE articles SET old_slugs = array_remove(old_slugs, ${slug}) WHERE id <> ${articleId}`;
  }
  if (status === "publie" || existing?.status === "publie") refreshPublic();
  revalidatePath("/admin", "layout");

  const messages: Record<string, string> = {
    publie: "Article publié sur le site ✅",
    en_attente: "Article envoyé à l'administrateur pour validation.",
    brouillon: "Brouillon enregistré.",
  };
  if (!id) redirect(`/admin/articles/${articleId}?ok=${status}`);
  const message = status === "publie" && existing?.status === "publie" ? "Article mis à jour en ligne ✅" : messages[status] ?? "Enregistré.";
  return { ok: true, message, stamp: Date.now() };
}

export async function reviewArticle(formData: FormData) {
  const admin = await requireUser("articles.publish");
  const sql = await db();
  const id = Number(formData.get("id"));
  const decision = field(formData, "decision", 20);
  const note = field(formData, "note", 2000);

  const [article] = await sql<{ title: string; slug: string; author_email: string | null; author_name: string | null; published_at: Date | null }[]>`
    SELECT a.title, a.slug, a.published_at, u.email AS author_email, u.name AS author_name
    FROM articles a LEFT JOIN users u ON u.id = a.author_id WHERE a.id = ${id}
  `;
  if (!article) redirect("/admin/articles");

  if (decision === "appliquer" || decision === "refuser_modif") {
    await reviewRevision(admin, id, decision === "appliquer", note);
    return;
  }

  if (decision === "publier") {
    await sql`UPDATE articles SET status = 'publie', reviewer_id = ${admin.id}, review_note = NULL,
      published_at = COALESCE(published_at, NOW()), updated_at = NOW() WHERE id = ${id}`;
  } else if (decision === "refuser") {
    await sql`UPDATE articles SET status = 'refuse', reviewer_id = ${admin.id}, review_note = ${note || "À retravailler."},
      updated_at = NOW() WHERE id = ${id}`;
  } else if (decision === "depublier") {
    await sql`UPDATE articles SET status = 'brouillon', updated_at = NOW() WHERE id = ${id}`;
  }

  if (article.author_email && (decision === "publier" || decision === "refuser")) {
    const published = decision === "publier";
    const { html, text } = renderEmail({
      preheader: published ? `« ${article.title} » est en ligne` : `« ${article.title} » est à retravailler`,
      badge: published ? "Article publié" : "Article à retravailler",
      title: article.title,
      intro: published
        ? `Bonne nouvelle ${article.author_name ?? ""} : votre article a été validé et publié sur le site.`
        : `${publicName(admin)} a relu votre article et vous demande quelques modifications avant publication.`,
      icon: published ? "check" : "article",
      accent: published ? "#18bda5" : "#f2b134",
      sections: note ? [{ heading: "Commentaire de l'administrateur", rows: [{ label: "Note", value: note, long: true }] }] : [],
      cta: published
        ? { label: "Voir l'article en ligne", url: `${SITE_URL}/articles/${article.slug}` }
        : { label: "Modifier l'article", url: `${SITE_URL}/admin/articles/${id}` },
    });
    await sendMail({
      to: article.author_email,
      subject: published ? `✅ Publié — ${article.title}` : `✏️ À retravailler — ${article.title}`,
      html,
      text,
      inline: [...INLINE_BASE, published ? "check" : "article"],
    });
  }

  refreshPublic();
  revalidatePath("/admin", "layout");
  redirect(`/admin/articles/${id}?ok=${decision}`);
}

interface Revision {
  title: string;
  excerpt: string;
  category: string;
  content: string;
  cover_url: string | null;
  video_url: string | null;
}

async function reviewRevision(admin: SessionUser, id: number, apply: boolean, note: string) {
  const sql = await db();
  const [row] = await sql<{ slug: string; revision: Revision | null; author_email: string | null; author_name: string | null }[]>`
    SELECT a.slug, a.revision, u.email AS author_email, u.name AS author_name
    FROM articles a LEFT JOIN users u ON u.id = a.revision_by
    WHERE a.id = ${id} AND a.revision_status = 'en_attente'
  `;
  if (!row?.revision) redirect(`/admin/articles/${id}`);
  const r = row.revision;
  if (apply) {
    await sql`
      UPDATE articles SET title = ${r.title}, excerpt = ${r.excerpt}, category = ${r.category}, content = ${r.content},
        cover_url = ${r.cover_url}, video_url = ${r.video_url}, youtube_id = ${r.video_url ? youtubeIdFromUrl(r.video_url) : null},
        revision = NULL, revision_status = NULL, revision_note = NULL, reviewer_id = ${admin.id}, updated_at = NOW()
      WHERE id = ${id}
    `;
    refreshPublic();
  } else {
    await sql`UPDATE articles SET revision_status = 'refuse', revision_note = ${note || "À retravailler."} WHERE id = ${id}`;
  }
  if (row.author_email) {
    const { html, text } = renderEmail({
      preheader: apply ? `Votre modification de « ${r.title} » est en ligne` : `Votre modification de « ${r.title} » est à retravailler`,
      badge: apply ? "Modification publiée" : "Modification à retravailler",
      title: r.title,
      intro: apply
        ? `Bonne nouvelle ${row.author_name ?? ""} : votre modification a été validée et l'article en ligne est à jour.`
        : `${publicName(admin)} a relu votre modification et vous demande quelques changements. La version précédente reste en ligne.`,
      icon: apply ? "check" : "article",
      accent: apply ? "#18bda5" : "#f2b134",
      sections: note ? [{ heading: "Commentaire de l'administrateur", rows: [{ label: "Note", value: note, long: true }] }] : [],
      cta: apply
        ? { label: "Voir l'article en ligne", url: `${SITE_URL}/articles/${row.slug}` }
        : { label: "Reprendre la modification", url: `${SITE_URL}/admin/articles/${id}` },
    });
    await sendMail({
      to: row.author_email,
      subject: apply ? `✅ Modification publiée — ${r.title}` : `✏️ Modification à retravailler — ${r.title}`,
      html,
      text,
      inline: [...INLINE_BASE, apply ? "check" : "article"],
    });
  }
  revalidatePath("/admin", "layout");
  redirect(`/admin/articles/${id}?ok=${apply ? "appliquer" : "refuser_modif"}`);
}

/** Abandonne une modification en cours (son auteur, ou une personne qui peut publier). */
export async function cancelRevision(formData: FormData) {
  const user = await requireUser();
  const sql = await db();
  const id = Number(formData.get("id"));
  const [row] = await sql<{ author_id: number | null; revision_by: number | null }[]>`SELECT author_id, revision_by FROM articles WHERE id = ${id}`;
  if (row && (row.revision_by === user.id || row.author_id === user.id || can(user, "articles.publish"))) {
    await sql`UPDATE articles SET revision = NULL, revision_status = NULL, revision_note = NULL WHERE id = ${id}`;
    revalidatePath("/admin", "layout");
  }
  redirect(`/admin/articles/${id}?ok=annuler_modif`);
}

export async function deleteArticle(formData: FormData) {
  const user = await requireUser();
  const sql = await db();
  const id = Number(formData.get("id"));
  const [article] = await sql<{ author_id: number | null; status: string }[]>`SELECT author_id, status FROM articles WHERE id = ${id}`;
  if (!article) redirect("/admin/articles");
  const own = article.author_id === user.id;
  const allowed = (own || can(user, "articles.all")) && (article.status !== "publie" || can(user, "articles.publish"));
  if (!allowed) {
    redirect(`/admin/articles/${id}`);
  }
  await sql`DELETE FROM articles WHERE id = ${id}`;
  refreshPublic();
  revalidatePath("/admin", "layout");
  redirect("/admin/articles?ok=supprime");
}

/* ------------------------------------------------------------------ */
/* Équipe : invitations, rôles, permissions                            */
/* ------------------------------------------------------------------ */

function readPermissions(formData: FormData): Permission[] {
  return formData.getAll("permissions").map(String).filter(isPermission);
}

async function sendAccessLink(
  user: { id: number; name: string; email: string; role: string },
  purpose: "invitation" | "reset",
  invitedBy?: string
) {
  const { token, hours } = await createUserToken(user.id, purpose);
  const url = `${SITE_URL}/admin/activer?jeton=${encodeURIComponent(token)}`;
  const invitation = purpose === "invitation";
  const roleLabel = user.role === "admin" ? "Administrateur" : "Rédacteur";
  const { html, text } = renderEmail({
    preheader: invitation ? "Activez votre accès à l'espace rédaction Keckson Media" : "Choisissez un nouveau mot de passe",
    badge: invitation ? `Invitation · ${roleLabel}` : "Mot de passe",
    title: invitation ? `Bienvenue ${user.name} !` : "Réinitialisation du mot de passe",
    intro: invitation
      ? `${invitedBy ?? "L'équipe Keckson Media"} vous invite à rejoindre l'espace rédaction en tant que ${roleLabel.toLowerCase()}. Cliquez sur le bouton pour choisir votre mot de passe et activer votre compte.`
      : "Une réinitialisation de votre mot de passe a été demandée. Cliquez sur le bouton pour en choisir un nouveau. Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.",
    icon: invitation ? "article" : "check",
    sections: [
      {
        heading: "Votre accès",
        rows: [
          { label: "Identifiant", value: user.email },
          { label: "Rôle", value: roleLabel },
          { label: "Lien valable", value: hours >= 48 ? `${Math.round(hours / 24)} jours` : `${hours} heures` },
        ],
      },
    ],
    cta: { label: invitation ? "Activer mon compte" : "Choisir un nouveau mot de passe", url },
    note: "Ce lien est personnel et ne fonctionne qu'une seule fois. Ne le transférez à personne.",
  });
  const result = await sendMailResult({
    to: user.email,
    subject: invitation ? "Votre invitation à l'espace rédaction Keckson Media" : "Keckson Media — nouveau mot de passe",
    html,
    text,
    inline: [...INLINE_BASE, invitation ? "article" : "check"],
  });
  return { url, mailed: result.ok, reason: result.ok ? "" : result.reason };
}

export interface InviteState extends FormState {
  /** Lien d'activation à transmettre soi-même (WhatsApp, SMS…) si l'e-mail n'arrive pas. */
  link?: string;
  /** Pourquoi l'e-mail n'est pas parti. */
  reason?: string;
  /** Pour préparer le message WhatsApp (rien de tout cela n'est enregistré). */
  invitee?: { name: string; email: string; role: string; phone?: string };
}

export async function inviteUser(_prev: InviteState, formData: FormData): Promise<InviteState> {
  const admin = await requireUser("team");
  const sql = await db();
  const name = field(formData, "name", 120);
  const email = field(formData, "email", 200).toLowerCase();
  const role = field(formData, "role") === "admin" ? "admin" : "redacteur";
  const permissions = readPermissions(formData);
  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = "Nom requis.";
  if (!EMAIL_RE.test(email)) errors.email = "E-mail invalide.";
  if (Object.keys(errors).length) return { ok: false, message: "Vérifiez les champs.", errors };
  const exists = await sql`SELECT 1 FROM users WHERE email = ${email}`;
  if (exists.length) return { ok: false, message: "Un compte existe déjà avec cet e-mail.", errors: { email: "Déjà utilisé." } };

  // Seul le propriétaire peut accorder la gestion de l'équipe à quelqu'un d'autre... ou un membre qui l'a déjà.
  const [user] = await sql<{ id: number; name: string; email: string; role: string }[]>`
    INSERT INTO users (email, name, role, password_hash, permissions, invited_by)
    VALUES (${email}, ${name}, ${role}, NULL, ${permissions}, ${admin.id})
    RETURNING id, name, email, role
  `;
  const { url, mailed, reason } = await sendAccessLink(user, "invitation", publicName(admin));
  revalidatePath("/admin/utilisateurs");
  return {
    ok: true,
    stamp: Date.now(),
    message: mailed
      ? `✅ Compte créé et invitation envoyée par e-mail à ${email}. Envoyez maintenant le lien à ${name} par WhatsApp :`
      : `✅ Compte créé. Envoyez maintenant le lien à ${name} par WhatsApp (l'e-mail, lui, n'a pas pu partir) :`,
    link: url,
    reason: mailed ? undefined : reason,
    invitee: { name, email, role, phone: field(formData, "phone", 30) },
  };
}

/** « Renvoyer l'invitation » / « Envoyer un lien de mot de passe » avec le résultat détaillé de l'envoi. */
export async function sendUserAccess(_prev: InviteState, formData: FormData): Promise<InviteState> {
  const admin = await requireUser("team");
  const target = await loadTarget(Number(formData.get("id")));
  if (!target) return { ok: false, message: "Compte introuvable." };
  if (ownerProtected(target, admin)) return { ok: false, message: "Ce compte propriétaire ne peut pas être modifié depuis votre compte." };
  const invitation = !target.password_hash;
  const { url, mailed, reason } = await sendAccessLink(target, invitation ? "invitation" : "reset", publicName(admin));
  revalidatePath("/admin/utilisateurs");
  if (mailed) {
    return {
      ok: true,
      stamp: Date.now(),
      message: invitation
        ? `✅ Nouveau lien créé et renvoyé par e-mail à ${target.email}. Envoyez-le aussi par WhatsApp :`
        : `✅ Lien de mot de passe envoyé à ${target.email} (pensez aux spams).`,
      // Pour un compte déjà actif, le lien n'est jamais affiché : il donnerait accès au compte d'un autre.
      link: invitation ? url : undefined,
      invitee: { name: target.name, email: target.email, role: target.role },
    };
  }
  return {
    ok: false,
    message: invitation
      ? `L'e-mail n'a pas pu partir. Envoyez ce lien d'activation à ${target.name} (WhatsApp, SMS…) :`
      : "L'e-mail n'a pas pu partir.",
    link: invitation ? url : undefined,
    reason,
    invitee: { name: target.name, email: target.email, role: target.role },
  };
}

/** Envoie un e-mail de test à l'administrateur connecté pour vérifier la configuration. */
export async function sendTestMail(_prev: InviteState, _formData: FormData): Promise<InviteState> {
  const admin = await requireUser("team");
  if (await rateLimited("testmail", 5, 15 * 60_000)) return { ok: false, message: "Trop d'essais. Patientez quelques minutes." };
  const { html, text } = renderEmail({
    preheader: "Test de l'envoi d'e-mails Keckson Media",
    badge: "Test",
    title: "L'envoi d'e-mails fonctionne ✅",
    intro: `Bonjour ${admin.name}, cet e-mail de test confirme que le site peut envoyer des invitations et des liens de connexion.`,
    icon: "check",
    sections: [],
    note: "Vous pouvez ignorer cet e-mail.",
  });
  const result = await sendMailResult({ to: admin.email, subject: "Keckson Media — e-mail de test", html, text, inline: [...INLINE_BASE, "check"] });
  return result.ok
    ? { ok: true, stamp: Date.now(), message: `✅ E-mail de test envoyé à ${admin.email} (via ${result.via === "smtp" ? "Gmail" : "Resend"}). Vérifiez votre boîte de réception et les spams.` }
    : { ok: false, message: "L'e-mail de test n'a pas pu partir.", reason: result.reason };
}

async function loadTarget(id: number) {
  const sql = await db();
  const [target] = await sql<{ id: number; name: string; email: string; role: string; is_owner: boolean; co_owner: boolean; active: boolean; password_hash: string | null }[]>`
    SELECT id, name, email, role, is_owner, co_owner, active, password_hash FROM users WHERE id = ${id}
  `;
  return target;
}

/** Le propriétaire principal n'est modifiable que par lui-même ; un copropriétaire seulement par un propriétaire. */
function ownerProtected(target: { is_owner: boolean; co_owner: boolean }, admin: SessionUser) {
  return (target.is_owner && !admin.isMainOwner) || (target.co_owner && !admin.isOwner);
}

export async function updateUser(formData: FormData) {
  const admin = await requireUser("team");
  const sql = await db();
  const id = Number(formData.get("id"));
  const op = field(formData, "op", 20);
  const target = await loadTarget(id);
  if (!target) redirect("/admin/utilisateurs");
  if (ownerProtected(target, admin)) redirect("/admin/utilisateurs?err=proprio");
  if (id === admin.id && op !== "reset") redirect("/admin/utilisateurs?err=soi");

  let msg = "ok";
  if (op === "toggle") {
    await sql`UPDATE users SET active = NOT active WHERE id = ${id}`;
    await revokeSessions(id);
  }
  if (op === "role") {
    const next = target.role === "admin" ? "redacteur" : "admin";
    // Changer de rôle applique les permissions par défaut du nouveau rôle ; un rédacteur ne peut pas être copropriétaire.
    if (target.co_owner && !admin.isMainOwner) redirect("/admin/utilisateurs?err=proprio");
    await sql`UPDATE users SET role = ${next}, permissions = ${ROLE_DEFAULTS[next]}, co_owner = co_owner AND ${next === "admin"} WHERE id = ${id}`;
  }
  if (op === "coowner") {
    // Seul le propriétaire principal nomme ou retire un copropriétaire, et seulement parmi les administrateurs actifs.
    if (!admin.isMainOwner) redirect("/admin/utilisateurs?err=proprio");
    if (!target.co_owner && (target.role !== "admin" || !target.active || !target.password_hash)) redirect("/admin/utilisateurs?err=coproprio");
    await sql`UPDATE users SET co_owner = NOT co_owner WHERE id = ${id}`;
    msg = target.co_owner ? "coproprioko" : "coproprio";
  }
  if (op === "permissions") {
    await sql`UPDATE users SET permissions = ${readPermissions(formData)} WHERE id = ${id}`;
    msg = "permissions";
  }
  if (op === "delete") {
    if (target.password_hash) redirect("/admin/utilisateurs?err=suppr");
    await sql`DELETE FROM users WHERE id = ${id}`;
    msg = "suppr";
  }
  revalidatePath("/admin/utilisateurs");
  redirect(`/admin/utilisateurs?ok=${msg}`);
}

export async function changeOwnPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const sql = await db();
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const [row] = await sql<{ password_hash: string | null }[]>`SELECT password_hash FROM users WHERE id = ${user.id}`;
  if (!row || !(await verifyPassword(current, row.password_hash))) {
    return { ok: false, message: "Mot de passe actuel incorrect.", errors: { current: "Incorrect." } };
  }
  const problem = passwordProblem(next);
  if (problem) return { ok: false, message: problem, errors: { next: problem } };
  if (next !== confirm) return { ok: false, message: "Les deux mots de passe diffèrent.", errors: { confirm: "Différent." } };
  await sql`UPDATE users SET password_hash = ${await hashPassword(next)}, session_version = session_version + 1 WHERE id = ${user.id}`;
  // Les autres appareils sont déconnectés ; on garde celui-ci connecté.
  await startSession(user.id);
  return { ok: true, message: "Mot de passe modifié. Vos autres appareils ont été déconnectés.", stamp: Date.now() };
}

export async function logoutEverywhere() {
  const user = await requireUser();
  await revokeSessions(user.id);
  await clearSessionCookie();
  redirect("/admin/connexion?deconnecte=1");
}

/* ------------------------------------------------------------------ */
/* Activation de compte et mot de passe oublié (sans connexion)        */
/* ------------------------------------------------------------------ */

export async function activateAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  if (await rateLimited("activate", 10, 15 * 60_000)) return { ok: false, message: "Trop de tentatives. Patientez 15 minutes." };
  const token = String(formData.get("jeton") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { ok: false, message: problem, errors: { password: problem } };
  if (password !== confirm) return { ok: false, message: "Les deux mots de passe diffèrent.", errors: { confirm: "Différent." } };
  const userId = await consumeTokenAndSetPassword(token, password);
  if (!userId) return { ok: false, message: "Ce lien a expiré ou a déjà été utilisé. Demandez-en un nouveau." };
  await startSession(userId);
  redirect("/admin?bienvenue=1");
}

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const generic: FormState = {
    ok: true,
    stamp: Date.now(),
    message: "Si un compte actif correspond à cette adresse, un e-mail avec un lien vient d'être envoyé (valable 2 heures).",
  };
  if (await rateLimited("reset", 5, 15 * 60_000)) return generic;
  const email = field(formData, "email", 200).toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Adresse e-mail invalide." };
  const sql = await db();
  const [user] = await sql<{ id: number; name: string; email: string; role: string; password_hash: string | null }[]>`
    SELECT id, name, email, role, password_hash FROM users WHERE email = ${email} AND active = TRUE LIMIT 1
  `;
  if (user) await sendAccessLink(user, user.password_hash ? "reset" : "invitation");
  return generic;
}

/* ------------------------------------------------------------------ */
/* Partenaires (logos affichés en pied de page)                        */
/* ------------------------------------------------------------------ */

export async function savePartner(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser("partners");
  const sql = await db();
  const name = field(formData, "name", 120);
  const website = normalizeUrl(field(formData, "website", 300));
  const sortOrder = Number(formData.get("sort_order")) || 0;
  let logoUrl = field(formData, "logo_url", 600);
  const logo = formData.get("logo");
  if (name.length < 2) return { ok: false, message: "Nom du partenaire requis.", errors: { name: "Requis." } };
  if (logo instanceof File && logo.size > 0) {
    if (!IMAGE_TYPES.includes(logo.type) && logo.type !== "image/svg+xml") {
      return { ok: false, message: "Logo : JPG, PNG, WebP ou SVG.", errors: { logo: "Format non accepté." } };
    }
    if (logo.size > 3 * 1024 * 1024) return { ok: false, message: "Logo trop lourd (3 Mo max).", errors: { logo: "Trop lourd." } };
    const url = await saveUpload(logo, "partenaires");
    if (!url) return { ok: false, message: "Stockage des fichiers non configuré (Vercel Blob)." };
    logoUrl = url;
  }
  if (logoUrl && !isSafeUrl(logoUrl)) return { ok: false, message: "URL du logo invalide.", errors: { logo_url: "https:// requis." } };
  await sql`INSERT INTO partners (name, logo_url, website, sort_order) VALUES (${name}, ${logoUrl || null}, ${website || null}, ${sortOrder})`;
  refreshPublic();
  revalidatePath("/admin/partenaires");
  return { ok: true, message: `${name} ajouté aux partenaires.`, stamp: Date.now() };
}

export async function updatePartner(formData: FormData) {
  await requireUser("partners");
  const sql = await db();
  const id = Number(formData.get("id"));
  const op = field(formData, "op", 20);
  if (op === "toggle") await sql`UPDATE partners SET active = NOT active WHERE id = ${id}`;
  if (op === "delete") await sql`DELETE FROM partners WHERE id = ${id}`;
  if (op === "request-status") {
    const status = field(formData, "status", 20);
    if (["nouveau", "en_cours", "signe", "archive"].includes(status)) {
      await sql`UPDATE partner_requests SET status = ${status} WHERE id = ${id}`;
    }
  }
  refreshPublic();
  revalidatePath("/admin/partenaires");
}

/* ------------------------------------------------------------------ */
/* Talents & messages                                                  */
/* ------------------------------------------------------------------ */

export async function updateTalent(formData: FormData) {
  await requireUser("talents");
  const sql = await db();
  const id = Number(formData.get("id"));
  const op = field(formData, "op", 20);
  if (op === "retenir") await sql`UPDATE talents SET status = 'retenu' WHERE id = ${id}`;
  if (op === "refuser") await sql`UPDATE talents SET status = 'refuse', published = FALSE WHERE id = ${id}`;
  if (op === "publier") await sql`UPDATE talents SET status = 'retenu', published = TRUE WHERE id = ${id}`;
  if (op === "masquer") await sql`UPDATE talents SET published = FALSE WHERE id = ${id}`;
  if (op === "delete") await sql`DELETE FROM talents WHERE id = ${id}`;
  refreshPublic();
  revalidatePath("/admin/talents");
}

export async function deleteMessage(formData: FormData) {
  await requireUser("messages");
  const sql = await db();
  await sql`DELETE FROM contact_messages WHERE id = ${Number(formData.get("id"))}`;
  revalidatePath("/admin/messages");
}
