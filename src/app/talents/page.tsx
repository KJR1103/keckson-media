import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import TalentForm from "@/components/forms/TalentForm";
import { EmptyState } from "@/components/Section";
import { getPublishedTalents } from "@/lib/server/data";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 600;

export const metadata = pageMetadata({
  title: "Talents — révélations",
  description: "Découvrez les talents révélés par Keckson Media. Envoyez votre candidature ou recommandez un artiste.",
  path: "/talents",
});

export default async function Talents() {
  const talents = await getPublishedTalents();
  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Talents" }]} />
      <main className="w pg" id="main-content">
        <div className="meta"><b>Révélations</b></div>
        <h1 className="hd pt pageIn" style={{ margin: "12px 0 20px" }}>Talents</h1>
        <p className="pageLead pageIn">
          Keckson Media révèle la jeune scène guinéenne : musique, danse, humour, mode, création… Vous avez du talent
          ou vous en connaissez un ? Faites-le nous savoir.
        </p>

        <section className="sec listingSection" aria-labelledby="talents-title">
          <div className="sh rv">
            <div>
              <span>Sélection de la rédaction</span>
              <h2 className="hd" id="talents-title">Nos révélations</h2>
            </div>
            <a className="more" href="#soumettre">Proposer un talent →</a>
          </div>
          {talents.length === 0 ? (
            <EmptyState title="Bientôt nos premières révélations" text="Les talents sélectionnés par la rédaction seront présentés ici. Soyez le premier !" />
          ) : (
            <div className="tl">
              {talents.map((t) => (
                <article className="card talentCard rv" key={t.id}>
                  <div className="ph">
                    {t.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={t.photo_url} alt={t.artist_name} loading="lazy" />
                    ) : (
                      <span className="phFallback" aria-hidden="true">{t.artist_name.slice(0, 1)}</span>
                    )}
                    {t.discipline && <span className="catBadge">{t.discipline}</span>}
                  </div>
                  <h3 className="hd">{t.artist_name}</h3>
                  <p className="mutedText">{[t.style, t.city].filter(Boolean).join(" · ")}</p>
                  {t.links && (
                    <a className="more" href={t.links.split("\n")[0]} target="_blank" rel="noopener noreferrer">Découvrir →</a>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="sec" id="soumettre" aria-labelledby="submit-title">
          <div className="sh rv">
            <div>
              <span>Rejoindre</span>
              <h2 className="hd" id="submit-title">Soumettre un talent</h2>
            </div>
          </div>
          <p className="pageLead">
            Présentez votre propre candidature ou recommandez un artiste que vous connaissez. Chaque proposition est
            étudiée par la rédaction.
          </p>
          <TalentForm />
        </section>
      </main>
      <Footer />
    </>
  );
}
