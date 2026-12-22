"use server";

import { revalidatePath } from "next/cache";
import { db, isDbConfigured } from "@/lib/server/db";
import { sendMail, teamInboxes } from "@/lib/server/mailer";
import { renderEmail, INLINE_BASE } from "@/lib/server/email-template";
import { saveUpload, IMAGE_TYPES } from "@/lib/server/storage";
import { EMAIL_RE, field, looksLikeSpam, normalizeUrl, rateLimited } from "@/lib/server/form-guard";
import type { FormState } from "@/lib/form-state";
import { SITE_URL } from "@/lib/seo";

const MAX_PHOTO = 4 * 1024 * 1024;

function fail(message: string, errors?: Record<string, string>): FormState {
  return { ok: false, message, errors };
}

function success(message: string): FormState {
  return { ok: true, message, stamp: Date.now() };
}

const nowFr = () =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Conakry" }).format(new Date());

/* ------------------------------------------------------------------ */
/* Talents                                                             */
/* ------------------------------------------------------------------ */

export async function submitTalent(_prev: FormState, formData: FormData): Promise<FormState> {
  if (looksLikeSpam(formData)) return success("Merci ! Votre proposition a bien été envoyée.");
  if (await rateLimited("talent")) return fail("Trop d'envois rapprochés. Réessayez dans quelques minutes.");

  const kind = field(formData, "kind") === "recommandation" ? "recommandation" : "candidature";
  const data = {
    artist_name: field(formData, "artist_name", 120),
    discipline: field(formData, "discipline", 80),
    city: field(formData, "city", 120),
    style: field(formData, "style", 120),
    links: field(formData, "links", 1000),
    bio: field(formData, "bio", 4000),
    talent_email: field(formData, "talent_email", 200).toLowerCase(),
    talent_phone: field(formData, "talent_phone", 40),
    submitter_name: field(formData, "submitter_name", 120),
    submitter_email: field(formData, "submitter_email", 200).toLowerCase(),
    submitter_phone: field(formData, "submitter_phone", 40),
    submitter_relation: field(formData, "submitter_relation", 120),
  };

  const errors: Record<string, string> = {};
  if (data.artist_name.length < 2) errors.artist_name = "Indiquez le nom d'artiste.";
  if (!data.discipline) errors.discipline = "Choisissez une discipline.";
  if (data.bio.length < 30) errors.bio = "Présentez le talent en quelques phrases (30 caractères minimum).";
  if (kind === "candidature") {
    if (!EMAIL_RE.test(data.talent_email)) errors.talent_email = "Adresse e-mail invalide.";
  } else {
    if (data.submitter_name.length < 2) errors.submitter_name = "Indiquez votre nom.";
    if (!EMAIL_RE.test(data.submitter_email)) errors.submitter_email = "Adresse e-mail invalide.";
    if (data.talent_email && !EMAIL_RE.test(data.talent_email)) errors.talent_email = "Adresse e-mail invalide.";
  }
  if (formData.get("consent") !== "on") errors.consent = "Merci d'accepter d'être recontacté.";

  const photo = formData.get("photo");
  const hasPhoto = photo instanceof File && photo.size > 0;
  if (hasPhoto) {
    if (!IMAGE_TYPES.includes(photo.type)) errors.photo = "Format accepté : JPG, PNG ou WebP.";
    else if (photo.size > MAX_PHOTO) errors.photo = "Photo trop lourde (4 Mo maximum).";
  }
  if (Object.keys(errors).length) return fail("Vérifiez les champs signalés.", errors);

  let photoUrl: string | null = null;
  let photoBuffer: Buffer | null = null;
  if (hasPhoto) {
    photoBuffer = Buffer.from(await photo.arrayBuffer());
    try {
      photoUrl = await saveUpload(photo, "talents");
    } catch (error) {
      console.error("[talent] photo non enregistrée", error);
    }
  }

  let saved = false;
  if (isDbConfigured()) {
    try {
      const sql = await db();
      await sql`
        INSERT INTO talents (kind, artist_name, discipline, city, style, links, bio, photo_url, talent_email, talent_phone,
          submitter_name, submitter_email, submitter_phone, submitter_relation)
        VALUES (${kind}, ${data.artist_name}, ${data.discipline}, ${data.city}, ${data.style}, ${normalizeLinks(data.links)},
          ${data.bio}, ${photoUrl}, ${data.talent_email || null}, ${data.talent_phone || null},
          ${data.submitter_name || null}, ${data.submitter_email || null}, ${data.submitter_phone || null}, ${data.submitter_relation || null})
      `;
      saved = true;
    } catch (error) {
      console.error("[talent] enregistrement impossible", error);
    }
  }

  const isReco = kind === "recommandation";
  const { html, text } = renderEmail({
    preheader: `${isReco ? "Recommandation" : "Candidature"} : ${data.artist_name} (${data.discipline})`,
    badge: isReco ? "Talent recommandé" : "Candidature talent",
    title: data.artist_name,
    intro: isReco
      ? `${data.submitter_name} recommande un talent ${data.discipline.toLowerCase()}${data.city ? ` de ${data.city}` : ""}.`
      : `Nouvelle candidature spontanée en ${data.discipline.toLowerCase()}${data.city ? ` depuis ${data.city}` : ""}.`,
    icon: "talent",
    photoCid: photoBuffer ? "talentphoto" : undefined,
    sections: [
      {
        heading: "Le talent",
        rows: [
          { label: "Nom d'artiste", value: data.artist_name },
          { label: "Discipline", value: data.discipline },
          { label: "Style / genre", value: data.style },
          { label: "Ville", value: data.city },
          { label: "E-mail", value: data.talent_email, href: data.talent_email ? `mailto:${data.talent_email}` : undefined },
          { label: "Téléphone", value: data.talent_phone, href: data.talent_phone ? `tel:${data.talent_phone.replace(/\s/g, "")}` : undefined },
          { label: "Liens (YouTube, TikTok…)", value: normalizeLinks(data.links), long: true },
          { label: "Présentation", value: data.bio, long: true },
        ],
      },
      ...(isReco
        ? [
            {
              heading: "Proposé par",
              rows: [
                { label: "Nom", value: data.submitter_name },
                { label: "E-mail", value: data.submitter_email, href: `mailto:${data.submitter_email}` },
                { label: "Téléphone", value: data.submitter_phone, href: data.submitter_phone ? `tel:${data.submitter_phone.replace(/\s/g, "")}` : undefined },
                { label: "Lien avec le talent", value: data.submitter_relation },
              ],
            },
          ]
        : []),
      { heading: "Réception", rows: [{ label: "Reçu le", value: nowFr() }] },
    ],
    cta: saved ? { label: "Traiter dans l'espace admin", url: `${SITE_URL}/admin/talents` } : undefined,
  });

  const mailed = await sendMail({
    to: await teamInboxes(),
    subject: `🎤 ${isReco ? "Talent recommandé" : "Candidature talent"} — ${data.artist_name} (${data.discipline})`,
    html,
    text,
    replyTo: isReco ? data.submitter_email : data.talent_email,
    inline: [...INLINE_BASE, "talent"],
    attachments: photoBuffer && hasPhoto ? [{ filename: photo.name || "photo.jpg", content: photoBuffer, contentType: photo.type, cid: "talentphoto" }] : undefined,
  });

  if (!saved && !mailed) return fail("L'envoi n'a pas pu aboutir. Réessayez plus tard ou écrivez-nous via la page contact.");
  revalidatePath("/admin");
  return success(
    isReco
      ? `Merci ! Votre recommandation pour ${data.artist_name} a bien été transmise à la rédaction.`
      : `Merci ${data.artist_name} ! Votre candidature a bien été envoyée. Nous vous recontacterons.`
  );
}

