import { defineEventHandler, getHeader, getQuery } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const qObj = getQuery(event) as Record<string, string>;
  const userId = qObj.userId || getHeader(event, "x-user-id") || "";
  const category = qObj.category || "";
  const creatorId = qObj.creatorId || "";
  const search = (qObj.q || "").trim();
  const db = getDb();

  // Only show real users' non-deactivated posts (never fake 'system' seed posts)
  let where = `
    WHERE v.creator_id != 'system'
      AND v.video_url NOT LIKE 'blob:%'
      AND COALESCE(u.is_deactivated, false) = false
  `;
  const params: unknown[] = [userId || null];

  if (userId) {
    where += `
      AND NOT EXISTS (
        SELECT 1 FROM user_blocks ub
        WHERE (ub.blocker_id = $1 AND ub.blocked_id = v.creator_id)
           OR (ub.blocker_id = v.creator_id AND ub.blocked_id = $1)
      )
    `;
  }

  // Respect private accounts and friends-only posts
  if (!creatorId || creatorId !== userId) {
    where += `
      AND (
        v.creator_id = $1
        OR (
          COALESCE(u.is_private, false) = false
          AND LOWER(COALESCE(v.visibility, 'everyone')) = 'everyone'
        )
        OR (
          $1 IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM follows f2
            WHERE f2.follower_id = $1 AND f2.following_id = v.creator_id
          )
        )
      )
    `;
  }

  if (category) {
    params.push(category);
    where += ` AND LOWER(v.category) = LOWER($${params.length})`;
  }
  if (creatorId) {
    params.push(creatorId);
    where += ` AND v.creator_id = $${params.length}`;
  }
  if (search) {
    params.push(`%${search}%`);
    const p = `$${params.length}`;
    where += ` AND (v.title ILIKE ${p} OR v.description ILIKE ${p} OR v.category ILIKE ${p} OR u.name ILIKE ${p} OR u.handle ILIKE ${p})`;
  }

  const { rows } = await db.query(
    `SELECT
       v.id, v.title, v.description, v.creator_id, v.video_url, v.thumbnail_url,
       v.category, v.media_type, v.visibility, v.allow_comments, v.allow_reuse,
       v.allow_visual_search, v.high_quality, v.audience_control, v.created_at,
       (SELECT COUNT(*)::int FROM video_views vv WHERE vv.video_id = v.id) AS view_count,
       u.name  AS creator_name,
       u.handle AS creator_handle,
       u.avatar AS creator_avatar,
       COUNT(DISTINCT vl.user_id)::int  AS like_count,
       COUNT(DISTINCT vs.user_id)::int  AS save_count,
       COUNT(DISTINCT c.id)::int        AS comment_count,
       MAX(CASE WHEN vl2.user_id = $1 THEN 1 ELSE 0 END)::int AS liked_by_user,
       MAX(CASE WHEN vs2.user_id = $1 THEN 1 ELSE 0 END)::int AS saved_by_user,
       MAX(CASE WHEN f.follower_id = $1 THEN 1 ELSE 0 END)::int AS is_following
     FROM videos v
     LEFT JOIN users       u   ON v.creator_id = u.id
     LEFT JOIN video_likes vl  ON v.id = vl.video_id
     LEFT JOIN video_saves vs  ON v.id = vs.video_id
     LEFT JOIN comments    c   ON v.id = c.video_id
     LEFT JOIN video_likes vl2 ON v.id = vl2.video_id AND vl2.user_id = $1
     LEFT JOIN video_saves vs2 ON v.id = vs2.video_id AND vs2.user_id = $1
     LEFT JOIN follows     f   ON f.following_id = v.creator_id AND f.follower_id = $1
     ${where}
     GROUP BY v.id, u.name, u.handle, u.avatar, u.is_private, u.is_deactivated
     ORDER BY v.created_at DESC`,
    params
  );

  return rows;
});
