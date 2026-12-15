import { requireUser } from "@/lib/server/auth";
import { PasswordForm } from "@/components/admin/AdminForms";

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
    </>
  );
}
