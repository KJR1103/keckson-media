import Header from "@/components/Header";
import Footer from "@/components/Footer";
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
      <main className="w pg">
        <h1 className="hd pt" style={{ margin: "0 0 40px" }}>
          Confidentialité
        </h1>
        <div className="art">
          <p>
            <b style={{ color: "#F4F7FA" }}>Données collectées</b>
          </p>
          <p>
            Keckson Media collecte uniquement les données nécessaires au fonctionnement du site et à
            la réception de vos messages (formulaires de contact et de candidature).
          </p>
          <p>
            <b style={{ color: "#F4F7FA" }}>Utilisation des données</b>
          </p>
          <p>
            Vos données ne sont jamais vendues ni transmises à des tiers. Elles servent uniquement à
            traiter vos demandes.
          </p>
          <p>
            <b style={{ color: "#F4F7FA" }}>Vos droits</b>
          </p>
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
