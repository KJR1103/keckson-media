import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import Ticker from "@/components/Ticker";
import { Section, EmptyState } from "@/components/Section";
import { FeedUnavailable, VideoCard16x9, WatchButton } from "@/components/VideoCards";
import Thumb from "@/components/Thumb";
import {
  getChannelVideos,
  getRencontreVideos,
  getHit10Videos,
  getLiveState,
  formatDate,
} from "@/lib/youtube";

export const revalidate = 600;

export default async function Home() {
  const [channel, rencontres, hits, live] = await Promise.all([
    getChannelVideos(),
    getRencontreVideos(),
    getHit10Videos(),
    getLiveState(),
  ]);

  const latest = channel?.slice(0, 6) ?? [];
  const featured = latest[0] ?? null;
  const newsVideos = latest.slice(1, 6);
  const tickerItems = latest.map((video) => video.title);
  const usedIds = new Set(latest.map((video) => video.id));
  const rencontreFeatured = rencontres?.find((video) => !usedIds.has(video.id)) ?? null;

  if (rencontreFeatured) usedIds.add(rencontreFeatured.id);

  const hitRows = hits?.filter((video) => !usedIds.has(video.id)).slice(0, 5) ?? [];
  hitRows.forEach((video) => usedIds.add(video.id));
  const podcastVideos = channel?.filter((video) => !usedIds.has(video.id)).slice(0, 3) ?? [];
  const hasLive = live.liveNow.length > 0;

  return (
    <>
      <Header />
      <Hero featured={featured} />
      {hasLive ? (
        <a href="/podcasts" className="tick isLive" aria-label="Voir les directs en cours">
          <b>EN DIRECT</b>
          <div className="runWrap">
            <div className="run">
              {[...live.liveNow, ...live.liveNow].map((video, index) => (
                <span key={`${video.id}-${index}`} aria-hidden={index >= live.liveNow.length}>
                  Direct en cours : {video.title}
                </span>
              ))}
            </div>
          </div>
        </a>
      ) : (
        <Ticker items={tickerItems} />
      )}
      <main className="w" id="main-content">
        <Section kicker="À la une" title="Actualités" href="/actualites" linkLabel="Toutes les actualités">
          {newsVideos.length === 0 ? (
            <EmptyState title="Nouvelles vidéos à venir" text="Retrouvez la dernière publication dans le reportage à la une." />
          ) : (
            <div className="news">
              <article className="big">
                <Link className="ph" href={`/videos/${encodeURIComponent(newsVideos[0].id)}`} aria-label={`Voir la vidéo : ${newsVideos[0].title}`}>
                  <Thumb videoId={newsVideos[0].id} alt="" />
                </Link>
                <div className="meta" style={{ marginTop: 12 }}>
                  <b>Keckson Media</b> · {formatDate(newsVideos[0].published)}
                </div>
                <h3 className="hd">{newsVideos[0].title}</h3>
                <p className="mutedText">La dernière publication de la chaîne Keckson Media.</p>
              </article>
              {newsVideos.slice(1).map((video) => (
                <VideoCard16x9 key={video.id} videoId={video.id} title={video.title}>
                  <div className="meta" style={{ marginTop: 12 }}>
                    <b>Keckson Media</b> · {formatDate(video.published)}
                  </div>
                  <h3 className="hd">{video.title}</h3>
                </VideoCard16x9>
              ))}
            </div>
          )}
        </Section>

        <Section kicker="L&apos;émission" title="Rencontre" href="/rencontre" linkLabel="Voir toutes les rencontres">
          {!rencontreFeatured ? (
            <FeedUnavailable what="Les nouvelles rencontres" />
          ) : (
            <div className="rc">
              <Link className="ph" href={`/videos/${encodeURIComponent(rencontreFeatured.id)}`} aria-label={`Voir la vidéo : ${rencontreFeatured.title}`}>
                <Thumb videoId={rencontreFeatured.id} alt="" />
              </Link>
              <div className="rcCopy">
                <div className="meta">
                  <b>Dernière rencontre</b> · {formatDate(rencontreFeatured.published)}
                </div>
                <h3 className="hd">{rencontreFeatured.title}</h3>
                <p>L&apos;interview complète est disponible sur notre chaîne YouTube.</p>
                <WatchButton href={`https://www.youtube.com/watch?v=${encodeURIComponent(rencontreFeatured.id)}`} />
              </div>
            </div>
          )}
        </Section>

        <section className="sec" aria-labelledby="home-hit10-title">
          <div className="hit">
            <div className="lead">
              <div className="meta">
                <b>Classement mensuel</b>
              </div>
              <h2 className="hd" id="home-hit10-title">Hit 10</h2>
              <p>Les dix titres qui font vibrer la Guinée ce mois-ci.</p>
              <Link className="btn ghost" href="/hit10">
                Voir le classement
              </Link>
            </div>
            <div>
              {hitRows.length === 0 ? (
                <EmptyState title="Classement en préparation" text="Le Hit 10 de ce mois sera publié très bientôt." />
              ) : (
                <>
                  {hitRows.map((video, index) => (
                    <a
                      className="row"
                      key={video.id}
                      href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span className="n">{index + 1}</span>
                      <span>
                        <span className="t">{video.title}</span>
                        <span className="s">{formatDate(video.published)}</span>
                      </span>
                    </a>
                  ))}
                  <div className="homeLinks">
                    <Link className="more" href="/hit10">Voir le classement complet</Link>
                    <Link className="more" href="/videos">Voir toutes les vidéos</Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        <Section kicker="Révélations" title="Talents" href="/talents" linkLabel="Découvrir les talents">
          <EmptyState title="Bientôt" text="Les talents révélés par Keckson Media seront présentés ici." />
          <div className="talentAction">
            <Link className="btn ghost" href="/talents#soumettre">Soumettre un talent</Link>
          </div>
        </Section>

        <Section kicker="Écouter et regarder" title="Podcasts et directs" href="/podcasts" linkLabel="Tout voir">
          {hasLive ? (
            <div className="pd">
              {live.liveNow.map((video) => (
                <article className="card" key={video.id}>
                  <div className="ph">
                    <span className="l"><i aria-hidden="true" />EN DIRECT</span>
                    <Thumb videoId={video.id} alt={video.title} />
                  </div>
                  <h3 className="hd">{video.title}</h3>
                  <a className="more" href="https://www.youtube.com/@Keckson_Media/live" target="_blank" rel="noopener noreferrer">
                    Regarder le direct
                  </a>
                </article>
              ))}
            </div>
          ) : podcastVideos.length === 0 ? (
            <FeedUnavailable what="Les nouveaux épisodes" />
          ) : (
            <div className="pd">
              {podcastVideos.map((video) => (
                <VideoCard16x9 key={video.id} videoId={video.id} title={video.title}>
                  <div className="meta" style={{ marginTop: 12 }}>
                    <b>Keckson Media</b> · {formatDate(video.published)}
                  </div>
                  <h3 className="hd">{video.title}</h3>
                </VideoCard16x9>
              ))}
            </div>
          )}
        </Section>

        <div className="ad">Espace partenaire</div>
      </main>
      <Footer />
    </>
  );
}
