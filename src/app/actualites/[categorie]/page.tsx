import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import CategoryNav from "@/components/CategoryNav";
import ArticleCard from "@/components/ArticleCard";
import { EmptyState } from "@/components/Section";
import { VideoCard16x9 } from "@/components/VideoCards";
import { getChannelVideos, formatDate } from "@/lib/youtube";
import { getArticleCountsByCategory, getPublishedArticles } from "@/lib/server/data";
import { CATEGORIES, classifyTitle, getCategory } from "@/lib/categories";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 600;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ categorie: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ categorie: string }> }) {
  const { categorie } = await params;
  const category = getCategory(categorie);
  if (!category) return {};
  return pageMetadata({
    title: `${category.label} — Actualités`,
    description: `${category.description} Toute l'actualité ${category.label.toLowerCase()} sur Keckson Media.`,
    path: `/actualites/${category.slug}`,
  });
}

export default async function CategoryPage({ params }: { params: Promise<{ categorie: string }> }) {
  const { categorie } = await params;
  const category = getCategory(categorie);
  if (!category) notFound();

  const [articles, videos, counts] = await Promise.all([
    getPublishedArticles({ category: category.slug, limit: 30 }),
    getChannelVideos(),
    getArticleCountsByCategory(),
  ]);
  const catVideos = (videos ?? []).filter((v) => classifyTitle(v.title) === category.slug).slice(0, 9);

  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Actualités", href: "/actualites" }, { name: category.label }]} />
      <main className="w pg catPage" id="main-content" style={{ "--c": category.color } as React.CSSProperties}>
        <div className="meta">
          <b>Rubrique</b>
        </div>
        <h1 className="hd pt pageIn catTitle" style={{ margin: "12px 0 20px" }}>
          {category.label}
        </h1>
        <p className="pageLead pageIn">{category.description}</p>
        <CategoryNav active={category.slug} counts={counts} />

        <section className="sec" aria-labelledby="cat-articles">
          <div className="sh rv">
            <div>
              <span className="catKick">Articles</span>
              <h2 className="hd" id="cat-articles">Les derniers articles</h2>
            </div>
          </div>
          {articles.length === 0 ? (
            <EmptyState title="Pas encore d'article" text={`La rédaction prépare ses premiers articles ${category.label.toLowerCase()}. Revenez bientôt !`} />
          ) : (
            <div className="news">
              {articles.map((a, i) => (
                <div className={i === 0 ? "rv big" : "rv"} key={a.id}>
                  <ArticleCard article={a} big={i === 0} />
                </div>
              ))}
            </div>
          )}
        </section>

        {catVideos.length > 0 && (
          <section className="sec" aria-labelledby="cat-videos">
            <div className="sh rv">
              <div>
                <span className="catKick">Vidéos</span>
                <h2 className="hd" id="cat-videos">En vidéo</h2>
              </div>
            </div>
            <div className="g3">
              {catVideos.map((v) => (
                <div className="rv" key={v.id}>
                  <VideoCard16x9 videoId={v.id} title={v.title}>
                    <div className="meta" style={{ marginTop: 12 }}>
                      <b>Keckson Media</b> · {formatDate(v.published)}
                    </div>
                    <h3 className="hd">{v.title}</h3>
                  </VideoCard16x9>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
