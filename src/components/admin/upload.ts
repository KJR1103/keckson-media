"use client";

import { upload } from "@vercel/blob/client";

export type UploadProgress = (percent: number) => void;

/** Envoie un fichier : directement vers Vercel Blob si disponible, sinon vers le stockage local de dev. */
export async function uploadMedia(file: File, blobEnabled: boolean, onProgress?: UploadProgress): Promise<string> {
  const folder = file.type.startsWith("video/") ? "articles/videos" : "articles/images";
  if (blobEnabled) {
    const result = await upload(`${folder}/${file.name}`, file, {
      access: "public",
      handleUploadUrl: "/api/admin/upload",
      multipart: file.size > 20 * 1024 * 1024,
      onUploadProgress: (e) => onProgress?.(Math.round(e.percentage)),
    });
    return result.url;
  }
  const data = new FormData();
  data.set("file", file);
  onProgress?.(30);
  const res = await fetch("/api/admin/upload", { method: "POST", body: data });
  if (res.status === 413) throw new Error("Fichier trop lourd pour cet envoi (4 Mo maximum). Réduisez la photo ou utilisez un lien YouTube pour la vidéo.");
  const json = (await res.json().catch(() => ({ error: `Erreur ${res.status} pendant l'envoi.` }))) as { url?: string; error?: string };
  if (!res.ok || !json.url) throw new Error(json.error || "Échec de l'envoi.");
  onProgress?.(100);
  return json.url;
}
