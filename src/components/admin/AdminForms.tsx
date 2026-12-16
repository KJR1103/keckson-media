"use client";

import { useEffect, useRef, useState } from "react";
import {
  activateAccount,
  changeOwnPassword,
  inviteUser,
  login,
  requestPasswordReset,
  savePartner,
  sendTestMail,
  sendUserAccess,
  type InviteState,
} from "@/app/admin/actions";
import { PERMISSIONS, ROLE_DEFAULTS, type Permission, type Role } from "@/lib/permissions";
import { Field, FormMessage, SubmitButton, useServerForm } from "@/components/forms/FormBits";

export function LoginForm() {
  const { state, onSubmit, pending } = useServerForm(login);
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const capsCheck = (ev: React.KeyboardEvent<HTMLInputElement>) => setCaps(ev.getModifierState?.("CapsLock") ?? false);
  return (
    <form onSubmit={onSubmit} className="loginForm" noValidate>
      <label htmlFor="email">E-mail</label>
      <input id="email" name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus />
      <label htmlFor="password">Mot de passe</label>
      <div className="pwField">
        <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" spellCheck={false} required onKeyDown={capsCheck} onKeyUp={capsCheck} />
        <button type="button" className="pwToggle" onClick={() => setShow((v) => !v)} aria-pressed={show}>{show ? "Masquer" : "Afficher"}</button>
      </div>
      {caps && <small className="capsWarn" role="status">⚠ Verrouillage majuscules (Verr. Maj) activé</small>}
      <FormMessage state={state} />
      <SubmitButton pending={pending} label="Se connecter" pendingLabel="Connexion…" />
      <a className="forgot" href="/admin/mot-de-passe-oublie">Mot de passe oublié ?</a>
    </form>
  );
}

function useResetOnSuccess(ok: boolean, stamp?: number) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (ok && stamp) ref.current?.reset();
  }, [ok, stamp]);
  return ref;
}

export function PermissionChecks({ selected, disabled }: { selected: Permission[]; disabled?: boolean }) {
  return (
    <fieldset className="permGrid" disabled={disabled}>
      <legend>Permissions</legend>
      {PERMISSIONS.map((p) => (
        <label key={p.key} className="permItem">
          <input type="checkbox" name="permissions" value={p.key} defaultChecked={selected.includes(p.key)} />
          <span><b>{p.label}</b><small>{p.hint}</small></span>
        </label>
      ))}
    </fieldset>
  );
}

export function InviteUserForm() {
  const { state, onSubmit, pending } = useServerForm<InviteState>(inviteUser);
  const ref = useResetOnSuccess(state.ok, state.stamp);
  const [role, setRole] = useState<Role>("redacteur");
  const e = state.errors ?? {};
  return (
    <form ref={ref} onSubmit={onSubmit} className="fm" noValidate>
      <Field name="name" label="Nom complet" error={e.name}><input id="name" name="name" required /></Field>
      <Field name="email" label="E-mail de la personne" error={e.email} hint="Elle recevra un lien pour choisir elle-même son mot de passe.">
        <input id="email" name="email" type="email" required />
      </Field>
      <Field name="phone" label="Numéro WhatsApp (facultatif)" hint="Ex. 620 00 00 00 ou +33 6 12 34 56 78. Sans numéro, WhatsApp vous laissera choisir le contact.">
        <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="off" />
      </Field>
      <Field name="role" label="Rôle" full>
        <select id="role" name="role" value={role} onChange={(ev) => setRole(ev.target.value as Role)}>
          <option value="redacteur">Rédacteur — écrit et soumet des articles</option>
          <option value="admin">Administrateur — valide, publie et gère le site</option>
        </select>
      </Field>
      <div className="full">
        {/* key : les cases reprennent les valeurs par défaut du rôle choisi */}
        <PermissionChecks key={role} selected={ROLE_DEFAULTS[role]} />
      </div>
      <div className="full"><MailOutcome state={state} /></div>
      <div className="full"><SubmitButton pending={pending} label="Envoyer l'invitation" pendingLabel="Envoi…" /></div>
    </form>
  );
}

/** Numéro saisi → format international de wa.me (chiffres seulement). Les numéros guinéens à 9 chiffres reçoivent +224. */
function whatsappNumber(raw: string) {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (/^6\d{8}$/.test(digits)) digits = `224${digits}`;
  return digits.length >= 8 ? digits : "";
}

