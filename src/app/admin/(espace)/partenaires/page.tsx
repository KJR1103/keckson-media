import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import type { Partner } from "@/lib/server/data";
import { updatePartner } from "../../actions";
import { ConfirmButton, PartnerAdminForm } from "@/components/admin/AdminForms";
import { StatusPill } from "@/components/admin/StatusPill";
import { isStorageAvailable } from "@/lib/server/storage";
import { formatDateTimeFr } from "@/lib/dates";

export const metadata = { title: "Partenaires" };

interface PartnerRequest {
  id: number; company: string; contact_name: string; email: string; phone: string | null; sector: string | null;
  partnership_type: string | null; budget: string | null; website: string | null; message: string; status: string; created_at: Date;
}

export default async function PartnersAdmin() {
  await requireUser("partners");
  const sql = await db();
  const [partners, requests] = await Promise.all([
    sql<Partner[]>`SELECT * FROM partners ORDER BY sort_order, name`,
    sql<PartnerRequest[]>`SELECT * FROM partner_requests ORDER BY CASE WHEN status = 'nouveau' THEN 0 ELSE 1 END, created_at DESC LIMIT 200`,
  ]);

  return (
    <>
      <header className="admHead">
        <div>
          <span className="kickLine">Bande « Nos partenaires » en pied de page</span>
          <h1 className="hd">Partenaires</h1>
        </div>
      </header>

      <section className="admCard">
        <div className="cardHead"><h2>Ajouter un partenaire</h2></div>
        <PartnerAdminForm storageAvailable={isStorageAvailable()} />
      </section>

      <section className="admCard">
        <div className="cardHead"><h2>Partenaires affichés ({partners.filter((p) => p.active).length})</h2></div>
        {partners.length === 0 ? (
          <p className="mutedText">Aucun partenaire. Ajoutez-en un ci-dessus : il apparaîtra en bas de toutes les pages du site.</p>
        ) : (
          <div className="partnerAdmGrid">
            {partners.map((p) => (
              <div className={`partnerAdm ${p.active ? "" : "off"}`} key={p.id}>
                <div className="logoBox">
                  {p.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.logo_url} alt="" />
                  ) : (
                    <span>{p.name}</span>
                  )}
                </div>
                <b>{p.name}</b>
                <small>{p.website ?? "—"}</small>
                <div className="btnRow">
                  <form action={updatePartner}>
                    <input type="hidden" name="id" value={p.id} />
                    <button className="linkBtn" name="op" value="toggle">{p.active ? "Masquer" : "Afficher"}</button>
                  </form>
                  <form action={updatePartner}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="op" value="delete" />
                    <ConfirmButton label="Supprimer" message={`Supprimer ${p.name} ?`} />
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="admCard">
        <div className="cardHead"><h2>Demandes reçues ({requests.length})</h2></div>
        {requests.length === 0 ? (
          <p className="mutedText">Les demandes envoyées depuis le formulaire « Devenir partenaire » apparaîtront ici et dans votre boîte e-mail.</p>
        ) : (
          <div className="cardList">
            {requests.map((r) => (
              <article className="reqItem" key={r.id}>
                <div className="talentTop">
                  <div>
                    <h3>{r.company}</h3>
                    <small>{r.partnership_type} · {r.budget ?? "budget non précisé"} · {formatDateTimeFr(r.created_at)}</small>
                  </div>
                  <StatusPill status={r.status} />
                </div>
                <p className="bio">{r.message}</p>
                <dl className="kv">
                  <dt>Contact</dt><dd>{r.contact_name} — <a href={`mailto:${r.email}`}>{r.email}</a>{r.phone ? ` — ${r.phone}` : ""}</dd>
                  {r.sector && <><dt>Secteur</dt><dd>{r.sector}</dd></>}
                  {r.website && <><dt>Site</dt><dd><a href={r.website} target="_blank" rel="noopener noreferrer">{r.website}</a></dd></>}
                </dl>
                <form action={updatePartner} className="btnRow">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="op" value="request-status" />
                  {[["en_cours", "En discussion"], ["signe", "Signé"], ["archive", "Archiver"]].map(([v, l]) =>
                    r.status !== v ? <button key={v} className="btn ghost small" name="status" value={v}>{l}</button> : null
                  )}
                  <a className="btn small" href={`mailto:${r.email}?subject=${encodeURIComponent("Partenariat Keckson Media")}`}>Répondre</a>
                </form>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
