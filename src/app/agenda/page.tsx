import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { EmptyState } from "@/components/Section";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Agenda",
  description: "Les rendez-vous et programmes à venir de Keckson Media : directs, émissions et événements.",
  path: "/agenda",
});

export default function Agenda() {
  return (
    <>
      <Header />
      <Breadcrumbs items={[{ name: "Accueil", href: "/" }, { name: "Agenda" }]} />
      <main className="w pg" id="main-content">
        <div className="meta">
          <b>Programmes TV</b>
        </div>
        <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
          Agenda
        </h1>
        <p className="pageLead">
          Les rendez-vous et programmes à venir de Keckson Media.
        </p>
        <EmptyState title="Aucun événement pour le moment" text="L'agenda sera publié ici très bientôt." />
      </main>
      <Footer />
    </>
  );
}
