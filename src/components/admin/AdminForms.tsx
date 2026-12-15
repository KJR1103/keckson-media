"use client";

import { useEffect, useRef } from "react";
import { changeOwnPassword, createUser, login, savePartner } from "@/app/admin/actions";
import { Field, FormMessage, SubmitButton, useServerForm } from "@/components/forms/FormBits";

export function LoginForm() {
  const { state, onSubmit, pending } = useServerForm(login);
  return (
    <form onSubmit={onSubmit} className="loginForm" noValidate>
      <label htmlFor="email">E-mail</label>
      <input id="email" name="email" type="email" autoComplete="username" required autoFocus />
      <label htmlFor="password">Mot de passe</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required />
      <FormMessage state={state} />
      <SubmitButton pending={pending} label="Se connecter" pendingLabel="Connexion…" />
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

export function CreateUserForm() {
  const { state, onSubmit, pending } = useServerForm(createUser);
  const ref = useResetOnSuccess(state.ok, state.stamp);
  const e = state.errors ?? {};
  return (
    <form ref={ref} onSubmit={onSubmit} className="fm" noValidate>
      <Field name="name" label="Nom complet" error={e.name}><input id="name" name="name" required /></Field>
      <Field name="email" label="E-mail" error={e.email}><input id="email" name="email" type="email" required /></Field>
      <Field name="password" label="Mot de passe provisoire" error={e.password} hint="8 caractères minimum, à transmettre à la personne.">
        <input id="password" name="password" type="text" autoComplete="new-password" required />
      </Field>
      <Field name="role" label="Rôle">
        <select id="role" name="role" defaultValue="redacteur">
          <option value="redacteur">Rédacteur — écrit et soumet des articles</option>
          <option value="admin">Administrateur — valide, publie et gère le site</option>
        </select>
      </Field>
      <FormMessage state={state} />
      <div className="full"><SubmitButton pending={pending} label="Créer le compte" pendingLabel="Création…" /></div>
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
