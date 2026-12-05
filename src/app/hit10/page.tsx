import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { FeedUnavailable, WatchButton } from "@/components/VideoCards";
import Thumb from "@/components/Thumb";
import { getHit10Videos, formatDate, truncate, shortsUrl } from "@/lib/youtube";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 600;

export const metadata = pageMetadata({
  title: "Hit 10 — le classement mensuel",
  description: "Les dix titres qui font vibrer la Guinée ce mois-ci : classement, Shorts et archives du Hit 10.",
  path: "/hit10",
});

export default async function Hit10() {
  const videos = await getHit10Videos();
  const shorts = videos?.slice(0, 10) ?? [];

  return (
    <>
      <Header />
      <main className="w pg">
        <div className="hit">
          <div className="lead">
            <div className="meta">
              <b>Classement mensuel</b>
            </div>
            <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
              Hit 10
            </h1>
            <p>Les dix titres qui font vibrer la Guinée.</p>
            <a
              className="btn ghost"
              href="https://www.youtube.com/@keckson_media/shorts"
              target="_blank"
              rel="noopener noreferrer"
            >
              Voir tous les Shorts
            </a>
          </div>
          <div>
            {!videos || videos.length === 0 ? (
              <FeedUnavailable what="Le classement Hit 10" />
            ) : (
              videos.slice(0, 10).map((v, i) => (
                <a
                  className="row"
                  key={v.id}
                  href={shortsUrl(v.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: "flex" }}
                >
                  <span className="n">{i + 1}</span>
                  <div>
                    <div className="t">{truncate(v.title, 48)}</div>
                    <div className="s">{formatDate(v.published)}</div>
                  </div>
                </a>
              ))
            )}
          </div>
        </div>

        {shorts.length > 0 && (
          <section className="sec">
            <div className="sh">
              <div>
                <span>En vidéo</span>
                <h2 className="hd">Les Shorts du Hit 10</h2>
              </div>
            </div>
            <div className="g3">
              {shorts.slice(0, 6).map((v) => (
                <article className="card" key={v.id}>
                  <div className="ph" style={{ aspectRatio: "9 / 16", height: "auto" }}>
                    <Thumb videoId={v.id} alt={v.title} />
                  </div>
                  <h3 className="hd" style={{ fontSize: 20, margin: "14px 0 8px" }}>
                    {truncate(v.title, 40)}
                  </h3>
                  <WatchButton href={shortsUrl(v.id)} />
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