function whatsappMessage(link: string, invitee?: InviteState["invitee"]) {
  const site = new URL(link).origin;
  const first = invitee?.name.split(" ")[0] ?? "";
  const role = invitee?.role === "admin" ? "administrateur" : "rédacteur";
  return [
    `Bonjour ${first} 👋`,
    "",
    `Tu es invité(e) à rejoindre l'espace rédaction de *Keckson Media* en tant que ${role}.`,
    "",
    "1️⃣ Ouvre ce lien :",
    link,
    "2️⃣ Choisis ton mot de passe (8 caractères minimum, avec au moins une lettre et un chiffre), puis valide.",
    "3️⃣ C'est tout, tu es connecté(e) !",
    "",
    `Pour revenir plus tard : ${site}/admin`,
    invitee ? `Identifiant : ${invitee.email}` : "",
    "",
    "⚠️ Ce lien est personnel, valable 7 jours et ne fonctionne qu'une seule fois.",
  ].filter((line, i, all) => !(line === "" && all[i - 1] === "")).join("\n");
}

/** Envoi du lien d'activation par WhatsApp, au numéro saisi (ou au contact choisi dans WhatsApp). */
function WhatsAppShare({ link, invitee }: { link: string; invitee?: InviteState["invitee"] }) {
  const [phone, setPhone] = useState(invitee?.phone ?? "");
  const number = whatsappNumber(phone);
  const href = `https://wa.me/${number}?text=${encodeURIComponent(whatsappMessage(link, invitee))}`;
  return (
    <div className="waShare">
      <label>
        <span>Numéro WhatsApp{invitee ? ` de ${invitee.name}` : ""}</span>
        <input type="tel" inputMode="tel" value={phone} onChange={(ev) => setPhone(ev.target.value)} placeholder="620 00 00 00" aria-invalid={phone !== "" && !number ? true : undefined} />
      </label>
      <a className="btn waBtn" href={href} target="_blank" rel="noopener noreferrer">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4a.5.5 0 0 0 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3Z" /></svg>
        {number ? "Envoyer le lien par WhatsApp" : "Ouvrir WhatsApp et choisir le contact"}
      </a>
      <small className="mutedText">WhatsApp s&apos;ouvre avec un message prêt (lien + explications) : il suffit d&apos;appuyer sur Envoyer. La personne clique, choisit son mot de passe et elle est connectée.</small>
    </div>
  );
}

/** Message d'envoi, raison précise d'un échec et lien d'activation à partager. */
function MailOutcome({ state }: { state: InviteState }) {
  const [copied, setCopied] = useState(false);
  if (!state.message) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(state.link ? whatsappMessage(state.link, state.invitee) : "");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* le champ reste sélectionnable à la main */
    }
  };
  return (
    <div className="mailOutcome">
      <FormMessage state={state} />
      {state.link && <WhatsAppShare key={state.stamp ?? state.link} link={state.link} invitee={state.invitee} />}
      {state.reason && (
        <details className="mailReason">
          <summary>Pourquoi l&apos;e-mail n&apos;est pas parti ?</summary>
          <p>{state.reason}</p>
        </details>
      )}
      {state.link && (
        <div className="copyLink">
          <input readOnly value={state.link} aria-label="Lien d'activation" onFocus={(ev) => ev.currentTarget.select()} />
          <button type="button" className="btn ghost" onClick={copy} title="Copie le lien avec les explications (pour SMS, Messenger…)">{copied ? "Copié ✓" : "Copier le message"}</button>
        </div>
      )}
    </div>
  );
}

/** Bouton « Renvoyer l'invitation » / « Envoyer un lien de mot de passe » avec le résultat affiché sur place. */
export function SendAccessButton({ id, label }: { id: number; label: string }) {
  const { state, onSubmit, pending } = useServerForm<InviteState>(sendUserAccess);
  return (
    <form onSubmit={onSubmit} className="accessForm">
      <input type="hidden" name="id" value={id} />
      <button className="linkBtn" disabled={pending}>{pending ? "Envoi…" : label}</button>
      <MailOutcome state={state} />
    </form>
  );
}

