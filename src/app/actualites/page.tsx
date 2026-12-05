import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { EmptyState } from "@/components/Section";
import { VideoCard16x9, FeedUnavailable } from "@/components/VideoCards";
import { getChannelVideos, formatDate, truncate } from "@/lib/youtube";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 600;

export const metadata = pageMetadata({
  title: "Actualités",
  description: "Toute l'actualité de la culture guinéenne : articles, vidéos et reportages au quotidien.",
  path: "/actualites",
});

export default async function Actualites() {
  const videos = await getChannelVideos();

  return (
    <>
      <Header />
      <main className="w pg">
        <div className="meta">
          <b>Keckson Media</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Actualités
        </h1>
        <p style={{ color: "#A7B4C5", fontSize: 19, maxWidth: 620, margin: "0 0 48px" }}>
          Toute l'actualité de la culture guinéenne, au quotidien.
        </p>
        {!videos || videos.length === 0 ? (
          <EmptyState title="Aucun article pour le moment" text="Les articles seront publiés ici très bientôt." />
        ) : (
          <section className="sec" style={{ paddingTop: 0 }}>
            <div className="g3">
              {videos.slice(0, 12).map((v) => (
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
      </main>
      <Footer />
    </>
  );
}
