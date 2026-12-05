import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { EmptyState } from "@/components/Section";
import { VideoCard16x9 } from "@/components/VideoCards";
import { getChannelVideos, formatDate } from "@/lib/youtube";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 600;

export const metadata = pageMetadata({
  title: "Actualités",
  description: "Les dernières vidéos et publications de Keckson Media consacrées à la culture guinéenne.",
  path: "/actualites",
});

export default async function Actualites() {
  const videos = await getChannelVideos();

  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Actualités" }]} />
      <main className="w pg" id="main-content">
        <div className="meta">
          <b>Keckson Media</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Actualités
        </h1>
        <p className="pageLead">
          Les dernières publications vidéo de la chaîne Keckson Media.
        </p>
        {!videos || videos.length === 0 ? (
          <EmptyState title="Aucune vidéo pour le moment" text="Les publications de la chaîne apparaîtront ici dès qu’elles seront disponibles." />
        ) : (
          <section className="sec listingSection" aria-labelledby="latest-news-title">
            <div className="sh">
              <div>
                <span>Publications récentes</span>
                <h2 className="hd" id="latest-news-title">Dernières vidéos</h2>
              </div>
            </div>
            <div className="g3">
              {videos.slice(0, 12).map((v, index) => (
                <VideoCard16x9 key={v.id} videoId={v.id} title={v.title} priority={index === 0}>
                  <div className="meta" style={{ marginTop: 16 }}>
                    <b>Keckson Media</b> · {formatDate(v.published)}
                  </div>
                  <h3 className="hd">{v.title}</h3>
                </VideoCard16x9>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
