import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { Section } from "@/components/Section";
import { FeedUnavailable, VideoCard16x9 } from "@/components/VideoCards";
import { getHit10Videos, formatDate } from "@/lib/youtube";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 600;

export const metadata = pageMetadata({
  title: "Hit 10 — le classement mensuel",
  description: "Les vidéos du Hit 10 de Keckson Media, présentées dans l’ordre éditorial de la playlist.",
  path: "/hit10",
});

export default async function Hit10() {
  const videos = (await getHit10Videos())?.slice(0, 10) ?? [];

  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Hit 10" }]} />
      <main className="w pg" id="main-content">
        <div className="meta"><b>Classement mensuel</b></div>
        <h1 className="hd pt pageTitle">Hit 10</h1>
        <p className="pageLead">Les dix titres mis en avant par Keckson Media ce mois-ci.</p>
        <a
          className="btn ghost"
          href="https://www.youtube.com/@keckson_media/shorts"
          target="_blank"
          rel="noopener noreferrer"
        >
          Voir les Shorts sur YouTube
        </a>

        <Section kicker="Sélection Keckson Media" title="Les titres du Hit 10">
          {videos.length === 0 ? (
            <FeedUnavailable what="Le classement Hit 10" />
          ) : (
            <div className="g3">
              {videos.map((video, index) => (
                <VideoCard16x9 key={video.id} videoId={video.id} title={video.title} rank={index + 1} priority={index === 0}>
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
