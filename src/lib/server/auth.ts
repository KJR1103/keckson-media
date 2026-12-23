import "server-only";
import { createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, isDbConfigured, grantDesignatedCoOwners } from "./db";
import { adminEmail } from "./settings";
import { effectivePermissions, type Permission, type Role } from "@/lib/permissions";

export type { Role, Permission };

const scrypt = promisify(scryptCb) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export interface SessionUser {
  id: number;
  email: string;
  name: string;
  role: Role;
  /** Propriétaire ou copropriétaire : toutes les permissions, statistiques et configuration. */
  isOwner: boolean;
  /** Propriétaire principal du site (le seul qui peut nommer ou retirer un copropriétaire). */
  isMainOwner: boolean;
  permissions: Permission[];
}

export const SESSION_COOKIE = "km_session";
const SESSION_DAYS = 7;
export const MIN_PASSWORD = 8;

/** Clé serveur (sessions, empreintes anonymes des visites). */
export function secret() {
  const value = process.env.AUTH_SECRET;
  if (value && value.length >= 16) return value;
  // Sans AUTH_SECRET : clé dérivée de secrets déjà présents côté serveur (jamais exposés au navigateur).
  return createHash("sha256")
    .update(`km|${process.env.DATABASE_URL ?? process.env.POSTGRES_URL ?? ""}|${process.env.ADMIN_PASSWORD ?? ""}`)
    .digest("base64url");
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt:${salt.toString("base64")}:${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string | null) {
  if (!stored) return false;
  const [scheme, saltB64, keyB64] = stored.split(":");
  if (scheme !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const key = await scrypt(password, Buffer.from(saltB64, "base64"), expected.length);
  return key.length === expected.length && timingSafeEqual(key, expected);
}

export function passwordProblem(password: string): string | null {
  if (password.length < MIN_PASSWORD) return `${MIN_PASSWORD} caractères minimum.`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Mélangez au moins des lettres et des chiffres.";
  return null;
}

/* ---------------- Session (cookie signé, révocable via session_version) ---------------- */

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function createSessionToken(userId: number, version: number) {
  const payload = Buffer.from(JSON.stringify({ uid: userId, v: version, exp: Date.now() + SESSION_DAYS * 86400_000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function readSessionToken(token: string | undefined): { uid: number; v: number } | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { uid?: number; v?: number; exp?: number };
    if (!data.uid || !data.exp || data.exp < Date.now()) return null;
    return { uid: data.uid, v: data.v ?? 1 };
  } catch {
    return null;
  }
}

export async function startSession(userId: number) {
  const sql = await db();
  const [row] = await sql<{ session_version: number }[]>`
    UPDATE users SET last_login_at = NOW() WHERE id = ${userId} RETURNING session_version
  `;
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(userId, row.session_version), {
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

/** Déconnecte toutes les sessions ouvertes d'un compte (changement de mot de passe, désactivation…). */
export async function revokeSessions(userId: number) {
  const sql = await db();
  await sql`UPDATE users SET session_version = session_version + 1 WHERE id = ${userId}`;
}

interface UserRow {
  id: number;
  email: string;
  name: string;
  role: Role;
  permissions: string[] | null;
  is_owner: boolean;
  co_owner: boolean;
  session_version: number;
}

function toSessionUser(row: UserRow): SessionUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    isOwner: row.is_owner || row.co_owner,
    isMainOwner: row.is_owner,
    permissions: effectivePermissions({ ...row, is_owner: row.is_owner || row.co_owner }),
  };
}

/** Utilisateur connecté (vérifié en base à chaque requête) ou null. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  if (!isDbConfigured()) return null;
  const store = await cookies();
  const session = readSessionToken(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const sql = await db();
  const [row] = await sql<UserRow[]>`
    SELECT id, email, name, role, permissions, is_owner, co_owner, session_version
    FROM users WHERE id = ${session.uid} AND active = TRUE AND password_hash IS NOT NULL LIMIT 1
  `;
  if (!row || row.session_version !== session.v) return null;
  return toSessionUser(row);
}

export function can(user: SessionUser, permission: Permission) {
  return user.isOwner || user.permissions.includes(permission);
}

/** À appeler en tête de chaque page et action protégée. */
export async function requireUser(permission?: Permission): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/connexion");
  if (permission && !can(user, permission)) redirect("/admin?refus=1");
  return user;
}

/* ---------------- Compte propriétaire ---------------- */

/**
 * Crée le compte propriétaire (adresse du site + ADMIN_PASSWORD) s'il n'existe pas.
 * Le mot de passe de l'environnement n'écrase jamais un mot de passe changé ensuite.
 */
export async function ensureBootstrapAdmin() {
  const email = adminEmail();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !isDbConfigured()) return;
  const sql = await db();
  const [existing] = await sql<{ id: number; is_owner: boolean }[]>`SELECT id, is_owner FROM users WHERE email = ${email} LIMIT 1`;
  if (existing) {
    if (!existing.is_owner) await sql`UPDATE users SET is_owner = TRUE, role = 'admin', active = TRUE WHERE id = ${existing.id}`;
    return;
  }
  if (!password) return;
  await sql`
    INSERT INTO users (email, name, role, password_hash, is_owner)
    VALUES (${email}, ${process.env.ADMIN_NAME?.trim() || "Administrateur"}, 'admin', ${await hashPassword(password)}, TRUE)
    ON CONFLICT (email) DO NOTHING
  `;
}

export type LoginFailure = "unknown" | "password" | "inactive" | "not_activated";

export async function checkLogin(email: string, password: string): Promise<
  { user: SessionUser } | { failure: LoginFailure; userId?: number; name?: string; role?: string }
> {
  await ensureBootstrapAdmin();
  const sql = await db();
  await grantDesignatedCoOwners(sql); // compte invité après le démarrage du site
  const [row] = await sql<(UserRow & { password_hash: string | null; active: boolean })[]>`
    SELECT id, email, name, role, permissions, is_owner, co_owner, session_version, password_hash, active
    FROM users WHERE lower(email) = ${email.trim().toLowerCase()} LIMIT 1
  `;
  if (!row) {
    await hashPassword(password); // temps constant approximatif
    return { failure: "unknown" };
  }
  if (!row.active) return { failure: "inactive" };
  if (!row.password_hash) return { failure: "not_activated", userId: row.id, name: row.name, role: row.role };
  if (!(await verifyPassword(password, row.password_hash))) return { failure: "password" };
  return { user: toSessionUser(row) };
}

export async function authenticate(email: string, password: string): Promise<SessionUser | null> {
  const result = await checkLogin(email, password);
  return "user" in result ? result.user : null;
}

/* ---------------- Liens à usage unique (invitation, réinitialisation) ---------------- */

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createUserToken(userId: number, purpose: "invitation" | "reset") {
  const sql = await db();
  const token = randomBytes(32).toString("base64url");
  const hours = purpose === "invitation" ? 7 * 24 : 2;
  // Un seul lien valide à la fois par compte et par usage.
  await sql`UPDATE user_tokens SET used_at = NOW() WHERE user_id = ${userId} AND purpose = ${purpose} AND used_at IS NULL`;
  await sql`
    INSERT INTO user_tokens (user_id, token_hash, purpose, expires_at)
    VALUES (${userId}, ${hashToken(token)}, ${purpose}, NOW() + ${`${hours} hours`}::interval)
  `;
  return { token, hours };
}

export interface TokenInfo {
  tokenId: number;
  userId: number;
  purpose: "invitation" | "reset";
  name: string;
  email: string;
  role: Role;
}

export async function findValidToken(token: string): Promise<TokenInfo | null> {
  if (!token || token.length < 20 || !isDbConfigured()) return null;
  const sql = await db();
  const [row] = await sql<{ id: number; user_id: number; purpose: "invitation" | "reset"; name: string; email: string; role: Role }[]>`
    SELECT t.id, t.user_id, t.purpose, u.name, u.email, u.role
    FROM user_tokens t JOIN users u ON u.id = t.user_id
    WHERE t.token_hash = ${hashToken(token)} AND t.used_at IS NULL AND t.expires_at > NOW() AND u.active = TRUE
    LIMIT 1
  `;
  return row ? { tokenId: row.id, userId: row.user_id, purpose: row.purpose, name: row.name, email: row.email, role: row.role } : null;
}

/** Consomme le lien et enregistre le nouveau mot de passe (toutes les autres sessions sont fermées). */
export async function consumeTokenAndSetPassword(token: string, password: string): Promise<number | null> {
  const info = await findValidToken(token);
  if (!info) return null;
  const sql = await db();
  const [used] = await sql<{ id: number }[]>`
    UPDATE user_tokens SET used_at = NOW() WHERE id = ${info.tokenId} AND used_at IS NULL RETURNING id
  `;
  if (!used) return null;
  await sql`
    UPDATE users SET password_hash = ${await hashPassword(password)}, session_version = session_version + 1
    WHERE id = ${info.userId}
  `;
  return info.userId;
}
