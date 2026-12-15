"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/server/db";
import {
  authenticate,
  clearSessionCookie,
  hashPassword,
  requireUser,
  setSessionCookie,
  verifyPassword,
  type SessionUser,
} from "@/lib/server/auth";
import { sendMail, inboxAddress } from "@/lib/server/mailer";
import { renderEmail, INLINE_BASE } from "@/lib/server/email-template";
import { saveUpload, IMAGE_TYPES } from "@/lib/server/storage";
import { EMAIL_RE, field, normalizeUrl, rateLimited } from "@/lib/server/form-guard";
import { getCategory } from "@/lib/categories";
import { slugify, youtubeIdFromUrl, isSafeUrl } from "@/lib/content";
import type { FormState } from "@/lib/form-state";
import { SITE_URL } from "@/lib/seo";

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
  let user: SessionUser | null = null;
  try {
    user = await authenticate(email, password);
  } catch (error) {
    console.error("[auth]", error);
    return { ok: false, message: "Base de données indisponible. Vérifiez la configuration (DATABASE_URL)." };
  }
  if (!user) return { ok: false, message: "Identifiants incorrects." };
  await setSessionCookie(user.id);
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

async function notifyReviewers(articleId: number, title: string, author: SessionUser, category: string) {
  const sql = await db();
  const admins = await sql<{ email: string }[]>`SELECT email FROM users WHERE role = 'admin' AND active = TRUE`;
  const to = [...new Set([inboxAddress(), ...admins.map((a) => a.email)].filter(Boolean))];
  const { html, text } = renderEmail({
    preheader: `${author.name} a soumis « ${title} »`,
    badge: "Article à valider",
    title,
    intro: `${author.name} vient de soumettre un article. Relisez-le puis publiez-le ou renvoyez-le avec un commentaire.`,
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
  await sendMail({ to, subject: `📝 À valider — ${title}`, html, text, inline: [...INLINE_BASE, "article"] });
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
  const featured = user.role === "admin" && formData.get("featured") === "on";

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

  let existing: { id: number; author_id: number | null; status: string; slug: string; published_at: Date | null } | undefined;
  if (id) {
    [existing] = await sql<{ id: number; author_id: number | null; status: string; slug: string; published_at: Date | null }[]>`
      SELECT id, author_id, status, slug, published_at FROM articles WHERE id = ${id}
    `;
    if (!existing) return { ok: false, message: "Article introuvable." };
    if (user.role !== "admin") {
      if (existing.author_id !== user.id) return { ok: false, message: "Vous ne pouvez modifier que vos propres articles." };
      if (existing.status === "publie") return { ok: false, message: "Article déjà publié : seul un administrateur peut le modifier." };
    }
  }

  let status: string;
  if (intent === "publish") {
    if (user.role !== "admin") return { ok: false, message: "Seul un administrateur peut publier." };
    status = "publie";
  } else if (intent === "submit") {
    status = user.role === "admin" && existing?.status === "publie" ? "publie" : "en_attente";
  } else {
    status = existing?.status === "publie" && user.role === "admin" ? "publie" : "brouillon";
  }

  const slug = existing?.slug ?? (await uniqueSlug(title));
  const publishedAt = status === "publie" ? existing?.published_at ?? new Date() : null;

  let articleId = id;
  if (existing) {
    await sql`
      UPDATE articles SET title = ${title}, excerpt = ${excerpt}, category = ${category}, content = ${content},
        cover_url = ${coverRaw || null}, video_url = ${videoRaw || null}, youtube_id = ${youtubeId},
        featured = ${user.role === "admin" ? featured : sql`featured`},
        status = ${status}, published_at = ${publishedAt}, updated_at = NOW(),
        submitted_at = ${status === "en_attente" && existing.status !== "en_attente" ? new Date() : sql`submitted_at`},
        reviewer_id = ${intent === "publish" ? user.id : sql`reviewer_id`},
        review_note = ${status === "en_attente" || status === "publie" ? null : sql`review_note`}
      WHERE id = ${id}
    `;
  } else {
    const [row] = await sql<{ id: number }[]>`
      INSERT INTO articles (slug, title, excerpt, content, category, cover_url, video_url, youtube_id, status, featured,
        author_id, reviewer_id, submitted_at, published_at)
      VALUES (${slug}, ${title}, ${excerpt}, ${content}, ${category}, ${coverRaw || null}, ${videoRaw || null}, ${youtubeId},
        ${status}, ${featured}, ${user.id}, ${intent === "publish" ? user.id : null},
        ${status === "en_attente" ? new Date() : null}, ${publishedAt})
      RETURNING id
    `;
    articleId = row.id;
  }

  if (status === "en_attente" && existing?.status !== "en_attente") {
    await notifyReviewers(articleId, title, user, category);
  }
  if (status === "publie") refreshPublic();
  revalidatePath("/admin", "layout");

  const messages: Record<string, string> = {
    publie: "Article publié sur le site ✅",
    en_attente: "Article envoyé à l'administrateur pour validation.",
    brouillon: "Brouillon enregistré.",
  };
  if (!id) redirect(`/admin/articles/${articleId}?ok=${status}`);
  return { ok: true, message: messages[status] ?? "Enregistré.", stamp: Date.now() };
}

export async function reviewArticle(formData: FormData) {
  const admin = await requireUser("admin");
  const sql = await db();
  const id = Number(formData.get("id"));
  const decision = field(formData, "decision", 20);
  const note = field(formData, "note", 2000);

  const [article] = await sql<{ title: string; slug: string; author_email: string | null; author_name: string | null; published_at: Date | null }[]>`
    SELECT a.title, a.slug, a.published_at, u.email AS author_email, u.name AS author_name
    FROM articles a LEFT JOIN users u ON u.id = a.author_id WHERE a.id = ${id}
  `;
  if (!article) redirect("/admin/articles");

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
        : `${admin.name} a relu votre article et vous demande quelques modifications avant publication.`,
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

export async function deleteArticle(formData: FormData) {
  const user = await requireUser();
  const sql = await db();
  const id = Number(formData.get("id"));
  const [article] = await sql<{ author_id: number | null; status: string }[]>`SELECT author_id, status FROM articles WHERE id = ${id}`;
  if (!article) redirect("/admin/articles");
  if (user.role !== "admin" && (article.author_id !== user.id || article.status === "publie")) {
    redirect(`/admin/articles/${id}`);
  }
  await sql`DELETE FROM articles WHERE id = ${id}`;
  refreshPublic();
  revalidatePath("/admin", "layout");
  redirect("/admin/articles?ok=supprime");
}

/* ------------------------------------------------------------------ */
/* Utilisateurs                                                        */
/* ------------------------------------------------------------------ */

export async function createUser(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser("admin");
  const sql = await db();
  const name = field(formData, "name", 120);
  const email = field(formData, "email", 200).toLowerCase();
  const role = field(formData, "role") === "admin" ? "admin" : "redacteur";
  const password = String(formData.get("password") ?? "");
  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = "Nom requis.";
  if (!EMAIL_RE.test(email)) errors.email = "E-mail invalide.";
  if (password.length < 8) errors.password = "8 caractères minimum.";
  if (Object.keys(errors).length) return { ok: false, message: "Vérifiez les champs.", errors };
  const exists = await sql`SELECT 1 FROM users WHERE email = ${email}`;
  if (exists.length) return { ok: false, message: "Un compte existe déjà avec cet e-mail.", errors: { email: "Déjà utilisé." } };
  await sql`INSERT INTO users (email, name, role, password_hash) VALUES (${email}, ${name}, ${role}, ${await hashPassword(password)})`;

  const { html, text } = renderEmail({
    preheader: "Votre accès à l'espace rédaction Keckson Media",
    badge: role === "admin" ? "Compte administrateur" : "Compte rédacteur",
    title: `Bienvenue ${name} !`,
    intro: "Un compte vient d'être créé pour vous sur l'espace rédaction de Keckson Media.",
    icon: "article",
    sections: [
      {
        heading: "Vos accès",
        rows: [
          { label: "Adresse", value: `${SITE_URL}/admin` , href: `${SITE_URL}/admin` },
          { label: "Identifiant", value: email },
          { label: "Rôle", value: role === "admin" ? "Administrateur" : "Rédacteur" },
        ],
      },
    ],
    note: "Votre mot de passe provisoire vous est communiqué par l'administrateur. Changez-le dès votre première connexion (menu « Mon compte »).",
    cta: { label: "Se connecter", url: `${SITE_URL}/admin/connexion` },
  });
  await sendMail({ to: email, subject: "Votre accès à l'espace rédaction Keckson Media", html, text, inline: [...INLINE_BASE, "article"] });

  revalidatePath("/admin/utilisateurs");
  return { ok: true, message: `Compte créé pour ${name}. Un e-mail de bienvenue lui a été envoyé.`, stamp: Date.now() };
}

export async function updateUser(formData: FormData) {
  const admin = await requireUser("admin");
  const sql = await db();
  const id = Number(formData.get("id"));
  const op = field(formData, "op", 20);
  if (id === admin.id && op !== "password") redirect("/admin/utilisateurs?err=soi");
  if (op === "toggle") await sql`UPDATE users SET active = NOT active WHERE id = ${id}`;
  if (op === "role") await sql`UPDATE users SET role = CASE WHEN role = 'admin' THEN 'redacteur' ELSE 'admin' END WHERE id = ${id}`;
  if (op === "password") {
    const password = String(formData.get("password") ?? "");
    if (password.length < 8) redirect("/admin/utilisateurs?err=mdp");
    await sql`UPDATE users SET password_hash = ${await hashPassword(password)} WHERE id = ${id}`;
  }
  revalidatePath("/admin/utilisateurs");
  redirect("/admin/utilisateurs?ok=1");
}

export async function changeOwnPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const sql = await db();
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const [row] = await sql<{ password_hash: string }[]>`SELECT password_hash FROM users WHERE id = ${user.id}`;
  if (!row || !(await verifyPassword(current, row.password_hash))) {
    return { ok: false, message: "Mot de passe actuel incorrect.", errors: { current: "Incorrect." } };
  }
  if (next.length < 8) return { ok: false, message: "8 caractères minimum.", errors: { next: "Trop court." } };
  if (next !== confirm) return { ok: false, message: "Les deux mots de passe diffèrent.", errors: { confirm: "Différent." } };
  await sql`UPDATE users SET password_hash = ${await hashPassword(next)} WHERE id = ${user.id}`;
  return { ok: true, message: "Mot de passe modifié.", stamp: Date.now() };
}

/* ------------------------------------------------------------------ */
/* Partenaires (logos affichés en pied de page)                        */
/* ------------------------------------------------------------------ */

export async function savePartner(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser("admin");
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
  await requireUser("admin");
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
  await requireUser("admin");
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
  await requireUser("admin");
  const sql = await db();
  await sql`DELETE FROM contact_messages WHERE id = ${Number(formData.get("id"))}`;
  revalidatePath("/admin/messages");
}
