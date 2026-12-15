import "server-only";
import { headers } from "next/headers";

const hits = new Map<string, number[]>();

/** Limite simple : 5 envois par tranche de 10 minutes et par adresse IP. */
export async function rateLimited(scope: string, max = 5, windowMs = 10 * 60_000) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "local").trim();
  const key = `${scope}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) return true;
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

/** Pot de miel + délai minimal de remplissage pour écarter les robots. */
export function looksLikeSpam(formData: FormData) {
  if (String(formData.get("website_url") ?? "").trim() !== "") return true;
  const started = Number(formData.get("started_at"));
  if (Number.isFinite(started) && started > 0 && Date.now() - started < 2500) return true;
  return false;
}

export function field(formData: FormData, name: string, max = 500) {
  return String(formData.get(name) ?? "").trim().slice(0, max);
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeUrl(value: string) {
  const v = value.trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  return `https://${v}`;
}
