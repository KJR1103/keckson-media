import Link from "next/link";
import { ForgotForm } from "@/components/admin/AdminForms";

export const metadata = { title: "Mot de passe oublié" };

export default function MotDePasseOublie() {
  return (
    <main className="loginWrap">
      <div className="loginCard">
        <Link href="/" className="brand"><span className="mono" aria-hidden="true" />KECKSON MEDIA</Link>
        <h1 className="hd">Mot de passe oublié</h1>
        <p className="mutedText">Saisissez l&apos;e-mail de votre compte : vous recevrez un lien valable 2 heures pour choisir un nouveau mot de passe.</p>
        <ForgotForm />
        <Link className="more backLink" href="/admin/connexion">← Connexion</Link>
      </div>
      <div className="loginArt" aria-hidden="true"><div className="rings"><i /><i /><i /></div></div>
    </main>
  );
}
