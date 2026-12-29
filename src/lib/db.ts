import { Pool, type QueryResult, type QueryResultRow } from "pg";

let pool: Pool | null = null;
let schemaPromise: Promise<void> | null = null;

function isTransientDbError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; message?: string };
  const code = String(e.code || "");
  const msg = String(e.message || "").toLowerCase();
  return (
    code === "ENOTFOUND" ||
    code === "EAI_AGAIN" ||
    code === "ECONNRESET" ||
    code === "ECONNREFUSED" ||
    code === "ETIMEDOUT" ||
    code === "EPIPE" ||
    code === "57P01" ||
    code === "57P02" ||
    code === "57P03" ||
    code === "08006" ||
    code === "08003" ||
    code === "08000" ||
    msg.includes("connection terminated") ||
    msg.includes("getaddrinfo") ||
    msg.includes("server closed the connection") ||
    msg.includes("timeout expired") ||
    msg.includes("client has encountered a connection error")
  );
}

function createPool(): Pool {
  const connStr = process.env["DATABASE_URL"] || "";
  const isLocal =
    connStr.includes("localhost") || connStr.includes("127.0.0.1");
  const isProd = process.env["NODE_ENV"] === "production" || (!isLocal && Boolean(connStr));

  const p = new Pool({
    connectionString: connStr,
    ssl: isProd && !isLocal ? { rejectUnauthorized: false } : false,
    max: 6,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 15_000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000,
    statement_timeout: 60_000,
  });

  // Prevent unhandled pool errors on dropped idle connections from crashing the server
  p.on("error", (err) => {
    console.warn("Postgres idle pool error (will reconnect):", err.message);
  });

  return p;
}

export function getDb(): Pool {
  if (!pool) {
    pool = createPool();
  }
  return pool;
}

export async function resetDbPool(): Promise<void> {
  if (!pool) return;
  const old = pool;
  pool = null;
  try {
    await old.end();
  } catch {
    // ignore
  }
}

/** Run a query with automatic retry + reconnect on transient Render Postgres / DNS blips. */
export async function queryWithRetry<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
  retries = 3,
): Promise<QueryResult<T>> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const db = getDb();
      return await db.query<T>(text, params);
    } catch (err) {
      lastErr = err;
      if (!isTransientDbError(err) || attempt === retries) {
        throw err;
      }
      const delayMs = 350 * (attempt + 1);
      console.warn(
        `Transient DB error (attempt ${attempt + 1}/${retries + 1}): ${(err as Error)?.message}. Retrying in ${delayMs}ms…`,
      );
      if (
        String((err as Error)?.message || "").toLowerCase().includes("terminated") ||
        String((err as { code?: string })?.code || "") === "ENOTFOUND"
      ) {
        await resetDbPool();
      }
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw lastErr;
}

