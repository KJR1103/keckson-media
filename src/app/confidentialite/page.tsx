import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Confidentialité",
  description: "Politique de confidentialité de Keckson Media : données collectées, usage et vos droits.",
  path: "/confidentialite",
});

export default function Confidentialite() {
  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Confidentialité" }]} />
      <main className="w pg" id="main-content">
        <h1 className="hd pt" style={{ margin: "0 0 40px" }}>
          Confidentialité
        </h1>
        <div className="art">
          <h2>Données collectées</h2>
          <p>
            Keckson Media collecte uniquement les données nécessaires au fonctionnement du site et à
            la réception de vos messages (formulaires de contact et de candidature).
          </p>
          <h2>Utilisation des données</h2>
          <p>
            Vos données ne sont jamais vendues ni transmises à des tiers. Elles servent uniquement à
            traiter vos demandes.
          </p>
          <h2>Vos droits</h2>
          <p>
            Vous pouvez demander l'accès, la rectification ou la suppression de vos données via la
            page contact.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
