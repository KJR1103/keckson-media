import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { SITE_URL, absoluteUrl } from "@/lib/seo";

export const metadata = { title: "Référencement SEO" };

const checks = [
  { label: "URL canonique du site", detail: "Toutes les URL SEO sont construites à partir du domaine officiel.", href: SITE_URL },
  { label: "Fichier robots.txt", detail: "Le site est accessible aux robots ; l'espace d'administration et les API sont exclus.", href: absoluteUrl("/robots.txt") },
  { label: "Sitemap XML", detail: "Pages publiques, catégories, articles publiés et vidéos sont déclarés.", href: absoluteUrl("/sitemap.xml") },
  { label: "Flux RSS", detail: "Flux des dernières vidéos de la chaîne Keckson Media.", href: absoluteUrl("/feed.xml") },
];

export default async function SeoAdminPage() {
  const user = await requireUser();
  if (!user.isOwner) redirect("/admin");

  return (
    <>
      <header className="admHead">
        <div>
          <span className="kickLine">Visibilité du média</span>
          <h1 className="hd">Référencement SEO</h1>
        </div>
        <Link className="btn" href="/">Voir le site ↗</Link>
      </header>

      <section className="admCard">
        <div className="cardHead"><h2>Configuration technique du site</h2></div>
        <p className="mutedText">Ces éléments sont générés par le site. Ouvre chaque ressource pour vérifier son contenu publié.</p>
        <ul className="rowList">
          {checks.map((item) => (
            <li key={item.label}>
              <div>
                <b>{item.label}</b>
                <small>{item.detail}</small>
              </div>
              <a className="btn small" href={item.href} target="_blank" rel="noreferrer">Vérifier ↗</a>
            </li>
          ))}
        </ul>
      </section>

      <section className="admCard">
        <div className="cardHead"><h2>Outils pour les moteurs de recherche</h2></div>
        <ul className="rowList">
          <li><div><b>Google Search Console</b><small>Déclarer le domaine, envoyer le sitemap, suivre l'indexation et les requêtes.</small></div><a className="btn small" href="https://search.google.com/search-console" target="_blank" rel="noreferrer">Ouvrir ↗</a></li>
          <li><div><b>Bing Webmaster Tools</b><small>Suivre l'indexation sur Bing et les moteurs qui utilisent son index.</small></div><a className="btn small" href="https://www.bing.com/webmasters/" target="_blank" rel="noreferrer">Ouvrir ↗</a></li>
          <li><div><b>Test des résultats enrichis Google</b><small>Contrôler les données structurées Schema.org présentes sur les pages.</small></div><a className="btn small" href="https://search.google.com/test/rich-results" target="_blank" rel="noreferrer">Tester ↗</a></li>
          <li><div><b>Test d'indexation et d'accessibilité</b><small>Vérifier qu'une URL publique peut être explorée par Google.</small></div><a className="btn small" href="https://pagespeed.web.dev/" target="_blank" rel="noreferrer">PageSpeed ↗</a></li>
        </ul>
      </section>

      <section className="admCard">
        <div className="cardHead"><h2>Règles éditoriales SEO</h2></div>
        <ul className="checks">
          <li className="ok">✓ Chaque page publique doit avoir un titre et une description uniques.</li>
          <li className="ok">✓ Les pages d'articles doivent rester accessibles par une URL stable et un contenu lisible.</li>
          <li className="ok">✓ Les pages privées d'administration ne doivent pas être indexées.</li>
          <li className="ok">✓ Les images importantes doivent avoir un texte alternatif descriptif.</li>
          <li className="ko">À faire dans Google Search Console : valider la propriété du domaine et soumettre /sitemap.xml.</li>
          <li className="ko">À faire dans Bing Webmaster Tools : valider le domaine et importer le sitemap.</li>
        </ul>
      </section>

      <p className="mutedText">Domaine canonique actuellement configuré : <a href={SITE_URL} target="_blank" rel="noreferrer">{SITE_URL}</a>. Les données de classement et d'indexation sont fournies par Google et Bing dans leurs propres consoles ; elles ne sont pas inventées ni simulées ici.</p>
    </>
  );
}
