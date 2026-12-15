"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";

/**
 * Envoi via action serveur sans la réinitialisation automatique de React 19
 * (la saisie est conservée en cas d'erreur de validation).
 */
export function useServerForm<S extends FormState = FormState>(action: (prev: Awaited<S>, data: FormData) => Promise<S>) {
  const safeAction = async (prev: Awaited<S>, data: FormData): Promise<S> => {
    try {
      return await action(prev, data);
    } catch (error) {
      // Les redirections (connexion réussie, etc.) doivent continuer leur chemin.
      const digest = (error as { digest?: unknown })?.digest;
      if (typeof digest === "string" && (digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_HTTP_ERROR"))) throw error;
      console.error("[formulaire]", error);
      // Cas typique : page ouverte avant une mise à jour du site → l'action n'existe plus. On recharge.
      if (typeof window !== "undefined") setTimeout(() => window.location.reload(), 2500);
      return {
        ok: false,
        message: "La page n'était plus à jour (le site vient d'être mis à jour) ou la connexion a été coupée. Rechargement… puis réessayez.",
      } as S;
    }
  };
  const [state, dispatch, pending] = useActionState<S, FormData>(safeAction, INITIAL_FORM_STATE as Awaited<S>);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    if (submitter?.name) data.set(submitter.name, submitter.value);
    startTransition(() => dispatch(data));
  };
  return { state, onSubmit, pending };
}

/** Champs anti-robots invisibles (pot de miel + horodatage). */
export function AntiSpam() {
  const [started, setStarted] = useState("");
  useEffect(() => setStarted(String(Date.now())), []);
  return (
    <>
      <input type="hidden" name="started_at" value={started} />
      <div className="hp" aria-hidden="true">
        <label htmlFor="website_url">Ne pas remplir</label>
        <input id="website_url" name="website_url" type="text" tabIndex={-1} autoComplete="off" />
      </div>
    </>
  );
}

export function Field({
  name,
  label,
  error,
  full,
  hint,
  children,
}: {
  name: string;
  label: string;
  error?: string;
  full?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className={`${full ? "full " : ""}${error ? "hasError" : ""}`}>
      <label htmlFor={name}>{label}</label>
      {children}
      {hint && !error && <small className="hint">{hint}</small>}
      {error && (
        <small className="err" id={`${name}-error`} role="alert">
          {error}
        </small>
      )}
    </div>
  );
}

export function SubmitButton({ label, pendingLabel = "Envoi en cours…", className = "btn", name, value, pending: pendingProp }: {
  label: string;
  pendingLabel?: string;
  className?: string;
  name?: string;
  value?: string;
  pending?: boolean;
}) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <button className={className} type="submit" disabled={pending} name={name} value={value} aria-busy={pending}>
      {pending ? <span className="spin" aria-hidden="true" /> : null}
      {pending ? pendingLabel : label}
    </button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Affiche toujours la confirmation (ou l'erreur), même en bas d'une fenêtre ou d'une longue page.
    if (!state.message || !ref.current) return;
    ref.current.scrollIntoView({ block: "center", behavior: "smooth" });
    if (state.ok) {
      // Prévient une éventuelle fenêtre (FormModal) pour afficher l'écran de remerciement.
      ref.current.dispatchEvent(new CustomEvent("km:form-success", { bubbles: true, detail: state.message }));
    }
  }, [state]);
  if (!state.message) return null;
  return (
    <div ref={ref} className={`formMsg ${state.ok ? "ok" : "ko"} full`} role={state.ok ? "status" : "alert"}>
      {state.ok ? (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>
      ) : (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M12 8v5M12 16.5v.5" /><circle cx="12" cy="12" r="9" /></svg>
      )}
      <span>{state.message}</span>
    </div>
  );
}