/** Envoie un e-mail de test à l'administrateur connecté. */
export function TestMailButton() {
  const { state, onSubmit, pending } = useServerForm<InviteState>(sendTestMail);
  return (
    <form onSubmit={onSubmit} className="accessForm">
      <button className="btn ghost" disabled={pending}>{pending ? "Envoi…" : "✉ M'envoyer un e-mail de test"}</button>
      <MailOutcome state={state} />
    </form>
  );
}

export function ActivateForm({ token, email, reset }: { token: string; email: string; reset: boolean }) {
  const { state, onSubmit, pending } = useServerForm(activateAccount);
  const e = state.errors ?? {};
  return (
    <form onSubmit={onSubmit} className="loginForm" noValidate>
      <input type="hidden" name="jeton" value={token} />
      <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />
      <label htmlFor="password">{reset ? "Nouveau mot de passe" : "Choisissez votre mot de passe"}</label>
      <input id="password" name="password" type="password" autoComplete="new-password" required autoFocus aria-invalid={e.password ? true : undefined} />
      <small className="mutedText">8 caractères minimum, avec au moins une lettre et un chiffre.</small>
      <label htmlFor="confirm">Confirmez le mot de passe</label>
      <input id="confirm" name="confirm" type="password" autoComplete="new-password" required aria-invalid={e.confirm ? true : undefined} />
      <FormMessage state={state} />
      <SubmitButton pending={pending} label={reset ? "Enregistrer et me connecter" : "Activer mon compte"} pendingLabel="Activation…" />
    </form>
  );
}

export function ForgotForm() {
  const { state, onSubmit, pending } = useServerForm(requestPasswordReset);
  return (
    <form onSubmit={onSubmit} className="loginForm" noValidate>
      <label htmlFor="email">Votre e-mail</label>
      <input id="email" name="email" type="email" autoComplete="username" required autoFocus />
      <FormMessage state={state} />
      {!state.ok && <SubmitButton pending={pending} label="Recevoir un lien" pendingLabel="Envoi…" />}
    </form>
  );
}

export function PartnerAdminForm({ storageAvailable }: { storageAvailable: boolean }) {
  const { state, onSubmit, pending } = useServerForm(savePartner);
  const ref = useResetOnSuccess(state.ok, state.stamp);
  const e = state.errors ?? {};
  return (
    <form ref={ref} onSubmit={onSubmit} className="fm" noValidate>
      <Field name="name" label="Nom du partenaire *" error={e.name}><input id="name" name="name" required /></Field>
      <Field name="website" label="Site web"><input id="website" name="website" placeholder="www.exemple.com" /></Field>
      {storageAvailable ? (
        <Field name="logo" label="Logo (PNG/SVG de préférence, fond transparent)" error={e.logo}>
          <input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" />
        </Field>
      ) : null}
      <Field name="logo_url" label={storageAvailable ? "…ou URL du logo" : "URL du logo"} error={e.logo_url}>
        <input id="logo_url" name="logo_url" placeholder="https://…" />
      </Field>
      <Field name="sort_order" label="Ordre d'affichage"><input id="sort_order" name="sort_order" type="number" defaultValue={0} /></Field>
      <FormMessage state={state} />
      <div className="full"><SubmitButton pending={pending} label="Ajouter le partenaire" pendingLabel="Ajout…" /></div>
    </form>
  );
}

export function PasswordForm() {
  const { state, onSubmit, pending } = useServerForm(changeOwnPassword);
  const ref = useResetOnSuccess(state.ok, state.stamp);
  const e = state.errors ?? {};
  return (
    <form ref={ref} onSubmit={onSubmit} className="fm" noValidate>
      <Field name="current" label="Mot de passe actuel" full error={e.current}><input id="current" name="current" type="password" autoComplete="current-password" /></Field>
      <Field name="next" label="Nouveau mot de passe" error={e.next}><input id="next" name="next" type="password" autoComplete="new-password" /></Field>
      <Field name="confirm" label="Confirmer" error={e.confirm}><input id="confirm" name="confirm" type="password" autoComplete="new-password" /></Field>
      <FormMessage state={state} />
      <div className="full"><SubmitButton pending={pending} label="Changer le mot de passe" pendingLabel="…" /></div>
    </form>
  );
}

export function ConfirmButton({ label, message, className = "linkBtn danger" }: { label: string; message: string; className?: string }) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(ev) => {
        if (!window.confirm(message)) ev.preventDefault();
      }}
    >
      {label}
    </button>
  );
}
