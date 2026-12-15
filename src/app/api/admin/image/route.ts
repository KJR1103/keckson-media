import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/server/auth";

const MAX_BYTES = 25 * 1024 * 1024;

/** Hôtes autorisés : images du site lui-même et du stockage Vercel Blob (jamais une adresse quelconque). */
function allowed(url: URL, origin: string) {
  return url.origin === origin || (url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com"));
}

/**
 * Relit une photo déjà téléversée pour pouvoir la recadrer dans le navigateur
 * (le recadrage se fait dans un canvas, qui exige une image de même origine).
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const requestUrl = new URL(request.url);
  const raw = requestUrl.searchParams.get("src") ?? "";
  let target: URL;
  try {
    target = new URL(raw, requestUrl.origin);
  } catch {
    return NextResponse.json({ error: "Adresse invalide." }, { status: 400 });
  }
  if (!allowed(target, requestUrl.origin)) return NextResponse.json({ error: "Image non autorisée." }, { status: 400 });

  const res = await fetch(target, { cache: "no-store", redirect: "error" }).catch(() => null);
  const type = res?.headers.get("content-type") ?? "";
  if (!res?.ok || !type.startsWith("image/")) return NextResponse.json({ error: "Image introuvable." }, { status: 404 });
  const body = await res.arrayBuffer();
  if (body.byteLength > MAX_BYTES) return NextResponse.json({ error: "Image trop lourde." }, { status: 413 });
  return new NextResponse(body, { headers: { "content-type": type, "cache-control": "private, max-age=300" } });
}
