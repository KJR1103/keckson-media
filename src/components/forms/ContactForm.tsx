"use client";

import { useEffect, useRef } from "react";
import { submitContact } from "@/app/actions/forms";
import { AntiSpam, Field, FormMessage, SubmitButton, useServerForm } from "./FormBits";

export default function ContactForm() {
  const { state, onSubmit, pending } = useServerForm(submitContact);
  const formRef = useRef<HTMLFormElement>(null);
  const e = state.errors ?? {};
  useEffect(() => {
    if (state.ok && state.stamp) formRef.current?.reset();
  }, [state.ok, state.stamp]);

  return (
    <form ref={formRef} onSubmit={onSubmit} className="fm" noValidate>
      <Field name="name" label="Nom *" error={e.name}>
        <input id="name" name="name" autoComplete="name" required />
      </Field>
      <Field name="email" label="E-mail *" error={e.email}>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field name="subject" label="Sujet" full>
        <input id="subject" name="subject" placeholder="Information, suggestion de sujet, droit de réponse…" />
      </Field>
      <Field name="message" label="Message *" full error={e.message}>
        <textarea id="message" name="message" rows={5} required />
      </Field>
      <AntiSpam />
      <FormMessage state={state} />
      <div className="full">
        <SubmitButton pending={pending} label="Envoyer le message" />
      </div>
    </form>
  );
}
