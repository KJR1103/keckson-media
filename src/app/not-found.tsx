import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="w pg notFoundMain" id="main-content">
        <h1 className="hd pt">Page introuvable</h1>
        <p className="pageLead notFoundLead">
          La page que vous cherchez n'existe pas ou a été déplacée.
        </p>
        <Link className="btn" href="/">
          Retour à l'accueil
        </Link>
      </main>
      <Footer />
    </>
  );
}
