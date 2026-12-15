import Link from "next/link";
import { ActivateForm } from "@/components/admin/AdminForms";
import { findValidToken } from "@/lib/server/auth";
import { isDbConfigured } from "@/lib/server/db";

export const metadata = { title: "Activer mon compte" };

export default async function Activer({ searchParams }: { searchParams: Promise<{ jeton?: string }> }) {
  const { jeton = "" } = await searchParams;
  const info = jeton && isDbConfigured() ? await findValidToken(jeton).catch(() => null) : null;
  const reset = info?.purpose === "reset";

  return (
    <main className="loginWrap">
      <div className="loginCard">
        <Link href="/" className="brand"><span className="mono" aria-hidden="true" />KECKSON MEDIA</Link>
        {info ? (
          <>
            <h1 className="hd">{reset ? "Nouveau mot de passe" : `Bienvenue ${info.name.split(" ")[0]} !`}</h1>
            <p className="mutedText">
              {reset
                ? <>Choisissez un nouveau mot de passe pour <b>{info.email}</b>. Vos autres appareils seront déconnectés.</>
                : <>Vous êtes invité(e) comme <b>{info.role === "admin" ? "administrateur" : "rédacteur"}</b> avec l&apos;identifiant <b>{info.email}</b>. Choisissez votre mot de passe : personne d&apos;autre ne le connaîtra.</>}
            </p>
            <ActivateForm token={jeton} email={info.email} reset={reset} />
          </>
        ) : (
          <>
            <h1 className="hd">Lien expiré</h1>
            <p className="mutedText">Ce lien n&apos;est plus valable : il a expiré ou a déjà été utilisé. Demandez à un administrateur de vous renvoyer une invitation, ou demandez un nouveau lien.</p>
            <Link className="btn" href="/admin/mot-de-passe-oublie">Recevoir un nouveau lien</Link>
          </>
        )}
        <Link className="more backLink" href="/admin/connexion">← Connexion</Link>
      </div>
      <div className="loginArt" aria-hidden="true"><div className="rings"><i /><i /><i /></div></div>
    </main>
  );
}
