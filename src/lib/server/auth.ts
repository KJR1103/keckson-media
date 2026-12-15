import "server-only";
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, isDbConfigured } from "./db";

const scrypt = promisify(scryptCb) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export type Role = "admin" | "redacteur";

export interface SessionUser {
  id: number;
  email: string;
  name: string;
  role: Role;
}

export const SESSION_COOKIE = "km_session";
const SESSION_DAYS = 7;

function secret() {
  const value = process.env.AUTH_SECRET;
  if (value && value.length >= 16) return value;
  if (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production") {
    throw new Error("AUTH_SECRET manquant : ajoutez une chaîne aléatoire d'au moins 32 caractères.");
  }
  // Repli de développement / prévisualisation : dérivé des identifiants admin.
  return `km-dev-${process.env.ADMIN_PASSWORD ?? "local"}-${process.env.DATABASE_URL ?? ""}`;
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt:${salt.toString("base64")}:${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, saltB64, keyB64] = stored.split(":");
  if (scheme !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const key = await scrypt(password, Buffer.from(saltB64, "base64"), expected.length);
  return key.length === expected.length && timingSafeEqual(key, expected);
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export function createSessionToken(userId: number) {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Date.now() + SESSION_DAYS * 86400_000 })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function readSessionToken(token: string | undefined): number | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { uid?: number; exp?: number };
    if (!data.uid || !data.exp || data.exp < Date.now()) return null;
    return data.uid;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: number) {
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** Utilisateur connecté (vérifié en base à chaque requête) ou null. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  if (!isDbConfigured()) return null;
  const store = await cookies();
  const uid = readSessionToken(store.get(SESSION_COOKIE)?.value);
  if (!uid) return null;
  const client = await db();
  const rows = await client<SessionUser[]>`
    SELECT id, email, name, role FROM users WHERE id = ${uid} AND active = TRUE LIMIT 1
  `;
  return rows[0] ?? null;
}

/** À appeler en tête de chaque page et action protégée. */
export async function requireUser(role?: Role): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/connexion");
  if (role === "admin" && user.role !== "admin") redirect("/admin?refus=1");
  return user;
}

/**
 * Crée (ou réactive) le compte administrateur défini par ADMIN_EMAIL / ADMIN_PASSWORD.
 * Le mot de passe de l'environnement n'écrase jamais un mot de passe changé ensuite.
 */
export async function ensureBootstrapAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || !isDbConfigured()) return;
  const client = await db();
  const existing = await client`SELECT id FROM users WHERE email = ${email} LIMIT 1`;
  if (existing.length > 0) return;
  await client`
    INSERT INTO users (email, name, role, password_hash)
    VALUES (${email}, ${process.env.ADMIN_NAME?.trim() || "Administrateur"}, 'admin', ${await hashPassword(password)})
    ON CONFLICT (email) DO NOTHING
  `;
}

export async function authenticate(email: string, password: string): Promise<SessionUser | null> {
  await ensureBootstrapAdmin();
  const client = await db();
  const rows = await client<(SessionUser & { password_hash: string; active: boolean })[]>`
    SELECT id, email, name, role, password_hash, active FROM users WHERE email = ${email.trim().toLowerCase()} LIMIT 1
  `;
  const row = rows[0];
  if (!row || !row.active) {
    // Temps constant approximatif pour ne pas révéler l'existence du compte.
    await hashPassword(password);
    return null;
  }
  if (!(await verifyPassword(password, row.password_hash))) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}
