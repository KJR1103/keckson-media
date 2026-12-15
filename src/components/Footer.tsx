import Link from "next/link";
import PartnersBand from "./PartnersBand";
import { ContactModalButton, PartnerModalButton, TalentModalButton } from "./forms/QuickForms";
import { CATEGORIES } from "@/lib/categories";

export default function Footer() {
  return (
    <>
    <PartnersBand />
    <footer className="ft">
      <div className="w">
        <div className="fg">
          <div>
            <span className="fl" role="img" aria-label="Logo Keckson Media" />
            <div className="hd" style={{ fontSize: 22 }}>
              La voix de la culture.
              <br />
              1er sur les news.
            </div>
          </div>
          <div>
            <h4>Rubriques</h4>
            <ul>
              <li><Link href="/actualites">Actualités</Link></li>
              {CATEGORIES.slice(0, 5).map((c) => (
                <li key={c.slug}><Link href={`/actualites/${c.slug}`}>{c.label}</Link></li>
              ))}
              <li><Link href="/talents">Talents</Link></li>
              <li><Link href="/agenda">Programmes TV</Link></li>
            </ul>
          </div>
          <div>
            <h4>Émissions</h4>
            <ul>
              <li><Link href="/rencontre">Rencontre</Link></li>
              <li><Link href="/hit10">Hit 10</Link></li>
              <li><Link href="/podcasts">Podcasts</Link></li>
              <li><a href="https://www.youtube.com/@keckson_media/live" target="_blank" rel="noopener noreferrer">Directs</a></li>
              <li><TalentModalButton className="footLink" label="Soumettre un talent" /></li>
            </ul>
          </div>
          <div>
            <h4>Suivre</h4>
            <ul>
              <li><a href="https://www.youtube.com/@keckson_media" target="_blank" rel="noopener noreferrer">YouTube</a></li>
              <li><ContactModalButton className="footLink" label="Contact" /></li>
              <li><Link href="/partenaires">Partenaires</Link></li>
              <li><PartnerModalButton className="footLink" label="Devenir partenaire" /></li>
              <li><Link href="/admin/connexion">Espace rédaction</Link></li>
            </ul>
          </div>
        </div>
        <div className="cp">
          <span>© {new Date().getFullYear()} Keckson Media</span>
          <span>
            <Link href="/mentions-legales">Mentions légales</Link> · <Link href="/confidentialite">Confidentialité</Link>
          </span>
        </div>
      </div>
    </footer>
    </>
  );
}
