import { defineEventHandler, getHeader, readBody, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const userId = getHeader(event, "x-user-id");
  if (!userId) {
    setResponseStatus(event, 401);
    return { error: "Unauthorized" };
  }

  const db = getDb();

  if (event.method === "DELETE") {
    // Permanently delete account and all related data
    await db.query(
      `DELETE FROM media_chunks WHERE media_id IN (SELECT id FROM media_files WHERE owner_id = $1)`,
      [userId],
    );
    await db.query(`DELETE FROM media_files WHERE owner_id = $1`, [userId]);
    await db.query(
      `DELETE FROM video_likes WHERE user_id = $1 OR video_id IN (SELECT id FROM videos WHERE creator_id = $1)`,
      [userId]
    );
    await db.query(
      `DELETE FROM video_saves WHERE user_id = $1 OR video_id IN (SELECT id FROM videos WHERE creator_id = $1)`,
      [userId]
    );
    await db.query(
      `DELETE FROM video_views WHERE user_id = $1 OR video_id IN (SELECT id FROM videos WHERE creator_id = $1)`,
      [userId]
    );
    await db.query(
      `DELETE FROM comments WHERE user_id = $1 OR video_id IN (SELECT id FROM videos WHERE creator_id = $1)`,
      [userId]
    );
    await db.query(
      `DELETE FROM notifications WHERE user_id = $1 OR from_user_id = $1 OR video_id IN (SELECT id FROM videos WHERE creator_id = $1)`,
      [userId]
    );
    await db.query(`DELETE FROM follows WHERE follower_id = $1 OR following_id = $1`, [userId]);
    await db.query(`DELETE FROM user_blocks WHERE blocker_id = $1 OR blocked_id = $1`, [userId]);
    await db.query(`DELETE FROM videos WHERE creator_id = $1`, [userId]);
    await db.query(`DELETE FROM users WHERE id = $1`, [userId]);
    return { ok: true, deleted: true };
  }

  if (event.method === "PUT") {
    const body = (await readBody(event)) ?? {};
    const {
      name,
      handle,
      bio,
      avatar,
      cover,
      preferences,
      onboarded,
      is_private,
      isPrivate,
      settings,
      passkey_id,
    } = body;

    const fields: string[] = [];
    const vals: unknown[] = [];
    let idx = 1;

    if (name !== undefined)        { fields.push(`name=$${idx++}`);        vals.push(name); }
    if (handle !== undefined)      {
      const cleaned = String(handle).toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 24);
      if (cleaned) {
        const { rows: dup } = await db.query(
          `SELECT id FROM users WHERE handle=$1 AND id != $2`,
          [cleaned, userId]
        );
        if (dup.length > 0) {
          setResponseStatus(event, 409);
          return { error: "That username is already taken" };
        }
        fields.push(`handle=$${idx++}`);
        vals.push(cleaned);
      }
    }
    if (bio !== undefined)         { fields.push(`bio=$${idx++}`);         vals.push(bio); }
    if (avatar !== undefined)      { fields.push(`avatar=$${idx++}`);      vals.push(avatar); }
    if (cover !== undefined)       { fields.push(`cover=$${idx++}`);       vals.push(cover); }
    if (preferences !== undefined) { fields.push(`preferences=$${idx++}`); vals.push(preferences); }
    if (onboarded !== undefined)   { fields.push(`onboarded=$${idx++}`);   vals.push(Boolean(onboarded)); }
    if (is_private !== undefined)  { fields.push(`is_private=$${idx++}`);  vals.push(Boolean(is_private)); }
    if (isPrivate !== undefined)   { fields.push(`is_private=$${idx++}`);  vals.push(Boolean(isPrivate)); }
    if (settings !== undefined)    { fields.push(`settings=$${idx++}::jsonb`); vals.push(JSON.stringify(settings)); }
    if (passkey_id !== undefined)  { fields.push(`passkey_id=$${idx++}`);  vals.push(String(passkey_id)); }

    if (fields.length > 0) {
      vals.push(userId);
      await db.query(`UPDATE users SET ${fields.join(",")} WHERE id=$${idx}`, vals);
    }
  }

  const { rows } = await db.query(
    `SELECT u.id, u.name, u.handle, u.email, u.avatar, u.cover, u.bio,
            u.preferences, u.onboarded, u.from_google, u.is_private, u.is_deactivated,
            u.settings, (u.password_hash IS NOT NULL AND u.password_hash != '') AS has_password,
            (u.passkey_id IS NOT NULL AND u.passkey_id != '') AS has_passkey,
            u.created_at,
       (SELECT COUNT(*)::int FROM follows WHERE following_id = u.id) AS followers_count,
       (SELECT COUNT(*)::int FROM follows WHERE follower_id  = u.id) AS following_count,
       (SELECT COUNT(*)::int FROM videos  WHERE creator_id   = u.id) AS videos_count,
       (SELECT COUNT(*)::int FROM video_views vv JOIN videos v ON vv.video_id = v.id WHERE v.creator_id = u.id) AS total_views,
       (SELECT COUNT(*)::int FROM video_likes vl JOIN videos v ON vl.video_id = v.id WHERE v.creator_id = u.id) AS total_likes
     FROM users u WHERE u.id=$1`,
    [userId]
  );
  return rows[0] ?? { error: "Not found" };
});
