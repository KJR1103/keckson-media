import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contact",
  description: "Contactez la rédaction de Keckson Media pour toute question, suggestion ou collaboration.",
  path: "/contact",
});

export default function Contact() {
  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Contact" }]} />
      <main className="w pg" id="main-content">
        <div className="meta">
          <b>Nous écrire</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Contact
        </h1>
        <div className="fm">
          <div>
            <label htmlFor="c1">Nom</label>
            <input id="c1" type="text" disabled />
          </div>
          <div>
            <label htmlFor="c2">Email</label>
            <input id="c2" type="email" disabled />
          </div>
          <div className="full">
            <label htmlFor="c3">Message</label>
            <textarea id="c3" rows={4} disabled />
          </div>
          <div className="full">
            <span className="btn" style={{ opacity: 0.6, pointerEvents: "none" }}>
              Formulaire bientôt ouvert
            </span>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
