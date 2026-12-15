"use client";

import { useEffect, useRef } from "react";
import { submitPartnerRequest } from "@/app/actions/forms";
import { BUDGETS, PARTNERSHIP_TYPES } from "@/lib/form-state";
import { AntiSpam, Field, FormMessage, SubmitButton, useServerForm } from "./FormBits";

export default function PartnerForm() {
  const { state, onSubmit, pending } = useServerForm(submitPartnerRequest);
  const formRef = useRef<HTMLFormElement>(null);
  const e = state.errors ?? {};
  useEffect(() => {
    if (state.ok && state.stamp) formRef.current?.reset();
  }, [state.ok, state.stamp]);

  return (
    <form ref={formRef} onSubmit={onSubmit} className="fm" noValidate>
      <Field name="company" label="Entreprise / organisation *" error={e.company}>
        <input id="company" name="company" autoComplete="organization" required />
      </Field>
      <Field name="sector" label="Secteur d'activité">
        <input id="sector" name="sector" placeholder="Télécoms, banque, mode, événementiel…" />
      </Field>
      <Field name="contact_name" label="Votre nom *" error={e.contact_name}>
        <input id="contact_name" name="contact_name" autoComplete="name" required />
      </Field>
      <Field name="email" label="E-mail professionnel *" error={e.email}>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field name="phone" label="Téléphone / WhatsApp">
        <input id="phone" name="phone" type="tel" autoComplete="tel" />
      </Field>
      <Field name="website" label="Site web ou page">
        <input id="website" name="website" placeholder="www.votre-marque.com" />
      </Field>
      <Field name="partnership_type" label="Type de partenariat *" error={e.partnership_type}>
        <select id="partnership_type" name="partnership_type" defaultValue="" required>
          <option value="" disabled>Choisir…</option>
          {PARTNERSHIP_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
      </Field>
      <Field name="budget" label="Budget indicatif">
        <select id="budget" name="budget" defaultValue="">
          <option value="">Non précisé</option>
          {BUDGETS.map((b) => <option key={b}>{b}</option>)}
        </select>
      </Field>
      <Field name="message" label="Votre projet *" full error={e.message}>
        <textarea id="message" name="message" rows={5} placeholder="Objectifs, période, public visé, idées de collaboration…" required />
      </Field>
      <AntiSpam />
      <FormMessage state={state} />
      <div className="full">
        <SubmitButton pending={pending} label="Envoyer ma demande" />
      </div>
    </form>
  );
}
