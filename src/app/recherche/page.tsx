import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { EmptyState } from "@/components/Section";
import { VideoCard16x9 } from "@/components/VideoCards";
import { getChannelVideos, formatDate } from "@/lib/youtube";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Recherche",
  description: "Recherchez les vidéos publiées sur la chaîne Keckson Media.",
  path: "/recherche",
  index: false,
});

type SearchPageProps = { searchParams: Promise<{ q?: string | string[] }> };

export default async function Recherche({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const rawQuery = Array.isArray(q) ? q[0] : q;
  const query = rawQuery?.trim().slice(0, 100) ?? "";
  const videos = query ? await getChannelVideos() : [];
  const normalizedQuery = query.toLocaleLowerCase("fr-FR");
  const matches = (videos ?? []).filter((video) =>
    `${video.title} ${video.description ?? ""}`.toLocaleLowerCase("fr-FR").includes(normalizedQuery),
  );

  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Recherche" }]} />
      <main className="w pg" id="main-content">
        <div className="meta"><b>Recherche</b></div>
        <h1 className="hd pt pageTitle">Rechercher une vidéo</h1>
        <form className="fm searchForm" method="get" action="/recherche">
          <div className="searchField">
            <label htmlFor="search-query">Mots-clés</label>
            <input
              id="search-query"
              name="q"
              type="search"
              maxLength={100}
              placeholder="Titre ou sujet"
              defaultValue={query}
            />
          </div>
          <button className="btn" type="submit">Rechercher</button>
        </form>

        {query && (
          <section className="searchResults" aria-labelledby="search-results-title">
            <h2 className="hd" id="search-results-title">Résultats pour « {query} »</h2>
            {matches.length === 0 ? (
              <EmptyState title="Aucun résultat" text="Aucune vidéo de la chaîne ne correspond à ces mots-clés." />
            ) : (
              <div className="g3">
                {matches.map((video, index) => (
                  <VideoCard16x9 key={video.id} videoId={video.id} title={video.title} priority={index === 0}>
                    <div className="meta" style={{ marginTop: 12 }}>
                      <b>Keckson Media</b>{video.published ? ` · ${formatDate(video.published)}` : ""}
                    </div>
                    <h3 className="hd">{video.title}</h3>
                  </VideoCard16x9>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
