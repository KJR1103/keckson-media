import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Section, EmptyState } from "@/components/Section";
import { VideoCard16x9, FeedUnavailable } from "@/components/VideoCards";
import { getChannelVideos, formatDate, truncate } from "@/lib/youtube";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 600;

export const metadata = pageMetadata({
  title: "Toutes les vidéos",
  description: "Toutes les vidéos de la chaîne YouTube Keckson Media, de la plus récente à la plus ancienne.",
  path: "/videos",
});

export default async function Videos() {
  const videos = await getChannelVideos();

  return (
    <>
      <Header />
      <main className="w pg">
        <div className="meta">
          <b>Keckson Media</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Toutes les vidéos
        </h1>
        <p style={{ color: "#A7B4C5", fontSize: 19, maxWidth: 620, margin: "0 0 48px" }}>
          Les dernières publications de notre chaîne YouTube, de la plus récente à la plus ancienne.
        </p>
        {!videos || videos.length === 0 ? (
          <FeedUnavailable what="Les vidéos" />
        ) : (
          <section className="sec" style={{ paddingTop: 0 }}>
            <div className="g3">
              {videos.map((v) => (
                <VideoCard16x9 key={v.id} videoId={v.id} title={v.title}>
                  <div className="meta" style={{ marginTop: 16 }}>
                    <b>Keckson Media</b> · {formatDate(v.published)}
                  </div>
                  <h3 className="hd">{truncate(v.title, 48)}</h3>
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
