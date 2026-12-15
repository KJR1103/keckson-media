import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { deleteMessage } from "../../actions";
import { ConfirmButton } from "@/components/admin/AdminForms";
import { formatDateTimeFr } from "@/lib/dates";

export const metadata = { title: "Messages" };

export default async function MessagesAdmin() {
  await requireUser("messages");
  const sql = await db();
  const messages = await sql<{ id: number; name: string; email: string; subject: string | null; message: string; created_at: Date }[]>`
    SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 200
  `;
  return (
    <>
      <header className="admHead">
        <div><span className="kickLine">Formulaire de contact</span><h1 className="hd">Messages</h1></div>
      </header>
      {messages.length === 0 ? (
        <section className="admCard"><p className="mutedText">Aucun message.</p></section>
      ) : (
        <div className="cardList">
          {messages.map((m) => (
            <article className="admCard" key={m.id}>
              <div className="talentTop">
                <div>
                  <h3>{m.subject || "(sans sujet)"}</h3>
                  <small>{m.name} — <a href={`mailto:${m.email}`}>{m.email}</a> · {formatDateTimeFr(m.created_at)}</small>
                </div>
              </div>
              <p className="bio">{m.message}</p>
              <div className="btnRow">
                <a className="btn small" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject ?? "Votre message"}`)}`}>Répondre</a>
                <form action={deleteMessage}>
                  <input type="hidden" name="id" value={m.id} />
                  <ConfirmButton label="Supprimer" message="Supprimer ce message ?" />
                </form>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
