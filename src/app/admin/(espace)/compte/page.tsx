import { requireUser } from "@/lib/server/auth";
import { PasswordForm } from "@/components/admin/AdminForms";
import { logoutEverywhere } from "../../actions";
import { PERMISSIONS } from "@/lib/permissions";

export const metadata = { title: "Mon compte" };

export default async function Compte() {
  const user = await requireUser();
  return (
    <>
      <header className="admHead">
        <div><span className="kickLine">{user.email}</span><h1 className="hd">Mon compte</h1></div>
      </header>
      <section className="admCard">
        <div className="cardHead"><h2>Changer mon mot de passe</h2></div>
        <PasswordForm />
      </section>
      <section className="admCard">
        <div className="cardHead"><h2>Mes permissions</h2></div>
        <ul className="permRead">
          {PERMISSIONS.map((p) => {
            const has = user.permissions.includes(p.key);
            return <li key={p.key} className={has ? "ok" : "ko"}>{has ? "✓" : "—"} {p.label}</li>;
          })}
        </ul>
        <p className="mutedText">Les permissions sont attribuées par un administrateur depuis la page Équipe.</p>
      </section>
      <section className="admCard">
        <div className="cardHead"><h2>Sécurité</h2></div>
        <p className="mutedText">Un appareil perdu ou partagé ? Fermez toutes vos sessions ouvertes (ordinateurs, téléphones). Vous devrez vous reconnecter.</p>
        <form action={logoutEverywhere}><button className="btn ghost">Me déconnecter de tous les appareils</button></form>
      </section>
    </>
  );
}
