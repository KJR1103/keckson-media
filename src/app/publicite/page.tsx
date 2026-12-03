import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { EmptyState } from "@/components/Section";

export default function Publicite() {
  return (
    <>
      <Header />
      <main className="w pg">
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