function normalizeLinks(value: string) {
  return value
    .split(/[\s,]+/)
    .map((v) => v.trim())
    .filter(Boolean)
    .map(normalizeUrl)
    .join("\n");
}

/* ------------------------------------------------------------------ */
/* Partenaires                                                         */
/* ------------------------------------------------------------------ */

export async function submitPartnerRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  if (looksLikeSpam(formData)) return success("Merci ! Votre demande a bien été envoyée.");
  if (await rateLimited("partner")) return fail("Trop d'envois rapprochés. Réessayez dans quelques minutes.");

  const data = {
    company: field(formData, "company", 160),
    contact_name: field(formData, "contact_name", 120),
    email: field(formData, "email", 200).toLowerCase(),
    phone: field(formData, "phone", 40),
    sector: field(formData, "sector", 120),
    partnership_type: field(formData, "partnership_type", 120),
    budget: field(formData, "budget", 80),
    website: normalizeUrl(field(formData, "website", 300)),
    message: field(formData, "message", 4000),
  };
  const errors: Record<string, string> = {};
  if (data.company.length < 2) errors.company = "Indiquez le nom de votre structure.";
  if (data.contact_name.length < 2) errors.contact_name = "Indiquez votre nom.";
  if (!EMAIL_RE.test(data.email)) errors.email = "Adresse e-mail invalide.";
  if (!data.partnership_type) errors.partnership_type = "Choisissez un type de partenariat.";
  if (data.message.length < 20) errors.message = "Décrivez votre projet en quelques phrases.";
  if (Object.keys(errors).length) return fail("Vérifiez les champs signalés.", errors);

  let saved = false;
  if (isDbConfigured()) {
    try {
      const sql = await db();
      await sql`
        INSERT INTO partner_requests (company, contact_name, email, phone, sector, partnership_type, budget, website, message)
        VALUES (${data.company}, ${data.contact_name}, ${data.email}, ${data.phone || null}, ${data.sector || null},
          ${data.partnership_type}, ${data.budget || null}, ${data.website || null}, ${data.message})
      `;
      saved = true;
    } catch (error) {
      console.error("[partenaire] enregistrement impossible", error);
    }
  }

  const { html, text } = renderEmail({
    preheader: `${data.company} souhaite devenir partenaire — ${data.partnership_type}`,
    badge: "Demande de partenariat",
    title: data.company,
    intro: `${data.contact_name} souhaite travailler avec Keckson Media — ${data.partnership_type}.`,
    icon: "partner",
    accent: "#f2b134",
    sections: [
      {
        heading: "La structure",
        rows: [
          { label: "Entreprise / organisation", value: data.company },
          { label: "Secteur", value: data.sector },
          { label: "Site web", value: data.website, href: data.website || undefined },
        ],
      },
      {
        heading: "Contact",
        rows: [
          { label: "Nom", value: data.contact_name },
          { label: "E-mail", value: data.email, href: `mailto:${data.email}` },
          { label: "Téléphone", value: data.phone, href: data.phone ? `tel:${data.phone.replace(/\s/g, "")}` : undefined },
        ],
      },
      {
        heading: "Le projet",
        rows: [
          { label: "Type de partenariat", value: data.partnership_type },
          { label: "Budget indicatif", value: data.budget },
          { label: "Message", value: data.message, long: true },
          { label: "Reçu le", value: nowFr() },
        ],
      },
    ],
    cta: { label: `Répondre à ${data.contact_name}`, url: `mailto:${data.email}?subject=${encodeURIComponent("Partenariat Keckson Media")}` },
  });

  const mailed = await sendMail({
    to: await teamInboxes(),
    subject: `🤝 Partenariat — ${data.company} (${data.partnership_type})`,
    html,
    text,
    replyTo: data.email,
    inline: [...INLINE_BASE, "partner"],
  });

  if (!saved && !mailed) return fail("L'envoi n'a pas pu aboutir. Réessayez plus tard.");
  revalidatePath("/admin");
  return success("Merci ! Votre demande de partenariat a bien été envoyée. Notre équipe vous répond sous 48 h.");
}

