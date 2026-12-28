import { defineEventHandler, getQuery } from "h3";
import { getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  const { userId = "", category = "", creatorId = "" } = getQuery(event) as Record<string, string>;
  const db = getDb();

  let where = "WHERE 1=1";
  const params: unknown[] = [userId || null];

  if (category) {
    where += ` AND v.category = $${params.length + 1}`;
    params.push(category);
  }
  if (creatorId) {
    where += ` AND v.creator_id = $${params.length + 1}`;
    params.push(creatorId);
  }

  const { rows } = await db.query(
    `SELECT
       v.id, v.title, v.description, v.creator_id, v.video_url, v.thumbnail_url,
       v.category, v.view_count, v.created_at,
       u.name  AS creator_name,
       u.handle AS creator_handle,
       u.avatar AS creator_avatar,
       COUNT(DISTINCT vl.user_id)::int  AS like_count,
       COUNT(DISTINCT vs.user_id)::int  AS save_count,
       COUNT(DISTINCT c.id)::int        AS comment_count,
       MAX(CASE WHEN vl2.user_id = $1 THEN 1 ELSE 0 END)::int AS liked_by_user,
       MAX(CASE WHEN vs2.user_id = $1 THEN 1 ELSE 0 END)::int AS saved_by_user
     FROM videos v
     LEFT JOIN users  u   ON v.creator_id = u.id
     LEFT JOIN video_likes vl  ON v.id = vl.video_id
     LEFT JOIN video_saves vs  ON v.id = vs.video_id
     LEFT JOIN comments    c   ON v.id = c.video_id
     LEFT JOIN video_likes vl2 ON v.id = vl2.video_id AND vl2.user_id = $1
     LEFT JOIN video_saves vs2 ON v.id = vs2.video_id AND vs2.user_id = $1
     ${where}
     GROUP BY v.id, u.name, u.handle, u.avatar
     ORDER BY v.created_at DESC`,
    params
  );

  return rows;
});
