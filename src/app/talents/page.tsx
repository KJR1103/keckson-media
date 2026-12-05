import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { Section, EmptyState } from "@/components/Section";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Talents — révélations",
  description: "Découvrez les talents révélés par Keckson Media et soumettez votre candidature d'artiste.",
  path: "/talents",
});

export default function Talents() {
  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Talents" }]} />
      <main className="w pg" id="main-content">
        <div className="meta">
          <b>Révélations</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Talents
        </h1>
        <p className="pageLead">
          Keckson Media révèle la jeune scène guinéenne.
        </p>
        <EmptyState title="Aucun talent pour le moment" text="Les talents seront présentés ici très bientôt." />

        <Section kicker="Rejoindre" title="Soumettre un talent">
          <div className="fm">
            <div>
              <label htmlFor="f1">Nom d'artiste</label>
              <input id="f1" type="text" disabled />
            </div>
            <div>
              <label htmlFor="f2">Ville</label>
              <input id="f2" type="text" disabled />
            </div>
            <div>
              <label htmlFor="f3">Style musical</label>
              <input id="f3" type="text" disabled />
            </div>
            <div>
              <label htmlFor="f4">Lien YouTube ou Spotify</label>
              <input id="f4" type="text" disabled />
            </div>
            <div className="full">
              <label htmlFor="f5">Présentation</label>
              <textarea id="f5" rows={4} disabled />
            </div>
            <div className="full">
              <span className="btn" style={{ opacity: 0.6, pointerEvents: "none" }}>
                Formulaire bientôt ouvert
              </span>
            </div>
          </div>
        </Section>
      </main>
      <Footer />
    </>
  );
}
