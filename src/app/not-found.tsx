import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="w pg" style={{ textAlign: "center", padding: "120px 20px" }}>
        <h1 className="hd pt">Page introuvable</h1>
        <p style={{ color: "#A7B4C5", fontSize: 19, margin: "16px 0 32px" }}>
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
