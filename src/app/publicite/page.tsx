import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { EmptyState } from "@/components/Section";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Publicité et partenariats",
  description: "Associez votre marque à Keckson Media : formats de visibilité, partenariats et dossier annonceurs.",
  path: "/publicite",
});

export default function Publicite() {
  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Publicité et partenariats" }]} />
      <main className="w pg" id="main-content">
        <div className="meta">
          <b>Espace partenaires</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Publicité et partenariats
        </h1>
        <div className="art" style={{ paddingTop: 24 }}>
          <p>
            Vous souhaitez accompagner Keckson Media ? Nous proposons des formats de visibilité sur
            tous nos supports : site, YouTube, réseaux sociaux et émissions.
          </p>
          <div className="q">Votre marque au cœur de la culture</div>
          <p>
            Écrivez-nous via la page contact pour recevoir notre dossier de partenariat et nos
            offres.
          </p>
        </div>
        <section className="sec">
          <EmptyState title="Dossier en préparation" text="Les formats détaillés seront présentés ici très bientôt." />
        </section>
      </main>
      <Footer />
    </>
  );
}
