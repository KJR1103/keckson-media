import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "À propos",
  description: "Découvrez Keckson Media, la voix de la culture guinéenne : notre mission et nos émissions.",
  path: "/a-propos",
});

export default function APropos() {
  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "À propos" }]} />
      <main className="w pg" id="main-content">
        <div className="meta">
          <b>Le média</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          À propos
        </h1>
        <div className="art" style={{ paddingTop: 24 }}>
          <p>
            <b className="textStrong">Keckson Media est la voix de la culture guinéenne.</b>
          </p>
          <p>
            Média digital, Keckson Media raconte la culture qui bouge : actualités, interviews,
            classements musicaux et découvertes de talents. Notre mission est de donner la parole à
            toute une génération d'artistes et de créateurs.
          </p>
          <div className="q">La voix de la culture. 1er sur les news.</div>
          <p>
            Retrouvez nos émissions Rencontre et Hit 10, nos podcasts et nos directs sur YouTube et
            sur toutes nos pages.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
