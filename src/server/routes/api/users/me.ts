import { defineEventHandler, getHeader, readBody } from "h3";
import { getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  const userId = getHeader(event, "x-user-id");
  if (!userId) return { error: "Unauthorized" };

  const db = getDb();

  if (event.method === "PUT") {
    const body = await readBody(event);
    const { name, handle, bio, avatar, cover, preferences, onboarded } = body ?? {};

    const fields: string[] = [];
    const vals: unknown[] = [];
    let idx = 1;

    if (name !== undefined)       { fields.push(`name=$${idx++}`);        vals.push(name); }
    if (handle !== undefined)     { fields.push(`handle=$${idx++}`);      vals.push(handle); }
    if (bio !== undefined)        { fields.push(`bio=$${idx++}`);         vals.push(bio); }
    if (avatar !== undefined)     { fields.push(`avatar=$${idx++}`);      vals.push(avatar); }
    if (cover !== undefined)      { fields.push(`cover=$${idx++}`);       vals.push(cover); }
    if (preferences !== undefined){ fields.push(`preferences=$${idx++}`); vals.push(preferences); }
    if (onboarded !== undefined)  { fields.push(`onboarded=$${idx++}`);   vals.push(onboarded); }

    if (fields.length === 0) return { error: "Nothing to update" };

    vals.push(userId);
    await db.query(`UPDATE users SET ${fields.join(",")} WHERE id=$${idx}`, vals);
  }

  const { rows } = await db.query(
    `SELECT id, name, handle, email, avatar, cover, bio, preferences, onboarded, from_google, created_at FROM users WHERE id=$1`,
    [userId]
  );
  return rows[0] ?? { error: "Not found" };
});
