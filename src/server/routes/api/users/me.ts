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
    `SELECT u.id, u.name, u.handle, u.email, u.avatar, u.cover, u.bio, u.preferences, u.onboarded, u.from_google, u.created_at,
       (SELECT COUNT(*) FROM follows WHERE following_id = u.id)::int AS followers_count,
       (SELECT COUNT(*) FROM follows WHERE follower_id  = u.id)::int AS following_count,
       (SELECT COUNT(*) FROM videos   WHERE creator_id  = u.id)::int AS videos_count,
       (SELECT COALESCE(SUM(v.view_count),0) FROM videos v WHERE v.creator_id = u.id)::int AS total_views
     FROM users u WHERE u.id=$1`,
    [userId]
  );
  return rows[0] ?? { error: "Not found" };
});
