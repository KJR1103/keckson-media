import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import Ticker from "@/components/Ticker";
import { Section, Placeholder, EmptyState } from "@/components/Section";
import { FeedUnavailable, VideoCard16x9, ShortCard9x16, WatchButton } from "@/components/VideoCards";
import Thumb from "@/components/Thumb";
import { getChannelVideos, getRencontreVideos, getHit10Videos, formatDate, truncate, shortsUrl } from "@/lib/youtube";

export const revalidate = 1800;

export default async function Home() {
  const [channel, rencontres, hits] = await Promise.all([
    getChannelVideos(),
    getRencontreVideos(),
    getHit10Videos(),
  ]);

  const latest = channel?.slice(0, 5) ?? [];
  const tickerItems = latest.map((v) => v.title);
  const lastRencontre = rencontres?.[0];
  const latestShorts = channel?.filter((v) => v.id && shortsUrl(v.id)) ?? [];
  const shorts = channel?.slice(0, 4) ?? [];
  const hitRows = hits?.slice(0, 5) ?? [];

  return (
    <>
      <Header />
      <Hero />
      <Ticker items={tickerItems} />
      <main className="w">
        <Section kicker="À la une" title="Actualités" href="/actualites" linkLabel="Toutes les actualités">
          {latest.length === 0 ? (
            <EmptyState title="Aucune vidéo pour le moment" text="Les dernières vidéos de la chaîne apparaîtront ici." />
          ) : (
            <div className="news">
              <article className="big">
                <div className="ph" style={{ height: 420 }}>
                  <Link href={`https://www.youtube.com/watch?v=${latest[0].id}`} target="_blank" rel="noopener noreferrer">
                    <Thumb videoId={latest[0].id} alt={latest[0].title} />
                  </Link>
                </div>
                <div className="meta" style={{ marginTop: 20 }}>
                  <b>Keckson Media</b> · {formatDate(latest[0].published)}
                </div>
                <h3 className="hd">{truncate(latest[0].title, 80)}</h3>
                <p style={{ color: "#A7B4C5", margin: 0 }}>
                  La vidéo à la une de la chaîne Keckson Media.
                </p>
              </article>
              {latest.slice(1, 5).map((v) => (
                <VideoCard16x9 key={v.id} videoId={v.id} title={v.title}>
                  <div className="meta" style={{ marginTop: 16 }}>
                    <b>Keckson Media</b> · {formatDate(v.published)}
                  </div>
                  <h3 className="hd">{truncate(v.title, 48)}</h3>
                </VideoCard16x9>
              ))}
            </div>
          )}
        </Section>

        <Section kicker="L'émission" title="Rencontre" href="/rencontre" linkLabel="Voir toutes les rencontres">
          {!rencontres || rencontres.length === 0 ? (
            <FeedUnavailable what="La dernière rencontre" />
          ) : (
            <div className="rc">
              <div className="ph">
                <Thumb videoId={rencontres[0].id} alt={rencontres[0].title} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
                <div className="meta">
                  <b>Dernière rencontre</b> · {formatDate(rencontres[0].published)}
                </div>
                <h3 className="hd">{truncate(rencontres[0].title, 60)}</h3>
                <p>L'interview complète est disponible sur notre chaîne YouTube.</p>
                <div>
                  <WatchButton href={`https://www.youtube.com/watch?v=${rencontres[0].id}`} />
                </div>
              </div>
            </div>
          )}
        </Section>

        <section className="sec" aria-label="Classement Hit 10">
          <div className="hit">
            <div className="lead">
              <div className="meta">
                <b>Classement mensuel</b>
              </div>
              <h2 className="hd">Hit 10</h2>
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
                  {hitRows.map((v, i) => (
                    <div className="row" key={v.id}>
                      <span className="n">{i + 1}</span>
                      <div>
                        <div className="t">{truncate(v.title, 48)}</div>
                        <div className="s">{formatDate(v.published)}</div>
                      </div>
                    </div>
                  ))}
                  <div style={{ paddingTop: 18 }}>
                    <Link className="more" href="/hit10">
                      Voir le classement complet
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        <Section kicker="Révélations" title="Talents" href="/talents" linkLabel="Découvrir les talents">
          <EmptyState title="Bientôt" text="Les talents révélés par Keckson Media seront présentés ici." />
          <div style={{ marginTop: 32 }}>
            <Link className="btn ghost" href="/talents#soumettre">
              Soumettre un talent
            </Link>
          </div>
        </Section>

        <Section kicker="Écouter et regarder" title="Podcasts et directs" href="/podcasts" linkLabel="Tout voir">
          {!channel || channel.length === 0 ? (
            <FeedUnavailable what="Les derniers épisodes" />
          ) : (
            <div className="pd">
              {shorts.map((v, i) => (
                <ShortCard9x16 key={v.id} videoId={v.id} title={truncate(v.title, 40)} />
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
