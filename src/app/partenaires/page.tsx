import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import PartnerForm from "@/components/forms/PartnerForm";
import { getActivePartners } from "@/lib/server/data";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 600;

export const metadata = pageMetadata({
  title: "Partenaires",
  description: "Nos partenaires et nos offres : sponsoring d'émission, publicité, contenu de marque. Devenez partenaire de Keckson Media.",
  path: "/partenaires",
});

const OFFERS = [
  { n: "01", t: "Sponsoring d'émission", d: "Associez votre marque à Rencontre, au Hit 10 ou à nos directs : citation, habillage et visibilité à l'écran." },
  { n: "02", t: "Publicité digitale", d: "Bannières sur le site, intégrations dans nos vidéos YouTube et relais sur nos réseaux sociaux." },
  { n: "03", t: "Contenu de marque", d: "Reportages, interviews et formats sur mesure racontés avec le ton Keckson Media." },
  { n: "04", t: "Couverture d'événement", d: "Concerts, lancements, festivals : captation, interviews et diffusion auprès de notre communauté." },
];

export default async function Partenaires() {
  const partners = await getActivePartners();
  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Partenaires" }]} />
      <main className="w pg" id="main-content">
        <div className="meta"><b>Espace partenaires</b></div>
        <h1 className="hd pt pageIn" style={{ margin: "12px 0 20px" }}>Partenaires</h1>
        <p className="pageLead pageIn">
          Keckson Media accompagne les marques, institutions et organisateurs qui veulent parler à la jeunesse guinéenne
          et à la diaspora. Découvrez nos partenaires et proposez-nous votre projet.
        </p>

        <section className="sec" aria-labelledby="our-partners">
          <div className="sh rv">
            <div>
              <span>Ils nous accompagnent</span>
              <h2 className="hd" id="our-partners">Nos partenaires</h2>
            </div>
          </div>
          {partners.length === 0 ? (
            <div className="empty rv">
              <h3 className="hd">Votre marque pourrait être la première</h3>
              <p>Rejoignez l&apos;aventure Keckson Media dès aujourd&apos;hui.</p>
            </div>
          ) : (
            <div className="partnerGrid">
              {partners.map((p) => {
                const inner = (
                  <>
                    {p.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.logo_url} alt="" loading="lazy" />
                    ) : (
                      <span className="pName">{p.name}</span>
                    )}
                    <b>{p.name}</b>
                  </>
                );
                return p.website ? (
                  <a key={p.id} className="partnerTile rv" href={p.website} target="_blank" rel="noopener noreferrer sponsored">{inner}</a>
                ) : (
                  <div key={p.id} className="partnerTile rv">{inner}</div>
                );
              })}
            </div>
          )}
        </section>

        <section className="sec" aria-labelledby="offers-title">
          <div className="sh rv">
            <div>
              <span>Nos offres</span>
              <h2 className="hd" id="offers-title">Travailler avec nous</h2>
            </div>
          </div>
          <div className="offers">
            {OFFERS.map((o) => (
              <article className="offer rv" key={o.n}>
                <span className="n">{o.n}</span>
                <h3 className="hd">{o.t}</h3>
                <p>{o.d}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="sec" id="devenir-partenaire" aria-labelledby="become-title">
          <div className="sh rv">
            <div>
              <span>Formulaire</span>
              <h2 className="hd" id="become-title">Devenir partenaire</h2>
            </div>
          </div>
          <p className="pageLead">Remplissez ce formulaire : votre demande arrive directement à notre équipe, qui vous répond sous 48 h.</p>
          <PartnerForm />
        </section>
      </main>
      <Footer />
    </>
  );
}
