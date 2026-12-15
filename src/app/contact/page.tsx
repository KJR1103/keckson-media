import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import ContactForm from "@/components/forms/ContactForm";
import { pageMetadata } from "@/lib/seo";
import { PartnerModalButton } from "@/components/forms/QuickForms";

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
        <div className="meta"><b>Nous écrire</b></div>
        <h1 className="hd pt pageIn" style={{ margin: "12px 0 20px" }}>Contact</h1>
        <p className="pageLead pageIn">
          Une info, une suggestion de sujet, une question ? Écrivez-nous. Pour un partenariat, utilisez plutôt le{" "}
          <PartnerModalButton className="more linkLike" label="formulaire partenaires" />.
        </p>
        <ContactForm />
      </main>
      <Footer />
    </>
  );
}
