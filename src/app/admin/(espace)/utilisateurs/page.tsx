import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { updateUser } from "../../actions";
import { ConfirmButton, InviteUserForm, PermissionChecks, SendAccessButton, TestMailButton } from "@/components/admin/AdminForms";
import { formatDateFr, formatDateTimeFr } from "@/lib/dates";
import { effectivePermissions, PERMISSIONS, type Role } from "@/lib/permissions";
import { isMailConfigured } from "@/lib/server/mailer";

export const metadata = { title: "Équipe" };

const OK_MESSAGES: Record<string, string> = {
  ok: "Modification enregistrée.",
  permissions: "Permissions mises à jour. Elles s'appliquent immédiatement.",
  suppr: "Invitation annulée.",
  coproprio: "Accès propriétaire accordé : cette personne voit maintenant les statistiques, l'état de la configuration et a toutes les permissions.",
  coproprioko: "Accès propriétaire retiré.",
};
const ERR_MESSAGES: Record<string, string> = {
  soi: "Vous ne pouvez pas modifier votre propre rôle, vos permissions ni désactiver votre compte.",
  proprio: "Le compte propriétaire du site ne peut être modifié que par son titulaire.",
  suppr: "Seule une invitation pas encore acceptée peut être supprimée. Désactivez plutôt le compte.",
  coproprio: "L'accès propriétaire ne peut être donné qu'à un administrateur actif qui a déjà activé son compte.",
};

interface Row {
  id: number;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  is_owner: boolean;
  co_owner: boolean;
  permissions: string[] | null;
  activated: boolean;
  invite_pending: boolean;
  last_login_at: Date | null;
  created_at: Date;
  inviter: string | null;
  n: number;
}

