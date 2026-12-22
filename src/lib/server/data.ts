import "server-only";
import { safeQuery } from "./db";

export type ArticleStatus = "brouillon" | "en_attente" | "publie" | "refuse";

export interface Article {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  cover_url: string | null;
  video_url: string | null;
  youtube_id: string | null;
  status: ArticleStatus;
  featured: boolean;
  author_id: number | null;
  author_name: string | null;
  reviewer_name?: string | null;
  review_note: string | null;
  created_at: Date;
  updated_at: Date;
  submitted_at: Date | null;
  published_at: Date | null;
}

export interface Partner {
  id: number;
  name: string;
  logo_url: string | null;
  website: string | null;
  sort_order: number;
  active: boolean;
}

export interface Talent {
  id: number;
  kind: "candidature" | "recommandation";
  artist_name: string;
  discipline: string | null;
  city: string | null;
  style: string | null;
  links: string | null;
  bio: string;
  photo_url: string | null;
  talent_email: string | null;
  talent_phone: string | null;
  submitter_name: string | null;
  submitter_email: string | null;
  submitter_phone: string | null;
  submitter_relation: string | null;
  status: "nouveau" | "retenu" | "refuse";
  published: boolean;
  created_at: Date;
}

const ARTICLE_COLUMNS = `a.id, a.slug, a.title, a.excerpt, a.content, a.category, a.cover_url, a.video_url,
  a.youtube_id, a.status, a.featured, a.author_id,
  CASE WHEN u.is_owner THEN 'Rédaction Keckson Media' ELSE u.name END AS author_name, a.review_note,
  a.created_at, a.updated_at, a.submitted_at, a.published_at`;

export async function getPublishedArticles({ category, limit = 24 }: { category?: string; limit?: number } = {}) {
  return safeQuery<Article[]>([], (sql) =>
    sql.unsafe<Article[]>(
      `SELECT ${ARTICLE_COLUMNS} FROM articles a LEFT JOIN users u ON u.id = a.author_id
       WHERE a.status = 'publie' ${category ? "AND a.category = $1" : ""}
       ORDER BY a.featured DESC, a.published_at DESC NULLS LAST LIMIT ${Number(limit) | 0}`,
      category ? [category] : []
    )
  );
}

export async function getPublishedArticleBySlug(slug: string) {
  return safeQuery<Article | null>(null, async (sql) => {
    const rows = await sql.unsafe<Article[]>(
      `SELECT ${ARTICLE_COLUMNS} FROM articles a LEFT JOIN users u ON u.id = a.author_id
       WHERE a.slug = $1 AND a.status = 'publie' LIMIT 1`,
      [slug]
    );
    return rows[0] ?? null;
  });
}

/** Nouvelle adresse d'un article publié dont l'URL a changé, ou null. */
export async function getRenamedArticleSlug(oldSlug: string) {
  return safeQuery<string | null>(null, async (sql) => {
    const [row] = await sql<{ slug: string }[]>`
      SELECT slug FROM articles WHERE ${oldSlug} = ANY(old_slugs) AND status = 'publie' LIMIT 1
    `;
    return row?.slug ?? null;
  });
}

export async function getArticleCountsByCategory() {
  return safeQuery<Record<string, number>>({}, async (sql) => {
    const rows = await sql<{ category: string; n: number }[]>`
      SELECT category, COUNT(*)::int AS n FROM articles WHERE status = 'publie' GROUP BY category
    `;
    return Object.fromEntries(rows.map((r) => [r.category, r.n]));
  });
}

export async function searchPublishedArticles(query: string) {
  const like = `%${query.replace(/[%_]/g, "")}%`;
  return safeQuery<Article[]>([], (sql) =>
    sql.unsafe<Article[]>(
      `SELECT ${ARTICLE_COLUMNS} FROM articles a LEFT JOIN users u ON u.id = a.author_id
       WHERE a.status = 'publie' AND (a.title ILIKE $1 OR a.excerpt ILIKE $1 OR a.content ILIKE $1)
       ORDER BY a.published_at DESC LIMIT 12`,
      [like]
    )
  );
}

export async function getAllPublishedSlugs() {
  return safeQuery<{ slug: string; updated_at: Date }[]>([], (sql) =>
    sql<{ slug: string; updated_at: Date }[]>`SELECT slug, updated_at FROM articles WHERE status = 'publie'`
  );
}

export async function getActivePartners() {
  return safeQuery<Partner[]>([], (sql) =>
    sql<Partner[]>`SELECT id, name, logo_url, website, sort_order, active FROM partners WHERE active = TRUE ORDER BY sort_order, name`
  );
}

export async function getPublishedTalents() {
  return safeQuery<Talent[]>([], (sql) =>
    sql<Talent[]>`SELECT * FROM talents WHERE published = TRUE ORDER BY created_at DESC LIMIT 24`
  );
}

export { ARTICLE_COLUMNS };
