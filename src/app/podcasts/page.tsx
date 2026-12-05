import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { Section, EmptyState } from "@/components/Section";
import LiveBanner from "@/components/LiveBanner";
import { VideoCard16x9 } from "@/components/VideoCards";
import { getLiveState, getChannelVideos, formatDate } from "@/lib/youtube";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 600;

export const metadata = pageMetadata({
  title: "Podcasts et directs",
  description: "Écoutez les podcasts de Keckson Media et suivez nos directs, en direct sur YouTube.",
  path: "/podcasts",
});

export default async function Podcasts() {
  const [live, videos] = await Promise.all([getLiveState(), getChannelVideos()]);
  const podcasts = videos?.slice(0, 6) ?? [];

  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Podcasts et directs" }]} />
      <main className="w pg" id="main-content">
        <div className="meta">
          <b>Écouter et regarder</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Podcasts et directs
        </h1>
        <p className="pageLead">
          Les épisodes et les directs de Keckson Media.
        </p>

        <Section kicker="En direct" title="Directs">
          <LiveBanner liveNow={live.liveNow} upcoming={live.upcoming} />
        </Section>

        <Section kicker="Écouter" title="Podcasts">
          {podcasts.length === 0 ? (
            <EmptyState title="Aucun épisode pour le moment" text="Les épisodes seront publiés ici très bientôt." />
          ) : (
            <div className="g3">
              {podcasts.map((video) => (
                <VideoCard16x9 key={video.id} videoId={video.id} title={video.title}>
                  <div className="meta" style={{ marginTop: 12 }}>
                    <b>Keckson Media</b>{video.published ? ` · ${formatDate(video.published)}` : ""}
                  </div>
                  <h3 className="hd">{video.title}</h3>
                </VideoCard16x9>
              ))}
            </div>
          )}
        </Section>
      </main>
      <Footer />
    </>
  );
}
