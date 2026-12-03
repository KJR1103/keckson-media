import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { EmptyState } from "@/components/Section";

export default function Rencontre() {
  return (
    <>
      <Header />
      <main className="w pg">
        <div className="meta">
          <b>L'émission</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Rencontre
        </h1>
        <p style={{ color: "#A7B4C5", fontSize: 19, maxWidth: 620, margin: "0 0 48px" }}>
          L'interview qui met en lumière celles et ceux qui font la culture guinéenne.
        </p>
        <EmptyState title="Aucune rencontre pour le moment" text="Les interviews seront publiées ici très bientôt." />
      </main>
      <Footer />
    </>
  );
}
