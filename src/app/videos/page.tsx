import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { EmptyState } from "@/components/Section";
import { VideoCard16x9, FeedUnavailable } from "@/components/VideoCards";
import { getChannelVideos, formatDate } from "@/lib/youtube";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 600;

export const metadata = pageMetadata({
  title: "Toutes les vidéos",
  description: "Retrouvez les vidéos publiques de Keckson Media, des émissions aux reportages culturels.",
  path: "/videos",
});

export default async function Videos() {
  const videos = await getChannelVideos();

  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Toutes les vidéos" }]} />
      <main className="w pg" id="main-content">
        <div className="meta">
          <b>Keckson Media</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Toutes les vidéos
        </h1>
        <p className="pageLead">
          Les dernières publications de notre chaîne YouTube, de la plus récente à la plus ancienne.
        </p>
        {!videos || videos.length === 0 ? (
          <FeedUnavailable what="Les vidéos" />
        ) : (
          <section className="sec listingSection" aria-labelledby="all-videos-title">
            <div className="sh">
              <div>
                <span>Chaîne Keckson Media</span>
                <h2 className="hd" id="all-videos-title">Vidéos récentes</h2>
              </div>
            </div>
            <div className="g3">
              {videos.map((v, index) => (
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
        <div style={{ marginTop: 48 }}>
          <a
            className="btn ghost"
            href="https://www.youtube.com/@Keckson_Media/videos"
            target="_blank"
            rel="noopener noreferrer"
          >
            Voir toutes les vidéos
          </a>
        </div>
      </main>
      <Footer />
    </>
  );
}
