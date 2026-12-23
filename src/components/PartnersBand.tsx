import { PartnerModalButton } from "./forms/QuickForms";
import { getActivePartners } from "@/lib/server/data";

type Partners = Awaited<ReturnType<typeof getActivePartners>>;

/** Phrase, titre et logos défilants, identiques sous « Dernière minute » et au-dessus du pied de page. */
function PartnersMarquee({ partners, titleId }: { partners: Partners; titleId: string }) {
  // Défilement sans saut : une moitié (logos répétés jusqu'à remplir la bande), puis la même moitié une seconde fois.
  const half = Array.from({ length: Math.ceil(6 / partners.length) }, () => partners).flat();
  const loop = [...half, ...half];
  return (
    <>
      <div className="partnersHead">
        <span className="kickLine">Ils nous font confiance</span>
        <h2 className="hd" id={titleId}>Nos partenaires</h2>
      </div>
      <div className="marquee" aria-label="Logos des partenaires">
        <div className="marqueeTrack">
          {loop.map((p, i) => {
            const logo = p.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.logo_url} alt={p.name} loading="lazy" />
            ) : (
              <span className="pName">{p.name}</span>
            );
            const hidden = i >= partners.length;
            return p.website ? (
              <a key={`${p.id}-${i}`} className="pLogo" href={p.website} target="_blank" rel="noopener noreferrer sponsored" aria-hidden={hidden || undefined} tabIndex={hidden ? -1 : undefined} title={p.name}>
                {logo}
              </a>
            ) : (
              <span key={`${p.id}-${i}`} className="pLogo" aria-hidden={hidden || undefined} title={p.name}>
                {logo}
              </span>
            );
          })}
        </div>
      </div>
    </>
  );
}

/** Accueil, sous « Dernière minute » : même présentation que la bande du bas (rien ne s'affiche sans partenaire). */
export async function PartnersTopBand() {
  const partners = await getActivePartners();
  if (partners.length === 0) return null;
  return (
    <section className="partners partnersTop" aria-labelledby="partners-top-title">
      <div className="w partnersInner">
        <PartnersMarquee partners={partners} titleId="partners-top-title" />
      </div>
    </section>
  );
}

export default async function PartnersBand() {
  const partners = await getActivePartners();
  return (
    <section className="partners" aria-labelledby="partners-title">
      <div className="w partnersInner">
        {partners.length > 0 ? (
          <PartnersMarquee partners={partners} titleId="partners-title" />
        ) : (
          <h2 className="visually-hidden" id="partners-title">Partenariats</h2>
        )}
        <div className="partnersCta">
          <p>
            <strong>Vous souhaitez travailler avec nous&nbsp;?</strong> Sponsoring d&apos;émission, publicité, contenu de marque :
            présentez-nous votre projet.
          </p>
          <PartnerModalButton
            className="btn shine"
            label={
              <>
                Devenir partenaire
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </>
            }
          />
        </div>
      </div>
    </section>
  );
}
