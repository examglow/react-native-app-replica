import { defineEventHandler, getHeader, getQuery, getRouterParam, readBody, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../../lib/db";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const videoId = getRouterParam(event, "id");
  if (!videoId) return { error: "Missing id" };

  const db = getDb();

  if (event.method === "POST") {
    const userId = getHeader(event, "x-user-id");
    if (!userId) {
      setResponseStatus(event, 401);
      return { error: "Please sign in to comment" };
    }
    const { text } = (await readBody(event)) ?? {};
    if (!text?.trim()) {
      setResponseStatus(event, 400);
      return { error: "Comment cannot be empty" };
    }

    const { rows: vid } = await db.query(
      `SELECT creator_id, allow_comments FROM videos WHERE id=$1`,
      [videoId]
    );
    if (!vid[0]) {
      setResponseStatus(event, 404);
      return { error: "Video not found" };
    }
    if (vid[0].allow_comments === false) {
      setResponseStatus(event, 403);
      return { error: "Comments are disabled for this video" };
    }

    const { rows } = await db.query(
      `INSERT INTO comments(video_id, user_id, text) VALUES($1,$2,$3) RETURNING *`,
      [videoId, userId, text.trim()]
    );

    if (vid[0].creator_id && vid[0].creator_id !== userId) {
      await db.query(
        `INSERT INTO notifications(user_id, from_user_id, type, video_id) VALUES($1,$2,'comment',$3)`,
        [vid[0].creator_id, userId, videoId]
      );
    }

    const { rows: uRows } = await db.query(
      `SELECT name, handle, avatar FROM users WHERE id=$1`,
      [userId]
    );
    const u = uRows[0] ?? {};
    return {
      ...rows[0],
      user_name: u.name || "",
      user_handle: u.handle || "",
      user_avatar: u.avatar || "",
    };
  }

  if (event.method === "DELETE") {
    const userId = getHeader(event, "x-user-id");
    const { commentId } = getQuery(event) as { commentId?: string };
    if (!userId || !commentId) {
      setResponseStatus(event, 400);
      return { error: "Missing params" };
    }
    const { rows: cRows } = await db.query(
      `SELECT c.user_id, v.creator_id FROM comments c LEFT JOIN videos v ON c.video_id = v.id WHERE c.id=$1 AND c.video_id=$2`,
      [commentId, videoId]
    );
    if (!cRows[0]) {
      setResponseStatus(event, 404);
      return { error: "Comment not found" };
    }
    if (cRows[0].user_id !== userId && cRows[0].creator_id !== userId) {
      setResponseStatus(event, 403);
      return { error: "Forbidden" };
    }
    await db.query(`DELETE FROM comments WHERE id=$1`, [commentId]);
    return { ok: true };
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
