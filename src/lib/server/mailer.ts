import "server-only";
import nodemailer from "nodemailer";
import { EMAIL_ASSETS, type EmailAssetName } from "./email-assets";
import { inboxEmail, smtpSettings } from "./settings";
import { db, isDbConfigured } from "./db";

export interface MailAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
  /** Identifiant pour afficher la pièce jointe dans le corps (src="cid:…"). */
  cid?: string;
}

export interface MailMessage {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  inline?: EmailAssetName[];
  attachments?: MailAttachment[];
}

/** Adresse(s) qui reçoivent les formulaires du site. */
export function inboxAddress() {
  return inboxEmail();
}

/** Destinataires des formulaires : la boîte du site, plus les copropriétaires actifs. */
export async function teamInboxes(): Promise<string[]> {
  const list = [inboxAddress()];
  try {
    if (isDbConfigured()) {
      const sql = await db();
      const rows = await sql<{ email: string }[]>`SELECT email FROM users WHERE co_owner AND active AND password_hash IS NOT NULL`;
      list.push(...rows.map((r) => r.email));
    }
  } catch (error) {
    console.error("[mail] copropriétaires non lus :", error instanceof Error ? error.message : error);
  }
  return [...new Set(list.filter(Boolean).map((e) => e.trim().toLowerCase()))];
}

export function isMailConfigured() {
  const smtp = smtpSettings();
  return Boolean(inboxAddress() && (process.env.RESEND_API_KEY || (smtp.host && smtp.user && smtp.pass)));
}

function fromAddress(via: "resend" | "smtp") {
  const smtp = smtpSettings();
  if (via === "smtp") {
    // Gmail impose son propre compte comme expéditeur : MAIL_FROM n'est utilisé que s'il s'agit de la même adresse.
    const from = process.env.MAIL_FROM;
    return from && smtp.user && from.toLowerCase().includes(smtp.user.toLowerCase()) ? from : `Keckson Media <${smtp.user}>`;
  }
  return process.env.MAIL_FROM || "Keckson Media <onboarding@resend.dev>";
}

