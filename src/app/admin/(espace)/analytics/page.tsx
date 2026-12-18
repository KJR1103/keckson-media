import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/server/auth";

export const metadata = { title: "Audience et statistiques" };

export default async function AnalyticsAdminPage() {
  const user = await requireUser();
  if (!user.isOwner) redirect("/admin");

  return (
    <>
      <header className="admHead">
        <div>
          <span className="kickLine">Mesure de l'audience</span>
          <h1 className="hd">Audience & statistiques</h1>
        </div>
        <a className="btn" href="https://vercel.com/dashboard" target="_blank" rel="noreferrer">Ouvrir Vercel ↗</a>
      </header>
      <section className="admCard">
        <div className="cardHead"><h2>Vercel Web Analytics</h2><span className="pill s-publie">Activé sur le projet</span></div>
        <p className="mutedText">La collecte Web Analytics est activée dans le projet Vercel et le composant officiel est maintenant intégré au site. Les pages publiques sont suivies ; les routes d'administration et les API sont exclues. Les premières données peuvent nécessiter un délai avant leur apparition dans le tableau de bord.</p>
        <p><a className="btn" href="https://vercel.com/dashboard" target="_blank" rel="noreferrer">Consulter les statistiques réelles ↗</a></p>
        <p className="mutedText">Cette page ne présente aucun chiffre simulé. Les métriques détaillées sont consultables dans Vercel ; leur affichage ici nécessiterait une API de lecture autorisée distincte.</p>
      </section>
      <section className="admCard">
        <div className="cardHead"><h2>Comment lire les indicateurs</h2></div>
        <ul className="checks">
          <li className="ok"><b>Visiteurs uniques</b> — nombre estimé de visiteurs distincts sur la période.</li>
          <li className="ok"><b>Pages vues</b> — nombre total de pages consultées.</li>
          <li className="ok"><b>Top pages</b> — contenus qui attirent le plus de visites.</li>
          <li className="ok"><b>Référents</b> — sources externes qui amènent les visiteurs.</li>
          <li className="ok"><b>Pays et appareils</b> — répartition géographique et types d'appareils, selon les données disponibles.</li>
        </ul>
      </section>
      <p className="mutedText">Le tableau de bord public reste accessible via <Link href="/">le site Keckson Media</Link>.</p>
    </>
  );
}
