import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Section, EmptyState } from "@/components/Section";

export default function Actualites() {
  return (
    <>
      <Header />
      <main className="w pg">
        <div className="meta">
          <b>Keckson Media</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Actualités
        </h1>
        <p style={{ color: "#A7B4C5", fontSize: 19, maxWidth: 620, margin: "0 0 48px" }}>
          Toute l'actualité de la culture guinéenne, au quotidien.
        </p>
        <EmptyState title="Aucun article pour le moment" text="Les articles seront publiés ici très bientôt." />
      </main>
      <Footer />
    </>
  );
}
