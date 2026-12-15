import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

/**
 * Jeton Vercel Blob en lecture/écriture. Vercel le nomme BLOB_READ_WRITE_TOKEN,
 * ou <PRÉFIXE>_READ_WRITE_TOKEN si un préfixe personnalisé a été choisi en reliant le stockage.
 */
export function blobToken(): string | undefined {
  if (process.env.BLOB_READ_WRITE_TOKEN) return process.env.BLOB_READ_WRITE_TOKEN;
  for (const [key, value] of Object.entries(process.env)) {
    if (key.endsWith("_READ_WRITE_TOKEN") && value?.startsWith("vercel_blob_rw_")) return value;
  }
  return undefined;
}

/** Stockage relié uniquement par identifiant (authentification OIDC de Vercel, sans jeton). */
function blobOidcOnly() {
  return !blobToken() && Boolean(process.env.BLOB_STORE_ID) && Boolean(process.env.VERCEL);
}

export function isBlobConfigured() {
  return Boolean(blobToken()) || blobOidcOnly();
}

/** Envoi direct navigateur → Blob (gros fichiers) : nécessite le jeton lecture/écriture. */
export function isDirectUploadAvailable() {
  return Boolean(blobToken());
}

/** Message d'aide expliquant pourquoi le téléversement est indisponible (null si tout va bien). */
export function storageProblem(): string | null {
  if (isStorageAvailable()) return null;
  return "Vercel Blob n'est pas relié à ce déploiement (variable BLOB_READ_WRITE_TOKEN absente). Dans Vercel : Storage → votre stockage Blob → Connect Project (Production, Preview, Development), puis Redeploy.";
}

/** Traduit les erreurs Blob courantes en message clair. */
export function blobErrorMessage(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  if (/private/i.test(msg)) return "Votre stockage Vercel Blob est en mode privé : créez un stockage Blob « Public », reliez-le au projet et redéployez.";
  if (/token|credential/i.test(msg)) return "Jeton Vercel Blob invalide : reliez de nouveau le stockage au projet puis redéployez.";
  return `Erreur de stockage : ${msg}`;
}

/** Stockage local autorisé uniquement en développement (Vercel a un disque en lecture seule). */
export function isLocalStorageAllowed() {
  return !isBlobConfigured() && (process.env.NODE_ENV !== "production" || process.env.LOCAL_UPLOADS === "1");
}

export function isStorageAvailable() {
  return isBlobConfigured() || isLocalStorageAllowed();
}

function safeName(name: string) {
  const ext = path.extname(name).toLowerCase().replace(/[^.a-z0-9]/g, "").slice(0, 6) || ".bin";
  const base = path
    .basename(name, path.extname(name))
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "fichier";
  return `${base}-${randomBytes(4).toString("hex")}${ext}`;
}

/** Enregistre un fichier et renvoie son URL publique, ou null si aucun stockage n'est disponible. */
export async function saveUpload(file: File, folder: string): Promise<string | null> {
  const name = `${folder}/${safeName(file.name)}`;
  if (isBlobConfigured()) {
    const blob = await put(name, file, { access: "public", contentType: file.type || undefined, token: blobToken() });
    return blob.url;
  }
  if (isLocalStorageAllowed()) {
    const target = path.join(process.cwd(), "public", "uploads", name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, Buffer.from(await file.arrayBuffer()));
    return `/uploads/${name}`;
  }
  return null;
}
