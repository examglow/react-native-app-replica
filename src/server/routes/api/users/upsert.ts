import { defineEventHandler, readBody } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

async function findAvailableHandle(db: ReturnType<typeof getDb>, desired: string, userId: string): Promise<string> {
  const clean = (desired || "user").toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 20) || "user";
  let candidate = clean;
  let suffix = 1;
  while (true) {
    const { rows } = await db.query(
      `SELECT id FROM users WHERE handle = $1 AND id != $2 LIMIT 1`,
      [candidate, userId]
    );
    if (rows.length === 0) return candidate;
    candidate = `${clean.slice(0, 16)}_${suffix++}`;
  }
}

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const body = (await readBody(event)) ?? {};
  const { userId, name, handle, email, avatar, cover, bio, preferences, onboarded, fromGoogle } = body;
  if (!userId || !email) return { ok: false, error: "Missing fields" };

  const db = getDb();
  const cleanEmail = String(email).trim().toLowerCase();

  // Check if an account with this email already exists under another id
  const { rows: byEmail } = await db.query(
    `SELECT id, name, handle, email, avatar, cover, bio, preferences, onboarded, from_google, is_private, is_deactivated, settings
     FROM users WHERE LOWER(email) = $1 LIMIT 1`,
    [cleanEmail]
  );

  if (byEmail[0]) {
    const existing = byEmail[0];
    // Reactivate if user signs back in
    await db.query(
      `UPDATE users SET
         is_deactivated = false,
         name = CASE WHEN $2 != '' AND users.name = '' THEN $2 ELSE users.name END,
         avatar = CASE WHEN $3 != '' AND users.avatar = '' THEN $3 ELSE users.avatar END
       WHERE id = $1`,
      [existing.id, name || "", avatar || ""]
    );
    const { rows } = await db.query(
      `SELECT id, name, handle, email, avatar, cover, bio, preferences, onboarded, from_google, is_private, is_deactivated, settings,
              (password_hash IS NOT NULL AND password_hash != '') AS has_password,
              (passkey_id IS NOT NULL AND passkey_id != '') AS has_passkey
       FROM users WHERE id = $1`,
      [existing.id]
    );
    return rows[0] ?? existing;
  }

  const uniqueHandle = await findAvailableHandle(db, handle || cleanEmail.split("@")[0], userId);

  await db.query(
    `INSERT INTO users(id, name, handle, email, avatar, cover, bio, preferences, onboarded, from_google, is_deactivated)
     VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false)
     ON CONFLICT (id) DO UPDATE SET
       is_deactivated = false,
       name = CASE WHEN EXCLUDED.from_google AND users.name = '' THEN EXCLUDED.name ELSE users.name END,
       avatar = CASE WHEN EXCLUDED.from_google AND users.avatar = '' THEN EXCLUDED.avatar ELSE users.avatar END,
       email = EXCLUDED.email`,
    [
      userId,
      name || "",
      uniqueHandle,
      cleanEmail,
      avatar || "",
      cover || "",
      bio || "",
      Array.isArray(preferences) ? preferences : [],
      Boolean(onboarded),
      Boolean(fromGoogle),
    ]
  );

  const { rows } = await db.query(
    `SELECT id, name, handle, email, avatar, cover, bio, preferences, onboarded, from_google, is_private, is_deactivated, settings,
            (password_hash IS NOT NULL AND password_hash != '') AS has_password,
            (passkey_id IS NOT NULL AND passkey_id != '') AS has_passkey
     FROM users WHERE id = $1`,
    [userId]
  );
  return rows[0] ?? { ok: false };
});
