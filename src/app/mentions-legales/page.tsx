import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Mentions légales",
  description: "Mentions légales du site Keckson Media : éditeur, hébergement et propriété intellectuelle.",
  path: "/mentions-legales",
});

export default function MentionsLegales() {
  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Mentions légales" }]} />
      <main className="w pg" id="main-content">
        <h1 className="hd pt" style={{ margin: "0 0 40px" }}>
          Mentions légales
        </h1>
        <div className="art">
          <h2>Éditeur du site</h2>
          <p>Keckson Media — Conakry, Guinée.</p>
          <h2>Hébergement</h2>
          <p>Ce site est hébergé sur une infrastructure cloud sécurisée.</p>
          <h2>Propriété intellectuelle</h2>
          <p>
            L'ensemble des contenus (textes, images, vidéos, logos) est protégé. Toute reproduction
            sans autorisation préalable est interdite.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
