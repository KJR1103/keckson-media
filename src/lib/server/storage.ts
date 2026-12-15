import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

export function isBlobConfigured() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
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
    const blob = await put(name, file, { access: "public", contentType: file.type || undefined });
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
