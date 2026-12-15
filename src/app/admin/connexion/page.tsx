import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/AdminForms";
import { getCurrentUser } from "@/lib/server/auth";
import { isDbConfigured } from "@/lib/server/db";

export const metadata = { title: "Connexion" };

export default async function Connexion() {
  const configured = isDbConfigured();
  const user = configured ? await getCurrentUser().catch(() => null) : null;
  if (user) redirect("/admin");

  return (
    <main className="loginWrap">
      <div className="loginCard">
        <Link href="/" className="brand"><span className="mono" aria-hidden="true" />KECKSON MEDIA</Link>
        <h1 className="hd">Espace rédaction</h1>
        <p className="mutedText">Réservé aux rédacteurs et administrateurs de Keckson Media.</p>
        {configured ? (
          <LoginForm />
        ) : (
          <div className="setupBox">
            <h2>Configuration requise</h2>
            <p>La base de données n&apos;est pas encore reliée au site. Dans Vercel : <b>Storage → Create → Neon (Postgres)</b>, puis ajoutez <code>ADMIN_PASSWORD</code> dans les variables d&apos;environnement et redéployez. Le guide pas à pas est dans <code>CONFIGURATION.md</code>.</p>
          </div>
        )}
        <Link className="more backLink" href="/">← Retour au site</Link>
      </div>
      <div className="loginArt" aria-hidden="true">
        <div className="rings"><i /><i /><i /></div>
      </div>
    </main>
  );
}
