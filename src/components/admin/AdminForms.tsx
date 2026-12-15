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

/** Message d'envoi, raison précise d'un échec et lien d'activation à copier. */
function MailOutcome({ state }: { state: InviteState }) {
  const [copied, setCopied] = useState(false);
  if (!state.message) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(state.link ?? "");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* le champ reste sélectionnable à la main */
    }
  };
  return (
    <div className="mailOutcome">
      <FormMessage state={state} />
      {state.reason && (
        <p className="mailReason"><b>Raison :</b> {state.reason}</p>
      )}
      {state.link && (
        <div className="copyLink">
          <input readOnly value={state.link} aria-label="Lien d'activation" onFocus={(ev) => ev.currentTarget.select()} />
          <button type="button" className="btn ghost" onClick={copy}>{copied ? "Copié ✓" : "Copier"}</button>
          <a className="btn ghost" href={`https://wa.me/?text=${encodeURIComponent(`Voici ton lien pour activer ton compte Keckson Media : ${state.link}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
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
