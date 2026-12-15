import "server-only";
import nodemailer from "nodemailer";
import { EMAIL_ASSETS, type EmailAssetName } from "./email-assets";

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
  return (process.env.MAIL_TO || process.env.ADMIN_EMAIL || "").trim();
}

export function isMailConfigured() {
  return Boolean(inboxAddress() && (process.env.RESEND_API_KEY || (process.env.SMTP_HOST && process.env.SMTP_USER)));
}

function fromAddress() {
  return process.env.MAIL_FROM || (process.env.SMTP_USER ? `Keckson Media <${process.env.SMTP_USER}>` : "Keckson Media <onboarding@resend.dev>");
}

async function sendWithResend(message: MailMessage) {
  const attachments = [
    ...(message.inline ?? []).map((name) => ({
      filename: `${name}.${name === "logo" || name === "banner" ? "jpg" : "png"}`,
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
      from: fromAddress(),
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
    const port = Number(process.env.SMTP_PORT || 465);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  await transporter.sendMail({
    from: fromAddress(),
    to: message.to,
    subject: message.subject,
    html: message.html,
    text: message.text,
    replyTo: message.replyTo,
    attachments: [
      ...(message.inline ?? []).map((name) => ({
        filename: `${name}.${name === "logo" || name === "banner" ? "jpg" : "png"}`,
        content: Buffer.from(EMAIL_ASSETS[name], "base64"),
        cid: name,
      })),
      ...(message.attachments ?? []),
    ],
  });
}

/** Envoie un e-mail. Renvoie false (sans lever d'erreur) si l'envoi est impossible. */
export async function sendMail(message: MailMessage): Promise<boolean> {
  const recipients = Array.isArray(message.to) ? message.to.filter(Boolean) : message.to;
  if (!recipients || (Array.isArray(recipients) && recipients.length === 0)) return false;
  if (!process.env.RESEND_API_KEY && !(process.env.SMTP_HOST && process.env.SMTP_USER)) {
    console.warn(`[mail] non configuré — e-mail « ${message.subject} » non envoyé.`);
    return false;
  }
  try {
    if (process.env.RESEND_API_KEY) await sendWithResend({ ...message, to: recipients });
    else await sendWithSmtp({ ...message, to: recipients });
    return true;
  } catch (error) {
    console.error("[mail] échec d'envoi :", error instanceof Error ? error.message : error);
    return false;
  }
}
