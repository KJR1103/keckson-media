import "server-only";

/**
 * Adresse du propriétaire du site : compte administrateur par défaut
 * et boîte qui reçoit les formulaires. Modifiable via ADMIN_EMAIL / MAIL_TO.
 */
export const OWNER_EMAIL = "renekaba1103@gmail.com";

export function adminEmail() {
  return (process.env.ADMIN_EMAIL || OWNER_EMAIL).trim().toLowerCase();
}

export function inboxEmail() {
  return (process.env.MAIL_TO || adminEmail()).trim();
}

/** Mot de passe d'application Gmail : Google l'affiche avec des espaces, on les retire. */
export function smtpPassword() {
  return (process.env.SMTP_PASS || "").replace(/\s+/g, "");
}

/** Par défaut : envoi via Gmail depuis l'adresse du propriétaire dès que SMTP_PASS est renseigné. */
export function smtpSettings() {
  const pass = smtpPassword();
  const host = process.env.SMTP_HOST || (pass ? "smtp.gmail.com" : "");
  const user = process.env.SMTP_USER || (pass ? inboxEmail() : "");
  return { host, user, pass, port: Number(process.env.SMTP_PORT || 465) };
}
