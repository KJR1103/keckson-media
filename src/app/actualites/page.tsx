import Link from "next/link";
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

export const metadata = pageMetadata({
  title: "Actualités",
  description: "Politique, sport, culture, musique, économie, société… Toute l'actualité guinéenne par rubrique sur Keckson Media.",
  path: "/actualites",
});

export default async function Actualites() {
  const [videos, articles, counts] = await Promise.all([
    getChannelVideos(),
    getPublishedArticles({ limit: 60 }),
    getArticleCountsByCategory(),
  ]);

  const lead = articles.slice(0, 5);
  const byCategory = CATEGORIES.map((c) => ({
    category: c,
    articles: articles.filter((a) => a.category === c.slug).slice(0, 3),
    videos: (videos ?? []).filter((v) => classifyTitle(v.title) === c.slug).slice(0, 3),
  })).filter((g) => g.articles.length > 0 || g.videos.length > 0);

  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Actualités" }]} />
      <main className="w pg" id="main-content">
        <div className="meta rv">
          <b>Keckson Media</b> · L&apos;info par rubrique
        </div>
        <h1 className="hd pt pageIn" style={{ margin: "12px 0 20px" }}>
          Actualités
        </h1>
        <p className="pageLead pageIn">
          Toute l&apos;actualité guinéenne et africaine, classée par rubrique : choisissez votre thème.
        </p>
        <CategoryNav counts={counts} />

        {lead.length > 0 && (
          <section className="sec" aria-labelledby="une-title">
            <div className="sh rv">
              <div>
                <span>Articles de la rédaction</span>
                <h2 className="hd" id="une-title">À la une</h2>
              </div>
            </div>
            <div className="news">
              {lead.map((a, i) => (
                <div className={i === 0 ? "rv big" : "rv"} key={a.id}>
                  <ArticleCard article={a} big={i === 0} />
                </div>
              ))}
            </div>
          </section>
        )}

        {byCategory.map(({ category, articles: list, videos: vids }) => (
          <section className="sec catSection" key={category.slug} aria-labelledby={`cat-${category.slug}`} style={{ "--c": category.color } as React.CSSProperties}>
            <div className="sh rv">
              <div>
                <span className="catKick">Rubrique</span>
                <h2 className="hd" id={`cat-${category.slug}`}>{category.label}</h2>
              </div>
              <Link className="more" href={`/actualites/${category.slug}`}>Toute la rubrique {category.label} →</Link>
            </div>
            <div className="g3">
              {list.map((a) => (
                <div className="rv" key={`a-${a.id}`}><ArticleCard article={a} /></div>
              ))}
              {vids.slice(0, Math.max(0, 3 - list.length)).map((v) => (
                <div className="rv" key={`v-${v.id}`}>
                  <VideoCard16x9 videoId={v.id} title={v.title}>
                    <div className="meta" style={{ marginTop: 12 }}>
                      <b>Vidéo</b> · {formatDate(v.published)}
                    </div>
                    <h3 className="hd">{v.title}</h3>
                  </VideoCard16x9>
                </div>
              ))}
            </div>
          </section>
        ))}

        {byCategory.length === 0 && lead.length === 0 && (
          <section className="sec">
            <EmptyState title="Aucune actualité pour le moment" text="Les articles de la rédaction et les vidéos de la chaîne apparaîtront ici." />
          </section>
        )}

        {videos && videos.length > 0 && (
          <section className="sec" aria-labelledby="latest-news-title">
            <div className="sh rv">
              <div>
                <span>Sur la chaîne YouTube</span>
                <h2 className="hd" id="latest-news-title">Dernières vidéos</h2>
              </div>
              <Link className="more" href="/videos">Toutes les vidéos →</Link>
            </div>
            <div className="g3">
              {videos.slice(0, 6).map((v) => (
                <div className="rv" key={v.id}>
                  <VideoCard16x9 videoId={v.id} title={v.title}>
                    <div className="meta" style={{ marginTop: 16 }}>
                      <b>{getCategory(classifyTitle(v.title))?.label}</b> · {formatDate(v.published)}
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
