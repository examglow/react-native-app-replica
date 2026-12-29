import { defineEventHandler, getHeader, getQuery, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const { handle = "" } = getQuery(event) as { handle?: string };
  const viewerId = getHeader(event, "x-user-id") || "";
  const clean = handle.trim().toLowerCase();
  if (!clean) {
    setResponseStatus(event, 400);
    return { error: "Missing handle" };
  }

  const db = getDb();
  const { rows } = await db.query(
    `SELECT u.id, u.name, u.handle, u.avatar, u.cover, u.bio, u.is_private, u.is_deactivated, u.created_at,
       (SELECT COUNT(*)::int FROM follows WHERE following_id = u.id) AS followers_count,
       (SELECT COUNT(*)::int FROM follows WHERE follower_id  = u.id) AS following_count,
       (SELECT COUNT(*)::int FROM videos  WHERE creator_id   = u.id AND creator_id != 'system' AND video_url NOT LIKE 'blob:%') AS videos_count,
       (SELECT COUNT(*)::int FROM video_views vv JOIN videos v ON vv.video_id = v.id WHERE v.creator_id = u.id) AS total_views,
       (SELECT COUNT(*)::int FROM video_likes vl JOIN videos v ON vl.video_id = v.id WHERE v.creator_id = u.id) AS total_likes,
       EXISTS(SELECT 1 FROM follows WHERE follower_id = $2 AND following_id = u.id) AS is_following,
       EXISTS(SELECT 1 FROM user_blocks WHERE blocker_id = $2 AND blocked_id = u.id) AS is_blocked
     FROM users u
     WHERE (LOWER(u.handle) = $1 OR u.id = $3)
       AND u.id != 'system'
       AND COALESCE(u.is_deactivated, false) = false
     LIMIT 1`,
    [clean, viewerId || null, handle.trim()]
  );

  if (!rows[0]) {
    setResponseStatus(event, 404);
    return { error: "Profile not found" };
  }
  return rows[0];
});