export async function ensureSchema(): Promise<void> {
  if (schemaPromise) return schemaPromise;
  schemaPromise = (async () => {
    await queryWithRetry(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL DEFAULT '',
        handle TEXT UNIQUE NOT NULL DEFAULT '',
        email TEXT UNIQUE NOT NULL,
        avatar TEXT DEFAULT '',
        cover TEXT DEFAULT '',
        bio TEXT DEFAULT '',
        preferences TEXT[] DEFAULT '{}',
        onboarded BOOLEAN DEFAULT false,
        from_google BOOLEAN DEFAULT false,
        is_private BOOLEAN DEFAULT false,
        is_deactivated BOOLEAN DEFAULT false,
        password_hash TEXT DEFAULT '',
        passkey_id TEXT DEFAULT '',
        settings JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      ALTER TABLE users ADD COLUMN IF NOT EXISTS is_private BOOLEAN DEFAULT false;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS is_deactivated BOOLEAN DEFAULT false;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT DEFAULT '';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS passkey_id TEXT DEFAULT '';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{}'::jsonb;

      CREATE TABLE IF NOT EXISTS videos (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT DEFAULT '',
        creator_id TEXT NOT NULL,
        video_url TEXT NOT NULL,
        thumbnail_url TEXT DEFAULT '',
        category TEXT DEFAULT '',
        media_type TEXT DEFAULT 'video',
        visibility TEXT DEFAULT 'everyone',
        allow_comments BOOLEAN DEFAULT true,
        allow_reuse BOOLEAN DEFAULT true,
        allow_visual_search BOOLEAN DEFAULT true,
        allow_downloads BOOLEAN DEFAULT true,
        high_quality BOOLEAN DEFAULT true,
        audience_control BOOLEAN DEFAULT false,
        targeted_countries TEXT[] DEFAULT '{}',
        view_count INTEGER DEFAULT 0,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      ALTER TABLE videos ADD COLUMN IF NOT EXISTS media_type TEXT DEFAULT 'video';
      ALTER TABLE videos ADD COLUMN IF NOT EXISTS visibility TEXT DEFAULT 'everyone';
      ALTER TABLE videos ADD COLUMN IF NOT EXISTS allow_comments BOOLEAN DEFAULT true;
      ALTER TABLE videos ADD COLUMN IF NOT EXISTS allow_reuse BOOLEAN DEFAULT true;
      ALTER TABLE videos ADD COLUMN IF NOT EXISTS allow_visual_search BOOLEAN DEFAULT true;
      ALTER TABLE videos ADD COLUMN IF NOT EXISTS allow_downloads BOOLEAN DEFAULT true;
      ALTER TABLE videos ADD COLUMN IF NOT EXISTS high_quality BOOLEAN DEFAULT true;
      ALTER TABLE videos ADD COLUMN IF NOT EXISTS audience_control BOOLEAN DEFAULT false;
      ALTER TABLE videos ADD COLUMN IF NOT EXISTS targeted_countries TEXT[] DEFAULT '{}';

      CREATE TABLE IF NOT EXISTS video_likes (
        user_id TEXT NOT NULL,
        video_id TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (user_id, video_id)
      );

      CREATE TABLE IF NOT EXISTS video_saves (
        user_id TEXT NOT NULL,
        video_id TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (user_id, video_id)
      );

      CREATE TABLE IF NOT EXISTS video_views (
        user_id TEXT NOT NULL,
        video_id TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (user_id, video_id)
      );

      CREATE TABLE IF NOT EXISTS comments (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
        video_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        parent_id TEXT,
        text TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      ALTER TABLE comments ADD COLUMN IF NOT EXISTS parent_id TEXT;

      CREATE TABLE IF NOT EXISTS comment_likes (
        user_id TEXT NOT NULL,
        comment_id TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (user_id, comment_id)
      );

      CREATE TABLE IF NOT EXISTS follows (
        follower_id TEXT NOT NULL,
        following_id TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (follower_id, following_id)
      );

      CREATE TABLE IF NOT EXISTS user_blocks (
        blocker_id TEXT NOT NULL,
        blocked_id TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (blocker_id, blocked_id)
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
        user_id TEXT NOT NULL,
        from_user_id TEXT,
        type TEXT NOT NULL,
        video_id TEXT,
        comment_id TEXT,
        text TEXT DEFAULT '',
        read BOOLEAN DEFAULT false,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      ALTER TABLE notifications ADD COLUMN IF NOT EXISTS comment_id TEXT;
      ALTER TABLE notifications ADD COLUMN IF NOT EXISTS text TEXT DEFAULT '';

      CREATE TABLE IF NOT EXISTS push_config (
        id TEXT PRIMARY KEY,
        public_key TEXT NOT NULL,
        private_key TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS push_subscriptions (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
        user_id TEXT NOT NULL,
        endpoint TEXT UNIQUE NOT NULL,
        p256dh TEXT NOT NULL,
        auth TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS media_files (
        id TEXT PRIMARY KEY,
        owner_id TEXT DEFAULT '',
        mime_type TEXT NOT NULL,
        size INTEGER NOT NULL,
        chunk_size INTEGER DEFAULT 0,
        chunk_count INTEGER DEFAULT 0,
        data BYTEA,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      ALTER TABLE media_files ADD COLUMN IF NOT EXISTS chunk_size INTEGER DEFAULT 0;
      ALTER TABLE media_files ADD COLUMN IF NOT EXISTS chunk_count INTEGER DEFAULT 0;
      ALTER TABLE media_files ALTER COLUMN data DROP NOT NULL;

      CREATE TABLE IF NOT EXISTS media_chunks (
        media_id TEXT NOT NULL,
        chunk_index INTEGER NOT NULL,
        data BYTEA NOT NULL,
        PRIMARY KEY (media_id, chunk_index)
      );

      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
        sender_id TEXT NOT NULL,
        recipient_id TEXT NOT NULL,
        text TEXT NOT NULL,
        read BOOLEAN DEFAULT false,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_messages_pair ON messages(sender_id, recipient_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_messages_recipient_unread ON messages(recipient_id, read);

      CREATE TABLE IF NOT EXISTS user_algorithm (
        user_id TEXT PRIMARY KEY,
        more_topics TEXT[] DEFAULT '{}',
        less_topics TEXT[] DEFAULT '{}',
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS user_watch_events (
        user_id TEXT NOT NULL,
        video_id TEXT NOT NULL,
        watch_ms INTEGER DEFAULT 0,
        duration_ms INTEGER DEFAULT 0,
        completed BOOLEAN DEFAULT false,
        skipped BOOLEAN DEFAULT false,
        view_sessions INTEGER DEFAULT 1,
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (user_id, video_id)
      );
    `);

    // Remove legacy fake seed videos posted by 'system'
    await queryWithRetry(`
      DELETE FROM video_likes WHERE video_id IN (SELECT id FROM videos WHERE creator_id = 'system');
      DELETE FROM video_saves WHERE video_id IN (SELECT id FROM videos WHERE creator_id = 'system');
      DELETE FROM video_views WHERE video_id IN (SELECT id FROM videos WHERE creator_id = 'system');
      DELETE FROM comments WHERE video_id IN (SELECT id FROM videos WHERE creator_id = 'system');
      DELETE FROM notifications WHERE video_id IN (SELECT id FROM videos WHERE creator_id = 'system') OR user_id = 'system' OR from_user_id = 'system';
      DELETE FROM follows WHERE follower_id = 'system' OR following_id = 'system';
      DELETE FROM videos WHERE creator_id = 'system';
      DELETE FROM users WHERE id = 'system';
    `);
  })().catch((err) => {
    schemaPromise = null;
    throw err;
  });

  return schemaPromise;
}
