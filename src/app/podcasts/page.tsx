import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Section, EmptyState } from "@/components/Section";

export default function Podcasts() {
  return (
    <>
      <Header />
      <main className="w pg">
        <div className="meta">
          <b>Écouter et regarder</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Podcasts et directs
        </h1>
        <p style={{ color: "#A7B4C5", fontSize: 19, maxWidth: 620, margin: "0 0 48px" }}>
          Les épisodes et les directs de Keckson Media.
        </p>
        <Section kicker="Écouter" title="Podcasts">
          <EmptyState title="Aucun podcast pour le moment" text="Les épisodes seront publiés ici très bientôt." />
        </Section>
      </main>
      <Footer />
    </>
  );
}
