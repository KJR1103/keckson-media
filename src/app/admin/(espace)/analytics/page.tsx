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
        <p className="mutedText">La collecte Web Analytics est activée dans les paramètres du projet Vercel. Les chiffres réels (visiteurs uniques, pages vues, pages populaires, référents et pays) sont consultables dans le tableau de bord Vercel.</p>
        <p><a className="btn" href="https://vercel.com/dashboard" target="_blank" rel="noreferrer">Consulter les statistiques réelles ↗</a></p>
        <p className="mutedText">Cette page ne présente pas de chiffres simulés. Pour afficher les métriques directement ici, le composant de collecte officiel doit être intégré au code et une API de lecture sécurisée des statistiques doit être configurée.</p>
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
