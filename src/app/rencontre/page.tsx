import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { FeedUnavailable, VideoCard16x9, WatchButton } from "@/components/VideoCards";
import Thumb from "@/components/Thumb";
import { getRencontreVideos, formatDate } from "@/lib/youtube";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 600;

export const metadata = pageMetadata({
  title: "Rencontre — l'interview",
  description: "L'émission qui met en lumière celles et ceux qui font la culture guinéenne : interviews et archives.",
  path: "/rencontre",
});

export default async function Rencontre() {
  const videos = await getRencontreVideos();
  const [last, ...archives] = videos ?? [];

  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Rencontre" }]} />
      <main className="w pg" id="main-content">
        <div className="meta">
          <b>L'émission</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Rencontre
        </h1>
        <p className="pageLead">
          L'interview qui met en lumière celles et ceux qui font la culture guinéenne.
        </p>

        {!videos || videos.length === 0 ? (
          <FeedUnavailable what="La dernière rencontre" />
        ) : (
          <>
            <div className="rc">
              <div className="ph">
                <Thumb videoId={last.id} alt={last.title} loading="eager" fetchPriority="high" />
              </div>
              <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
                <div className="meta">
                  <b>Dernière rencontre</b> · {formatDate(last.published)}
                </div>
                <h2 className="hd">{last.title}</h2>
                <p>L'interview complète est disponible sur notre chaîne YouTube.</p>
                <div>
                  <WatchButton href={`https://www.youtube.com/watch?v=${last.id}`} />
                </div>
              </div>
            </div>

            {archives.length > 0 && (
              <section className="sec">
                <div className="sh">
                  <div>
                    <span>Archives</span>
                    <h2 className="hd">Toutes les rencontres</h2>
                  </div>
                </div>
                <div className="g3">
                  {archives.map((v, i) => (
                    <VideoCard16x9 key={v.id} videoId={v.id} title={v.title}>
                      <div className="meta" style={{ marginTop: 16 }}>
                        <b>Épisode {archives.length - i}</b> · {formatDate(v.published)}
                      </div>
                      <h3 className="hd">{v.title}</h3>
                    </VideoCard16x9>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
