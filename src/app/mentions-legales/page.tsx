import Header from "@/components/Header";
import Footer from "@/components/Footer";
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
      <main className="w pg">
        <h1 className="hd pt" style={{ margin: "0 0 40px" }}>
          Mentions légales
        </h1>
        <div className="art">
          <p>
            <b style={{ color: "#F4F7FA" }}>Éditeur du site</b>
          </p>
          <p>Keckson Media — Conakry, Guinée.</p>
          <p>
            <b style={{ color: "#F4F7FA" }}>Hébergement</b>
          </p>
          <p>Ce site est hébergé sur une infrastructure cloud sécurisée.</p>
          <p>
            <b style={{ color: "#F4F7FA" }}>Propriété intellectuelle</b>
          </p>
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
