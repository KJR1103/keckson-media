import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import ArticleBody from "@/components/ArticleBody";
import ArticleCard, { articleImage } from "@/components/ArticleCard";
import LiteVideo from "@/components/LiteVideo";
import ShareButtons from "@/components/ShareButtons";
import { getPublishedArticleBySlug, getPublishedArticles, getRenamedArticleSlug } from "@/lib/server/data";
import { getCategory } from "@/lib/categories";
import { plainText, readingTime } from "@/lib/content";
import { formatDateFr } from "@/lib/dates";
import { absoluteUrl, SITE_NAME } from "@/lib/seo";
import type { Metadata } from "next";

export const revalidate = 600;

export async function generateStaticParams() {
  return [];
}

/**
 * Image d'aperçu au partage (WhatsApp, Facebook, X…) : toujours une image de CET article.
 * Sans elle, les applications prennent la première image de la page, qui peut être celle d'un autre article.
 */
function shareImage(article: { cover_url: string | null; video_url: string | null; content: string }) {
  const src = articleImage(article) || "/hero-keckson.jpg";
  // Photos envoyées depuis la rédaction : version allégée, WhatsApp ignore souvent les images lourdes.
  if (src.includes(".public.blob.vercel-storage.com/")) return absoluteUrl(`/_next/image?url=${encodeURIComponent(src)}&w=1200&q=75`);
  return src.startsWith("/") ? absoluteUrl(src) : src;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);
  if (!article) return { title: "Article introuvable", robots: { index: false } };
  const url = absoluteUrl(`/articles/${article.slug}`);
  const image = shareImage(article);
  const description = article.excerpt || plainText(article.content).slice(0, 160);
  return {
    title: article.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: `${article.title} — ${SITE_NAME}`,
      description,
      url,
      siteName: SITE_NAME,
      locale: "fr_FR",
      publishedTime: article.published_at?.toISOString(),
      modifiedTime: article.updated_at?.toISOString(),
      section: getCategory(article.category)?.label,
      images: [{ url: image, alt: article.title }],
    },
    twitter: { card: "summary_large_image", title: article.title, description, images: [image] },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);
  if (!article) {
    // Adresse modifiée par un administrateur : les anciens liens partagés restent valables.
    const renamed = await getRenamedArticleSlug(decodeURIComponent(slug));
    if (renamed) permanentRedirect(`/articles/${renamed}`);
    notFound();
  }
  const category = getCategory(article.category);
  const related = (await getPublishedArticles({ category: article.category, limit: 4 })).filter((a) => a.id !== article.id).slice(0, 3);
  const url = absoluteUrl(`/articles/${article.slug}`);
  const image = shareImage(article);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.published_at?.toISOString(),
    dateModified: article.updated_at?.toISOString(),
    articleSection: category?.label,
    mainEntityOfPage: url,
    image: [image],
    author: { "@type": "Person", name: article.author_name || "Rédaction Keckson Media" },
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: absoluteUrl("/logo-keckson.png") } },
    inLanguage: "fr-FR",
  };

  return (
    <>
      <Header />
      <Breadcrumbs
        items={[
          { name: "Accueil", href: "/" },
          { name: "Actualités", href: "/actualites" },
          ...(category ? [{ name: category.label, href: `/actualites/${category.slug}` }] : []),
          { name: article.title },
        ]}
      />
      <main className="w pg articlePage" id="main-content" style={{ "--c": category?.color ?? "var(--tu)" } as React.CSSProperties}>
        <article>
          <header className="artHead pageIn">
            {category && (
              <Link className="catBadge static" href={`/actualites/${category.slug}`} style={{ "--c": category.color } as React.CSSProperties}>
                {category.label}
              </Link>
            )}
            <h1 className="hd pt">{article.title}</h1>
            {article.excerpt && <p className="chapo">{article.excerpt}</p>}
            <div className="meta artMeta">
              <b>{article.author_name || "Rédaction"}</b> · {formatDateFr(article.published_at)} · {readingTime(article.content)} min de lecture
            </div>
          </header>

          <div className="artMedia pageIn">
            {article.video_url ? (
              <LiteVideo src={article.video_url} title={article.title} poster={article.cover_url} />
            ) : article.cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="artCover" src={article.cover_url} alt="" />
            ) : null}
          </div>

          <div className="art">
            <ArticleBody content={article.content} title={article.title} />
            <ShareButtons path={`/articles/${article.slug}`} title={article.title} />
          </div>
        </article>

        {related.length > 0 && (
          <section className="sec" aria-labelledby="related-title">
            <div className="sh rv">
              <div>
                <span>À lire aussi</span>
                <h2 className="hd" id="related-title">Dans la rubrique {category?.label}</h2>
              </div>
            </div>
            <div className="g3">
              {related.map((a) => (
                <div className="rv" key={a.id}><ArticleCard article={a} /></div>
              ))}
            </div>
          </section>
        )}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      </main>
      <Footer />
    </>
  );
}