/* ------------------------------------------------------------------ */
/* Contact                                                             */
/* ------------------------------------------------------------------ */

export async function submitContact(_prev: FormState, formData: FormData): Promise<FormState> {
  if (looksLikeSpam(formData)) return success("Merci ! Votre message a bien été envoyé.");
  if (await rateLimited("contact")) return fail("Trop d'envois rapprochés. Réessayez dans quelques minutes.");

  const data = {
    name: field(formData, "name", 120),
    email: field(formData, "email", 200).toLowerCase(),
    subject: field(formData, "subject", 160),
    message: field(formData, "message", 4000),
  };
  const errors: Record<string, string> = {};
  if (data.name.length < 2) errors.name = "Indiquez votre nom.";
  if (!EMAIL_RE.test(data.email)) errors.email = "Adresse e-mail invalide.";
  if (data.message.length < 10) errors.message = "Votre message est trop court.";
  if (Object.keys(errors).length) return fail("Vérifiez les champs signalés.", errors);

  let saved = false;
  if (isDbConfigured()) {
    try {
      const sql = await db();
      await sql`INSERT INTO contact_messages (name, email, subject, message) VALUES (${data.name}, ${data.email}, ${data.subject || null}, ${data.message})`;
      saved = true;
    } catch (error) {
      console.error("[contact] enregistrement impossible", error);
    }
  }

  const { html, text } = renderEmail({
    preheader: `${data.name} : ${data.subject || data.message.slice(0, 80)}`,
    badge: "Message de contact",
    title: data.subject || "Nouveau message",
    intro: `${data.name} vous a écrit depuis le site.`,
    icon: "contact",
    accent: "#4f7cff",
    sections: [
      {
        heading: "Expéditeur",
        rows: [
          { label: "Nom", value: data.name },
          { label: "E-mail", value: data.email, href: `mailto:${data.email}` },
          { label: "Reçu le", value: nowFr() },
        ],
      },
      { heading: "Message", rows: [{ label: "Contenu", value: data.message, long: true }] },
    ],
    cta: { label: `Répondre à ${data.name}`, url: `mailto:${data.email}` },
  });
  const mailed = await sendMail({
    to: await teamInboxes(),
    subject: `✉️ Contact — ${data.subject || data.name}`,
    html,
    text,
    replyTo: data.email,
    inline: [...INLINE_BASE, "contact"],
  });

  if (!saved && !mailed) return fail("L'envoi n'a pas pu aboutir. Réessayez plus tard.");
  return success("Merci ! Votre message a bien été envoyé. Nous vous répondrons rapidement.");
}
