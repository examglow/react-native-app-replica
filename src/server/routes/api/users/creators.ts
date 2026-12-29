import { defineEventHandler, getHeader, getQuery } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const viewerId = getHeader(event, "x-user-id") || "";
  const { q = "" } = getQuery(event) as { q?: string };
  const search = q.trim();
  const db = getDb();

  const params: unknown[] = [viewerId || null];
  let where = `WHERE u.id != 'system' AND COALESCE(u.is_deactivated, false) = false`;
  if (viewerId) {
    where += `
      AND NOT EXISTS (
        SELECT 1 FROM user_blocks ub
        WHERE (ub.blocker_id = $1 AND ub.blocked_id = u.id)
           OR (ub.blocker_id = u.id AND ub.blocked_id = $1)
      )
    `;
  }
  if (search) {
    params.push(`%${search}%`);
    where += ` AND (u.name ILIKE $${params.length} OR u.handle ILIKE $${params.length})`;
  }

  const { rows } = await db.query(
    `SELECT u.id, u.name, u.handle, u.avatar, u.bio,
       (SELECT COUNT(*)::int FROM videos v WHERE v.creator_id = u.id AND v.video_url NOT LIKE 'blob:%') AS videos_count,
       (SELECT COUNT(*)::int FROM follows f WHERE f.following_id = u.id) AS followers_count
     FROM users u
     ${where}
     ORDER BY videos_count DESC, followers_count DESC, u.created_at DESC
     LIMIT 30`,
    params
  );

  return rows;
});
