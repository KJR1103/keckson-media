import "server-only";
import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;

const globalForDb = globalThis as unknown as { __kmSql?: Sql; __kmSchema?: Promise<void> };

function connectionString() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

export function isDbConfigured() {
  return connectionString().length > 0;
}

export function sql(): Sql {
  if (!isDbConfigured()) {
    throw new Error("Base de données non configurée (DATABASE_URL manquante).");
  }
  if (!globalForDb.__kmSql) {
    const url = connectionString();
    const local = /localhost|127\.0\.0\.1/.test(url);
    globalForDb.__kmSql = postgres(url, {
      max: 5,
      idle_timeout: 20,
      connect_timeout: 10,
      ssl: local ? false : "require",
      prepare: false,
      onnotice: () => {},
    });
  }
  return globalForDb.__kmSql;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'redacteur')),
  password_hash TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS articles (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  cover_url TEXT,
  video_url TEXT,
  youtube_id TEXT,
  status TEXT NOT NULL DEFAULT 'brouillon' CHECK (status IN ('brouillon', 'en_attente', 'publie', 'refuse')),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reviewer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  review_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS articles_status_idx ON articles (status, published_at DESC);
CREATE INDEX IF NOT EXISTS articles_category_idx ON articles (category, published_at DESC);

CREATE TABLE IF NOT EXISTS partners (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  logo_url TEXT,
  website TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS partner_requests (
  id SERIAL PRIMARY KEY,
  company TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  sector TEXT,
  partnership_type TEXT,
  budget TEXT,
  website TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'nouveau',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS talents (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('candidature', 'recommandation')),
  artist_name TEXT NOT NULL,
  discipline TEXT,
  city TEXT,
  style TEXT,
  links TEXT,
  bio TEXT NOT NULL,
  photo_url TEXT,
  talent_email TEXT,
  talent_phone TEXT,
  submitter_name TEXT,
  submitter_email TEXT,
  submitter_phone TEXT,
  submitter_relation TEXT,
  status TEXT NOT NULL DEFAULT 'nouveau' CHECK (status IN ('nouveau', 'retenu', 'refuse')),
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Comptes : permissions individuelles, invitations, sessions révocables
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
-- Modification proposée d'un article déjà publié (la version en ligne reste visible jusqu'à validation).
ALTER TABLE articles ADD COLUMN IF NOT EXISTS revision JSONB;
-- Anciennes adresses d'un article dont l'URL a été changée (redirigées vers la nouvelle).
ALTER TABLE articles ADD COLUMN IF NOT EXISTS old_slugs TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS revision_status TEXT;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS revision_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS revision_at TIMESTAMPTZ;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS revision_note TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS permissions TEXT[];
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_owner BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS co_owner BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS co_owner_auto BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS invited_by INTEGER REFERENCES users(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS user_tokens (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  purpose TEXT NOT NULL CHECK (purpose IN ('invitation', 'reset')),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pages vues (mesure d'audience intégrée, sans cookie ni adresse IP).
CREATE TABLE IF NOT EXISTS page_views (
  id BIGSERIAL PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  visitor TEXT NOT NULL,
  path TEXT NOT NULL,
  referrer TEXT,
  country TEXT,
  device TEXT,
  browser TEXT,
  os TEXT
);
CREATE INDEX IF NOT EXISTS page_views_at_idx ON page_views (at);
CREATE INDEX IF NOT EXISTS page_views_visitor_idx ON page_views (visitor, at);
`;

async function createSchema(attempt = 0): Promise<void> {
  try {
    await sql().unsafe(SCHEMA);
  } catch (error) {
    // Plusieurs instances peuvent créer le schéma en même temps : on réessaie une fois.
    if (attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
      return createSchema(attempt + 1);
    }
    throw error;
  }
}

/**
 * Comptes qui reçoivent d'office l'accès propriétaire (empreinte SHA-256 de l'e-mail en minuscules :
 * le dépôt est public, l'adresse n'y figure pas en clair).
 */
const CO_OWNER_EMAIL_HASHES = ["5d52871031ec97c26a7d152dae597b66a6e1b69bdf659f8b739973ea00b5a826"];

/** Attribue le badge une seule fois par compte : un retrait décidé ensuite reste définitif. */
export async function grantDesignatedCoOwners(client: Sql) {
  await client`
    UPDATE users SET co_owner = TRUE, co_owner_auto = TRUE, role = 'admin'
    WHERE NOT co_owner_auto AND NOT is_owner
      AND encode(sha256(convert_to(lower(email), 'UTF8')), 'hex') IN ${client(CO_OWNER_EMAIL_HASHES)}
  `;
}

/** Crée les tables au premier appel (idempotent). */
export async function db(): Promise<Sql> {
  const client = sql();
  if (!globalForDb.__kmSchema) {
    globalForDb.__kmSchema = createSchema()
      .then(() => grantDesignatedCoOwners(client))
      .catch((error) => {
      globalForDb.__kmSchema = undefined;
      throw error;
    });
  }
  await globalForDb.__kmSchema;
  return client;
}

/** Exécute une lecture publique : renvoie la valeur de repli si la base est absente ou en erreur. */
export async function safeQuery<T>(fallback: T, run: (client: Sql) => Promise<T>): Promise<T> {
  if (!isDbConfigured()) return fallback;
  try {
    return await run(await db());
  } catch (error) {
    console.error("[db] lecture impossible :", error instanceof Error ? error.message : error);
    return fallback;
  }
}
