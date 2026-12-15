"use client";

import { useEffect, useRef, useState } from "react";
import { submitTalent } from "@/app/actions/forms";
import { DISCIPLINES } from "@/lib/form-state";
import { AntiSpam, Field, FormMessage, SubmitButton, useServerForm } from "./FormBits";

export default function TalentForm() {
  const { state, onSubmit, pending } = useServerForm(submitTalent);
  const [kind, setKind] = useState<"candidature" | "recommandation">("candidature");
  const [preview, setPreview] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const e = state.errors ?? {};

  useEffect(() => {
    if (state.ok && state.stamp) {
      formRef.current?.reset();
      setPreview(null);
    }
  }, [state.ok, state.stamp]);

  const isReco = kind === "recommandation";

  return (
    <form ref={formRef} onSubmit={onSubmit} className="fm talentForm" noValidate>
      <div className="full kindSwitch" role="radiogroup" aria-label="Type de proposition">
        <label className={!isReco ? "on" : ""}>
          <input type="radio" name="kind" value="candidature" checked={!isReco} onChange={() => setKind("candidature")} />
          <span>
            <b>Je suis le talent</b>
            <small>Je présente ma propre candidature</small>
          </span>
        </label>
        <label className={isReco ? "on" : ""}>
          <input type="radio" name="kind" value="recommandation" checked={isReco} onChange={() => setKind("recommandation")} />
          <span>
            <b>Je recommande un talent</b>
            <small>Je propose un artiste que je connais</small>
          </span>
        </label>
      </div>

      {isReco && (
        <fieldset className="full sub">
          <legend>Vos coordonnées</legend>
          <div className="fmGrid">
            <Field name="submitter_name" label="Votre nom *" error={e.submitter_name}>
              <input id="submitter_name" name="submitter_name" autoComplete="name" required />
            </Field>
            <Field name="submitter_email" label="Votre e-mail *" error={e.submitter_email}>
              <input id="submitter_email" name="submitter_email" type="email" autoComplete="email" required />
            </Field>
            <Field name="submitter_phone" label="Votre téléphone / WhatsApp">
              <input id="submitter_phone" name="submitter_phone" type="tel" autoComplete="tel" />
            </Field>
            <Field name="submitter_relation" label="Votre lien avec le talent">
              <input id="submitter_relation" name="submitter_relation" placeholder="Manager, ami, fan, producteur…" />
            </Field>
          </div>
        </fieldset>
      )}

      <fieldset className="full sub">
        <legend>{isReco ? "Le talent que vous recommandez" : "Votre profil"}</legend>
        <div className="fmGrid">
          <Field name="artist_name" label="Nom d'artiste *" error={e.artist_name}>
            <input id="artist_name" name="artist_name" required />
          </Field>
          <Field name="discipline" label="Discipline *" error={e.discipline}>
            <select id="discipline" name="discipline" defaultValue="" required>
              <option value="" disabled>Choisir…</option>
              {DISCIPLINES.map((d) => <option key={d}>{d}</option>)}
            </select>
          </Field>
          <Field name="style" label="Style / genre">
            <input id="style" name="style" placeholder="Afro, rap, coupé-décalé, stand-up…" />
          </Field>
          <Field name="city" label="Ville">
            <input id="city" name="city" placeholder="Conakry, Kankan, Labé…" />
          </Field>
          <Field name="talent_email" label={isReco ? "E-mail du talent (si connu)" : "Votre e-mail *"} error={e.talent_email}>
            <input id="talent_email" name="talent_email" type="email" autoComplete={isReco ? "off" : "email"} />
          </Field>
          <Field name="talent_phone" label={isReco ? "Téléphone du talent (si connu)" : "Téléphone / WhatsApp"}>
            <input id="talent_phone" name="talent_phone" type="tel" autoComplete={isReco ? "off" : "tel"} />
          </Field>
          <Field name="links" label="Liens (YouTube, TikTok, Instagram, Spotify…)" full hint="Un lien par ligne ou séparés par des espaces.">
            <textarea id="links" name="links" rows={2} />
          </Field>
          <Field name="bio" label="Présentation *" full error={e.bio}>
            <textarea id="bio" name="bio" rows={5} placeholder="Parcours, réalisations, projets en cours, pourquoi Keckson Media devrait le découvrir…" required />
          </Field>
          <Field name="photo" label="Photo (facultatif, 4 Mo max)" full error={e.photo}>
            <div className="fileDrop">
              <input
                id="photo"
                name="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(ev) => {
                  const f = ev.target.files?.[0];
                  setPreview(f ? URL.createObjectURL(f) : null);
                }}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {preview ? <img src={preview} alt="Aperçu de la photo" /> : <span>Glissez une photo ou cliquez pour choisir</span>}
            </div>
          </Field>
        </div>
      </fieldset>

      <label className="full check">
        <input type="checkbox" name="consent" />
        <span>J&apos;accepte que Keckson Media utilise ces informations pour étudier la proposition et recontacter {isReco ? "le talent ou moi-même" : "moi"}.</span>
      </label>
      {e.consent && <small className="err full">{e.consent}</small>}

      <AntiSpam />
      <FormMessage state={state} />
      <div className="full">
        <SubmitButton pending={pending} label={isReco ? "Recommander ce talent" : "Envoyer ma candidature"} />
      </div>
    </form>
  );
}
