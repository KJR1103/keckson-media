import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import Ticker from "@/components/Ticker";
import { Section, Placeholder, EmptyState } from "@/components/Section";

export default function Home() {
  return (
    <>
      <Header />
      <Hero />
      <Ticker items={["Bienvenue sur Keckson Media"]} />
      <main className="w">
        <Section kicker="À la une" title="Actualités" href="/actualites" linkLabel="Toutes les actualités">
          <div className="news">
            <article className="big">
              <Placeholder label="Photo" />
              <div className="meta" style={{ marginTop: 20 }}>
                <b>Keckson Media</b> · Bientôt
              </div>
              <h3 className="hd">Les actualités arrivent</h3>
              <p style={{ color: "#A7B4C5", margin: 0 }}>
                Les articles seront publiés ici dès la mise en place de la rédaction.
              </p>
            </article>
          </div>
        </Section>

        <Section kicker="L'émission" title="Rencontre" href="/rencontre" linkLabel="Voir toutes les rencontres">
          <div className="rc">
            <Placeholder label="Vidéo YouTube de l'invité" />
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <div className="meta">
                <b>Dernière rencontre</b> · Bientôt
              </div>
              <h3 className="hd">Rencontre</h3>
              <p>
                L'interview de la semaine sera diffusée ici, avec les invités qui font la culture
                guinéenne.
              </p>
              <div>
                <Link className="btn" href="/rencontre">
                  Découvrir l'émission
                </Link>
              </div>
            </div>
          </div>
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
              {[1, 2, 3, 4, 5].map((n) => (
                <div className="row" key={n}>
                  <span className="n">{n}</span>
                  <div>
                    <div className="t">Bientôt en ligne</div>
                    <div className="s">Classement du mois</div>
                  </div>
                </div>
              ))}
              <div style={{ paddingTop: 18 }}>
                <Link className="more" href="/hit10">
                  Voir le classement complet
                </Link>
              </div>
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
          <div className="pd">
            <article>
              <div className="ph">
                <span className="l">
                  <i />
                  LIVE
                </span>
                <em>Direct en cours</em>
              </div>
              <h3 className="hd" style={{ fontSize: 22, margin: "16px 0 0" }}>
                Le direct Keckson Media
              </h3>
            </article>
          </div>
        </Section>

        <div className="ad">Espace partenaire</div>
      </main>
      <Footer />
    </>
  );
}
