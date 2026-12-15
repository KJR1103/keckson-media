import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import type { Talent } from "@/lib/server/data";
import { updateTalent } from "../../actions";
import { StatusPill } from "@/components/admin/StatusPill";
import { ConfirmButton } from "@/components/admin/AdminForms";
import { formatDateTimeFr } from "@/lib/dates";

export const metadata = { title: "Talents" };

export default async function TalentsAdmin() {
  await requireUser("talents");
  const sql = await db();
  const talents = await sql<Talent[]>`SELECT * FROM talents ORDER BY CASE WHEN status = 'nouveau' THEN 0 ELSE 1 END, created_at DESC LIMIT 200`;

  return (
    <>
      <header className="admHead">
        <div>
          <span className="kickLine">Candidatures et recommandations</span>
          <h1 className="hd">Talents</h1>
        </div>
      </header>
      {talents.length === 0 ? (
        <section className="admCard"><p className="mutedText">Aucune candidature pour le moment. Les envois du formulaire « Soumettre un talent » apparaîtront ici (et dans votre boîte e-mail).</p></section>
      ) : (
        <div className="cardList">
          {talents.map((t) => (
            <article className="admCard talentAdm" key={t.id}>
              <div className="talentTop">
                {t.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.photo_url} alt="" />
                ) : (
                  <span className="avatar big" aria-hidden="true">{t.artist_name.slice(0, 1)}</span>
                )}
                <div>
                  <h2>{t.artist_name} {t.published && <span className="pill s-publie">En ligne</span>}</h2>
                  <small>
                    {t.kind === "recommandation" ? "Recommandé" : "Candidature"} · {[t.discipline, t.style, t.city].filter(Boolean).join(" · ")} · {formatDateTimeFr(t.created_at)}
                  </small>
                </div>
                <StatusPill status={t.status} />
              </div>
              <p className="bio">{t.bio}</p>
              <dl className="kv">
                {t.talent_email && <><dt>E-mail</dt><dd><a href={`mailto:${t.talent_email}`}>{t.talent_email}</a></dd></>}
                {t.talent_phone && <><dt>Téléphone</dt><dd><a href={`tel:${t.talent_phone}`}>{t.talent_phone}</a></dd></>}
                {t.links && <><dt>Liens</dt><dd>{t.links.split("\n").map((l) => <a key={l} href={l} target="_blank" rel="noopener noreferrer">{l}</a>)}</dd></>}
                {t.kind === "recommandation" && (
                  <><dt>Proposé par</dt><dd>{t.submitter_name} — <a href={`mailto:${t.submitter_email}`}>{t.submitter_email}</a>{t.submitter_phone ? ` — ${t.submitter_phone}` : ""}{t.submitter_relation ? ` (${t.submitter_relation})` : ""}</dd></>
                )}
              </dl>
              <form action={updateTalent} className="btnRow">
                <input type="hidden" name="id" value={t.id} />
                {!t.published && <button className="btn" name="op" value="publier">Publier sur la page Talents</button>}
                {t.published && <button className="btn ghost" name="op" value="masquer">Retirer de la page</button>}
                {t.status !== "retenu" && <button className="btn ghost" name="op" value="retenir">Marquer retenu</button>}
                {t.status !== "refuse" && <button className="btn ghost" name="op" value="refuser">Refuser</button>}
              </form>
              <form action={updateTalent} className="btnRow">
                <input type="hidden" name="id" value={t.id} />
                <input type="hidden" name="op" value="delete" />
                <ConfirmButton label="Supprimer la candidature" message="Supprimer cette candidature ?" />
              </form>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
