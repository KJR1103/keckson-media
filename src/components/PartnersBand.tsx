import { PartnerModalButton } from "./forms/QuickForms";
import { getActivePartners } from "@/lib/server/data";

export default async function PartnersBand() {
  const partners = await getActivePartners();
  const loop = partners.length > 0 ? [...partners, ...partners, ...partners].slice(0, Math.max(partners.length * 2, 10)) : [];

  return (
    <section className="partners" aria-labelledby="partners-title">
      <div className="w partnersInner">
        <div className="partnersHead">
          <span className="kickLine">Ils nous font confiance</span>
          <h2 className="hd" id="partners-title">Nos partenaires</h2>
        </div>
        {partners.length > 0 ? (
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
        ) : (
          <div className="partnerSlots" aria-hidden="true">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} style={{ "--i": i } as React.CSSProperties}>Votre logo ici</span>
            ))}
          </div>
        )}
        <div className="partnersCta">
          <p>
            <strong>Vous souhaitez travailler avec nous&nbsp;?</strong> Sponsoring d&apos;émission, publicité, contenu de marque :
            associez votre image à la culture guinéenne.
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
