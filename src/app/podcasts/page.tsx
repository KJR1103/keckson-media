import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Section, EmptyState } from "@/components/Section";
import LiveBanner from "@/components/LiveBanner";
import Thumb from "@/components/Thumb";
import { getLiveState, getChannelVideos } from "@/lib/youtube";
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
      <main className="w pg">
        <div className="meta">
          <b>Écouter et regarder</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Podcasts et directs
        </h1>
        <p style={{ color: "#A7B4C5", fontSize: 19, maxWidth: 620, margin: "0 0 48px" }}>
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
              {podcasts.map((v) => (
                <article className="card" key={v.id}>
                  <div className="ph" style={{ aspectRatio: "16 / 9", height: "auto" }}>
                    <Thumb videoId={v.id} alt={v.title} />
                  </div>
                  <h3 className="hd" style={{ fontSize: 20, margin: "14px 0 8px" }}>
                    {v.title}
                  </h3>
                  <a
                    className="more"
                    href={`https://www.youtube.com/watch?v=${v.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Regarder sur YouTube
                  </a>
                </article>
              ))}
            </div>
          )}
        </Section>
      </main>
      <Footer />
    </>
  );
}
