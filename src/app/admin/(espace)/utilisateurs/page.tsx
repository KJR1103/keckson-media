import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { updateUser } from "../../actions";
import { CreateUserForm } from "@/components/admin/AdminForms";
import { formatDateFr } from "@/lib/dates";

export const metadata = { title: "Équipe" };

export default async function UsersAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const me = await requireUser("admin");
  const { ok, err } = await searchParams;
  const sql = await db();
  const users = await sql<{ id: number; name: string; email: string; role: string; active: boolean; created_at: Date; n: number }[]>`
    SELECT u.id, u.name, u.email, u.role, u.active, u.created_at,
      (SELECT COUNT(*) FROM articles a WHERE a.author_id = u.id)::int AS n
    FROM users u ORDER BY u.role, u.name
  `;
  return (
    <>
      <header className="admHead">
        <div><span className="kickLine">Rôles : administrateur et rédacteur</span><h1 className="hd">Équipe</h1></div>
      </header>
      {ok && <div className="formMsg ok">Modification enregistrée.</div>}
      {err === "soi" && <div className="formMsg ko">Vous ne pouvez pas modifier votre propre rôle ou désactiver votre compte.</div>}
      {err === "mdp" && <div className="formMsg ko">Le mot de passe doit contenir au moins 8 caractères.</div>}

      <section className="admCard">
        <div className="cardHead"><h2>Ajouter un membre</h2></div>
        <div className="roleHelp">
          <div><b>Rédacteur</b> : rédige des articles (texte, photos, vidéos), les enregistre en brouillon et les soumet à validation. Ne peut pas publier.</div>
          <div><b>Administrateur</b> : valide ou renvoie les articles, publie, gère les talents, partenaires, messages et l&apos;équipe.</div>
        </div>
        <CreateUserForm />
      </section>

      <section className="admCard">
        <table className="admTable">
          <thead><tr><th>Nom</th><th>Rôle</th><th>Articles</th><th>Depuis</th><th>Actions</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className={u.active ? "" : "off"}>
                <td><b>{u.name}</b><br /><small>{u.email}</small></td>
                <td><span className={`role ${u.role}`}>{u.role === "admin" ? "Administrateur" : "Rédacteur"}</span>{!u.active && <> <span className="pill s-refuse">Désactivé</span></>}</td>
                <td>{u.n}</td>
                <td className="nowrap">{formatDateFr(u.created_at)}</td>
                <td>
                  {u.id === me.id ? (
                    <small>(vous)</small>
                  ) : (
                    <div className="btnRow">
                      <form action={updateUser}><input type="hidden" name="id" value={u.id} /><button className="linkBtn" name="op" value="role">{u.role === "admin" ? "→ Rédacteur" : "→ Admin"}</button></form>
                      <form action={updateUser}><input type="hidden" name="id" value={u.id} /><button className="linkBtn" name="op" value="toggle">{u.active ? "Désactiver" : "Réactiver"}</button></form>
                      <form action={updateUser} className="inlinePw">
                        <input type="hidden" name="id" value={u.id} />
                        <input type="hidden" name="op" value="password" />
                        <input name="password" type="text" placeholder="Nouveau mot de passe" minLength={8} aria-label={`Nouveau mot de passe pour ${u.name}`} />
                        <button className="linkBtn">Réinitialiser</button>
                      </form>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
