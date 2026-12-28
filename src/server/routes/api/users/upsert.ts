import { defineEventHandler, readBody } from "h3";
import { getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { userId, name, handle, email, avatar, fromGoogle } = body ?? {};
  if (!userId || !email) return { ok: false, error: "Missing fields" };

  const db = getDb();

  // Generate unique handle if needed
  const baseHandle = (handle || email.split("@")[0]).toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 20);

  await db.query(
    `INSERT INTO users(id, name, handle, email, avatar, from_google, onboarded)
     VALUES($1, $2, $3, $4, $5, $6, false)
     ON CONFLICT (id) DO UPDATE SET
       name = CASE WHEN EXCLUDED.from_google AND users.name = '' THEN EXCLUDED.name ELSE users.name END,
       avatar = CASE WHEN EXCLUDED.from_google AND users.avatar = '' THEN EXCLUDED.avatar ELSE users.avatar END,
       email = EXCLUDED.email`,
    [userId, name || "", baseHandle, email, avatar || "", !!fromGoogle]
  );

  const { rows } = await db.query(`SELECT * FROM users WHERE id = $1`, [userId]);
  return rows[0] ?? { ok: false };
});
