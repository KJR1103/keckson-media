import Link from "next/link";
import { getCategory } from "@/lib/categories";
import { firstContentImage, youtubeIdFromUrl } from "@/lib/content";
import { formatDateFr } from "@/lib/dates";

export interface ArticleCardData {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  cover_url: string | null;
  video_url: string | null;
  published_at: Date | string | null;
  author_name?: string | null;
  content?: string;
}

/** Image d'un article : photo principale, sinon miniature de sa vidéo YouTube, sinon première photo de son texte. */
export function articleImage(a: Pick<ArticleCardData, "cover_url" | "video_url" | "content">) {
  if (a.cover_url) return a.cover_url;
  const yt = a.video_url ? youtubeIdFromUrl(a.video_url) : null;
  if (yt) return `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`;
  return a.content ? firstContentImage(a.content) : null;
}

export default function ArticleCard({ article, big = false }: { article: ArticleCardData; big?: boolean }) {
  const category = getCategory(article.category);
  const image = articleImage(article);
  const href = `/articles/${article.slug}`;
  return (
    <article className={big ? "card artCard artBig" : "card artCard"}>
      <Link className="ph" href={href} aria-label={article.title}>
        {image ? (
          <>
            {/* Photo affichée en entier (jamais rognée) sur un fond flou de la même image. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="artBg" src={image} alt="" aria-hidden="true" loading="lazy" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="artImg" src={image} alt="" loading="lazy" />
          </>
        ) : (
          <span className="phFallback" aria-hidden="true">KECKSON</span>
        )}
        {category && (
          <span className="catBadge" style={{ "--c": category.color } as React.CSSProperties}>
            {category.label}
          </span>
        )}
        {article.video_url && (
          <span className="vidBadge" aria-label="Contient une vidéo">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          </span>
        )}
      </Link>
      <div className="meta" style={{ marginTop: 12 }}>
        <b>{article.author_name || "Rédaction"}</b> · {formatDateFr(article.published_at)}
      </div>
      <h3 className="hd">
        <Link href={href}>{article.title}</Link>
      </h3>
      {article.excerpt && <p className="mutedText clamp2">{article.excerpt}</p>}
    </article>
  );
}
