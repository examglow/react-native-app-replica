import { defineEventHandler, getRouterParam, getHeader, readBody } from "h3";
import { getDb } from "../../../../../lib/db";

export default defineEventHandler(async (event) => {
  const videoId = getRouterParam(event, "id");
  if (!videoId) return { error: "Missing id" };

  const db = getDb();

  if (event.method === "POST") {
    const userId = getHeader(event, "x-user-id");
    if (!userId) return { error: "Unauthorized" };
    const { text } = await readBody(event) ?? {};
    if (!text?.trim()) return { error: "Empty comment" };

    const { rows } = await db.query(
      `INSERT INTO comments(video_id, user_id, text) VALUES($1,$2,$3) RETURNING *`,
      [videoId, userId, text.trim()]
    );

    // Notify video creator
    const { rows: vid } = await db.query(`SELECT creator_id FROM videos WHERE id=$1`, [videoId]);
    if (vid[0]?.creator_id && vid[0].creator_id !== userId) {
      await db.query(
        `INSERT INTO notifications(user_id, from_user_id, type, video_id) VALUES($1,$2,'comment',$3)`,
        [vid[0].creator_id, userId, videoId]
      );
    }

    return rows[0];
  }

  // GET
  const { rows } = await db.query(
    `SELECT c.*, u.name AS user_name, u.handle AS user_handle, u.avatar AS user_avatar
     FROM comments c
     LEFT JOIN users u ON c.user_id = u.id
     WHERE c.video_id = $1
     ORDER BY c.created_at ASC`,
    [videoId]
  );
  return rows;
});
