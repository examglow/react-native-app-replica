import { defineEventHandler, getHeader, getRouterParam, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const id = getRouterParam(event, "id");
  const userId = getHeader(event, "x-user-id") || "";
  if (!id) {
    setResponseStatus(event, 400);
    return { error: "Missing id" };
  }

  const db = getDb();

  if (event.method === "DELETE") {
    if (!userId) {
      setResponseStatus(event, 401);
      return { error: "Unauthorized" };
    }
    const { rows } = await db.query(`SELECT creator_id, video_url, thumbnail_url FROM videos WHERE id = $1`, [id]);
    const vid = rows[0];
    if (!vid) {
      setResponseStatus(event, 404);
      return { error: "Not found" };
    }
    if (vid.creator_id !== userId) {
      setResponseStatus(event, 403);
      return { error: "Forbidden" };
    }

    await db.query(`DELETE FROM video_likes WHERE video_id = $1`, [id]);
    await db.query(`DELETE FROM video_saves WHERE video_id = $1`, [id]);
    await db.query(`DELETE FROM video_views WHERE video_id = $1`, [id]);
    await db.query(`DELETE FROM comments WHERE video_id = $1`, [id]);
    await db.query(`DELETE FROM notifications WHERE video_id = $1`, [id]);
    await db.query(`DELETE FROM videos WHERE id = $1`, [id]);

    for (const url of [vid.video_url, vid.thumbnail_url]) {
      if (typeof url === "string" && url.startsWith("/api/media/")) {
        const mediaId = url.replace("/api/media/", "").split("?")[0];
        await db.query(`DELETE FROM media_chunks WHERE media_id = $1`, [mediaId]);
        await db.query(`DELETE FROM media_files WHERE id = $1 AND owner_id = $2`, [mediaId, userId]);
      }
    }
    return { ok: true };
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
       MAX(CASE WHEN vl2.user_id = $2 THEN 1 ELSE 0 END)::int AS liked_by_user,
       MAX(CASE WHEN vs2.user_id = $2 THEN 1 ELSE 0 END)::int AS saved_by_user,
       MAX(CASE WHEN f.follower_id = $2 THEN 1 ELSE 0 END)::int AS is_following
     FROM videos v
     LEFT JOIN users       u   ON v.creator_id = u.id
     LEFT JOIN video_likes vl  ON v.id = vl.video_id
     LEFT JOIN video_saves vs  ON v.id = vs.video_id
     LEFT JOIN comments    c   ON v.id = c.video_id
     LEFT JOIN video_likes vl2 ON v.id = vl2.video_id AND vl2.user_id = $2
     LEFT JOIN video_saves vs2 ON v.id = vs2.video_id AND vs2.user_id = $2
     LEFT JOIN follows     f   ON f.following_id = v.creator_id AND f.follower_id = $2
     WHERE v.id = $1
     GROUP BY v.id, u.name, u.handle, u.avatar`,
    [id, userId || null]
  );

  if (!rows[0]) {
    setResponseStatus(event, 404);
    return { error: "Not found" };
  }
  return rows[0];
});
