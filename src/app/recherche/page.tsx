import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Recherche",
  description: "Recherchez articles, vidéos, rencontres, talents et podcasts sur Keckson Media.",
  path: "/recherche",
});

export default function Recherche() {
  return (
    <>
      <Header />
      <main className="w pg">
        <div className="meta">
          <b>Recherche</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Recherche
        </h1>
        <p style={{ color: "#A7B4C5", fontSize: 19, maxWidth: 620, margin: "0 0 48px" }}>
          Retrouvez articles, rencontres, talents et podcasts.
        </p>
        <div className="fm" style={{ gridTemplateColumns: "1fr" }}>
          <div>
            <label htmlFor="search">Votre recherche</label>
            <input id="search" type="search" placeholder="Rechercher…" disabled />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