export default async function UsersAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const me = await requireUser("team");
  const { ok, err } = await searchParams;
  const sql = await db();
  const users = await sql<Row[]>`
    SELECT u.id, u.name, u.email, u.role, u.active, u.is_owner, u.co_owner, u.permissions, u.last_login_at, u.created_at,
      u.password_hash IS NOT NULL AS activated,
      EXISTS (SELECT 1 FROM user_tokens t WHERE t.user_id = u.id AND t.purpose = 'invitation' AND t.used_at IS NULL AND t.expires_at > NOW()) AS invite_pending,
      CASE WHEN i.is_owner AND ${!me.isMainOwner} THEN NULL ELSE i.name END AS inviter,
      (SELECT COUNT(*) FROM articles a WHERE a.author_id = u.id)::int AS n
    FROM users u LEFT JOIN users i ON i.id = u.invited_by
    WHERE ${me.isMainOwner} OR NOT u.is_owner
    ORDER BY u.is_owner DESC, u.co_owner DESC, u.role, u.name
  `;
  const mailOk = isMailConfigured();

  return (
    <>
      <header className="admHead">
        <div><span className="kickLine">Comptes, rôles et permissions</span><h1 className="hd">Équipe</h1></div>
      </header>
      {ok && OK_MESSAGES[ok] && <div className="formMsg ok">{OK_MESSAGES[ok]}</div>}
      {err && ERR_MESSAGES[err] && <div className="formMsg ko">{ERR_MESSAGES[err]}</div>}

      <section className="admCard">
        <div className="cardHead"><h2>Inviter un membre</h2></div>
        <div className="roleHelp">
          <div><b>Il suffit de son e-mail.</b> La personne reçoit un lien sécurisé (valable 7 jours) et choisit elle-même son mot de passe : vous ne le connaissez jamais.</div>
          <div><b>Rédacteur</b> : rédige ses articles et les soumet à validation. <b>Administrateur</b> : valide, publie et gère le site. Vous pouvez ajuster les permissions de chacun, case par case.</div>
        </div>
        {!mailOk && <div className="formMsg ko">L&apos;envoi d&apos;e-mails n&apos;est pas configuré : le lien d&apos;activation s&apos;affichera ici pour que vous le transmettiez vous-même.</div>}
        <InviteUserForm />
        <div className="mailTest">
          <p className="mutedText">Une invitation n&apos;arrive pas ? Testez l&apos;envoi : le site vous envoie un e-mail et, en cas d&apos;échec, affiche la raison exacte.</p>
          <TestMailButton />
        </div>
      </section>

      <section className="teamList">
        {users.map((u) => {
          const owner = u.is_owner || u.co_owner;
          const perms = effectivePermissions({ ...u, is_owner: owner });
          const self = u.id === me.id;
          const locked = self || (u.is_owner && !me.isMainOwner) || (u.co_owner && !me.isOwner);
          const status = !u.active ? "Désactivé" : u.activated ? "Actif" : u.invite_pending ? "Invitation envoyée" : "Invitation expirée";
          const statusClass = !u.active ? "s-refuse" : u.activated ? "s-publie" : "s-en_attente";
          return (
            <article key={u.id} className={`admCard member${u.active ? "" : " off"}`}>
              <header className="memberHead">
                <span className="avatar" aria-hidden="true">{u.name.slice(0, 1).toUpperCase()}</span>
                <div className="memberId">
                  <b>{u.name}{self && <small> (vous)</small>}</b>
                  <small>{u.email}</small>
                </div>
                <div className="memberTags">
                  {u.is_owner && <span className="role owner">Propriétaire</span>}
                  {u.co_owner && <span className="role owner">Propriétaire</span>}
                  <span className={`role ${u.role}`}>{u.role === "admin" ? "Administrateur" : "Rédacteur"}</span>
                  <span className={`pill ${statusClass}`}>{status}</span>
                </div>
              </header>
              <dl className="memberMeta">
                <div><dt>Dernière connexion</dt><dd>{u.last_login_at ? formatDateTimeFr(u.last_login_at) : "Jamais"}</dd></div>
                <div><dt>Articles</dt><dd>{u.n}</dd></div>
                <div><dt>Membre depuis</dt><dd>{formatDateFr(u.created_at)}</dd></div>
                {u.inviter && <div><dt>Invité par</dt><dd>{u.inviter}</dd></div>}
              </dl>

              {owner ? (
                <p className="mutedText">{u.is_owner ? "Le propriétaire a toutes les permissions, en permanence." : "Propriétaire : toutes les permissions, les statistiques et l'état de la configuration."}</p>
              ) : locked ? (
                <ul className="permRead">
                  {PERMISSIONS.map((p) => <li key={p.key} className={perms.includes(p.key) ? "ok" : "ko"}>{perms.includes(p.key) ? "✓" : "—"} {p.label}</li>)}
                </ul>
              ) : (
                <details className="permEdit">
                  <summary>Permissions ({perms.length}/{PERMISSIONS.length})</summary>
                  <form action={updateUser}>
                    <input type="hidden" name="id" value={u.id} />
                    <PermissionChecks selected={perms} />
                    <button className="btn" name="op" value="permissions">Enregistrer les permissions</button>
                  </form>
                </details>
              )}

              {!locked && (
                <div className="btnRow">
                  {!u.activated && u.active && (
                    <SendAccessButton id={u.id} label="Renvoyer l'invitation" />
                  )}
                  {u.activated && u.active && (
                    <SendAccessButton id={u.id} label="Envoyer un lien de mot de passe" />
                  )}
                  {me.isMainOwner && !u.is_owner && u.role === "admin" && u.active && u.activated && (
                    <form action={updateUser}>
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="op" value="coowner" />
                      {u.co_owner
                        ? <ConfirmButton label="Retirer l'accès propriétaire" message={`Retirer l'accès propriétaire à ${u.name} ? Il redevient administrateur.`} />
                        : <ConfirmButton className="linkBtn" label="★ Donner l'accès propriétaire" message={`Donner l'accès propriétaire à ${u.name} ? Il verra les statistiques et l'état de la configuration, et aura toutes les permissions. Vous seul pourrez le lui retirer.`} />}
                    </form>
                  )}
                  {!u.is_owner && (
                    <form action={updateUser}><input type="hidden" name="id" value={u.id} /><button className="linkBtn" name="op" value="role">{u.role === "admin" ? "Passer rédacteur" : "Passer administrateur"}</button></form>
                  )}
                  {!u.is_owner && (
                    <form action={updateUser}>
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="op" value="toggle" />
                      {u.active
                        ? <ConfirmButton label="Désactiver" message={`Désactiver le compte de ${u.name} ? La personne sera déconnectée immédiatement.`} />
                        : <button className="linkBtn">Réactiver</button>}
                    </form>
                  )}
                  {!u.activated && (
                    <form action={updateUser}>
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="op" value="delete" />
                      <ConfirmButton label="Annuler l'invitation" message={`Supprimer l'invitation de ${u.name} ?`} />
                    </form>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </section>
    </>
  );
}