async function sendWithResend(message: MailMessage) {
  const attachments = [
    ...(message.inline ?? []).map((name) => ({
      filename: `${name}.${name === "banner" ? "jpg" : "png"}`,
      content: EMAIL_ASSETS[name],
      content_id: name,
    })),
    ...(message.attachments ?? []).map((a) => ({
      filename: a.filename,
      content: a.content.toString("base64"),
      ...(a.cid ? { content_id: a.cid } : {}),
    })),
  ];
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: fromAddress("resend"),
      to: Array.isArray(message.to) ? message.to : [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
      ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      ...(attachments.length ? { attachments } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

async function sendWithSmtp(message: MailMessage) {
  if (!transporter) {
    const smtp = smtpSettings();
    transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: { user: smtp.user, pass: smtp.pass },
      // Un serveur muet ne doit jamais bloquer l'administration.
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 30_000,
    });
  }
  await transporter.sendMail({
    from: fromAddress("smtp"),
    to: message.to,
    subject: message.subject,
    html: message.html,
    text: message.text,
    replyTo: message.replyTo,
    attachments: [
      ...(message.inline ?? []).map((name) => ({
        filename: `${name}.${name === "banner" ? "jpg" : "png"}`,
        content: Buffer.from(EMAIL_ASSETS[name], "base64"),
        cid: name,
      })),
      ...(message.attachments ?? []),
    ],
  });
}

export type MailResult = { ok: true; via: "resend" | "smtp" } | { ok: false; reason: string };

/** Traduit une erreur d'envoi en explication claire pour l'administrateur. */
export function explainMailError(error: unknown, via: "resend" | "smtp"): string {
  const raw = error instanceof Error ? error.message : String(error);
  const code = (error as { code?: string; responseCode?: number })?.code ?? "";
  const status = (error as { responseCode?: number })?.responseCode ?? 0;
  if (via === "resend") {
    if (/testing emails|verify a domain|own email address/i.test(raw)) {
      return "Resend est en mode test : sans domaine vérifié, il n'envoie qu'à l'adresse du compte Resend. Solution : vérifiez votre domaine sur resend.com/domains puis mettez MAIL_FROM (ex. Keckson Media <contact@votre-domaine>), ou supprimez RESEND_API_KEY dans Vercel pour envoyer avec Gmail (SMTP_USER + SMTP_PASS).";
    }
    if (/401|api key is invalid|invalid_api_key|missing api key/i.test(raw)) {
      return "La clé RESEND_API_KEY est invalide ou révoquée. Créez-en une nouvelle sur resend.com/api-keys et mettez-la à jour dans Vercel.";
    }
    if (/422|from|domain is not verified/i.test(raw)) {
      return "Resend refuse l'expéditeur (MAIL_FROM) : son domaine doit être vérifié sur resend.com/domains.";
    }
    if (/429|rate limit|quota/i.test(raw)) return "Resend : quota d'envoi atteint. Réessayez plus tard.";
    return `Resend a refusé l'envoi (${raw.slice(0, 160)}).`;
  }
  if (code === "EAUTH" || status === 535 || /535|username and password not accepted|invalid login|badcredentials/i.test(raw)) {
    return "Gmail refuse la connexion : SMTP_PASS doit être un « mot de passe d'application » de 16 caractères (pas le mot de passe Gmail habituel), créé sur myaccount.google.com/apppasswords avec la validation en 2 étapes activée, et SMTP_USER doit être exactement cette adresse Gmail.";
  }
  if (["ECONNECTION", "ETIMEDOUT", "ESOCKET", "ENOTFOUND", "ECONNREFUSED"].includes(code)) {
    return "Impossible de joindre le serveur d'envoi : vérifiez SMTP_HOST (smtp.gmail.com) et SMTP_PORT (465).";
  }
  if (code === "EENVELOPE" || /recipient|550|553/i.test(raw)) {
    return "L'adresse du destinataire a été refusée. Vérifiez qu'elle est correctement écrite.";
  }
  if (/daily user sending limit|limit exceeded|454|421/i.test(raw)) {
    return "Gmail a temporairement bloqué les envois (limite quotidienne). Réessayez plus tard.";
  }
  return `Le serveur d'envoi a refusé l'e-mail (${raw.slice(0, 160)}).`;
}

function smtpReady() {
  const smtp = smtpSettings();
  return Boolean(smtp.host && smtp.user && smtp.pass);
}

/**
 * Envoie un e-mail et indique précisément pourquoi il n'est pas parti.
 * Si Resend refuse (par exemple en mode test) et que Gmail est configuré, Gmail prend le relais.
 */
export async function sendMailResult(message: MailMessage): Promise<MailResult> {
  const recipients = Array.isArray(message.to) ? message.to.filter(Boolean) : message.to;
  if (!recipients || (Array.isArray(recipients) && recipients.length === 0)) return { ok: false, reason: "Aucun destinataire." };
  const hasResend = Boolean(process.env.RESEND_API_KEY);
  if (!hasResend && !smtpReady()) {
    console.warn(`[mail] non configuré — e-mail « ${message.subject} » non envoyé.`);
    return {
      ok: false,
      reason: "L'envoi d'e-mails n'est pas configuré : ajoutez SMTP_USER (adresse Gmail) et SMTP_PASS (mot de passe d'application) dans Vercel, puis redéployez.",
    };
  }
  const msg = { ...message, to: recipients };
  let resendError = "";
  if (hasResend) {
    try {
      await sendWithResend(msg);
      return { ok: true, via: "resend" };
    } catch (error) {
      console.error("[mail] échec Resend :", error instanceof Error ? error.message : error);
      resendError = explainMailError(error, "resend");
      if (!smtpReady()) return { ok: false, reason: resendError };
    }
  }
  try {
    await sendWithSmtp(msg);
    if (resendError) console.warn("[mail] envoyé avec Gmail après l'échec de Resend.");
    return { ok: true, via: "smtp" };
  } catch (error) {
    transporter = null;
    console.error("[mail] échec SMTP :", error instanceof Error ? error.message : error);
    const smtpError = explainMailError(error, "smtp");
    return { ok: false, reason: resendError ? `${resendError} — Gmail a aussi échoué : ${smtpError}` : smtpError };
  }
}

/** Envoie un e-mail. Renvoie false (sans lever d'erreur) si l'envoi est impossible. */
export async function sendMail(message: MailMessage): Promise<boolean> {
  return (await sendMailResult(message)).ok;
}
