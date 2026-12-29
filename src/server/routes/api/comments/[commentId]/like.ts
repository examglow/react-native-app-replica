import { defineEventHandler, getHeader, getRouterParam, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../../lib/db";
import { sendPushToUser } from "../../../../../lib/push-server";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const commentId = getRouterParam(event, "commentId");
  const userId = getHeader(event, "x-user-id");
  if (!commentId || !userId) {
    setResponseStatus(event, 400);
    return { error: "Missing params" };
  }

  const db = getDb();
  const { rows: existing } = await db.query(
    `SELECT 1 FROM comment_likes WHERE user_id = $1 AND comment_id = $2`,
    [userId, commentId],
  );

  let liked: boolean;
  if (existing.length > 0) {
    await db.query(`DELETE FROM comment_likes WHERE user_id = $1 AND comment_id = $2`, [
      userId,
      commentId,
    ]);
    await db.query(
      `DELETE FROM notifications WHERE from_user_id = $1 AND comment_id = $2 AND type = 'comment_like'`,
      [userId, commentId],
    );
    liked = false;
  } else {
    await db.query(
      `INSERT INTO comment_likes(user_id, comment_id) VALUES($1, $2) ON CONFLICT DO NOTHING`,
      [userId, commentId],
    );
    liked = true;

    const { rows: cRows } = await db.query(
      `SELECT c.user_id, c.video_id, c.text, u.name AS actor_name, u.handle AS actor_handle
       FROM comments c
       LEFT JOIN users u ON u.id = $2
       WHERE c.id = $1`,
      [commentId, userId],
    );
    const c = cRows[0];
    if (c?.user_id && c.user_id !== userId) {
      await db.query(
        `INSERT INTO notifications(user_id, from_user_id, type, video_id, comment_id, text)
         VALUES($1, $2, 'comment_like', $3, $4, $5)`,
        [c.user_id, userId, c.video_id, commentId, String(c.text ?? "").slice(0, 80)],
      );
      const actor = c.actor_handle ? `@${c.actor_handle}` : c.actor_name || "Someone";
      void sendPushToUser(c.user_id, {
        title: "Tiko",
        body: `${actor} liked your comment: "${String(c.text ?? "").slice(0, 60)}"`,
        url: `/?v=${encodeURIComponent(c.video_id)}`,
        tag: `clike_${commentId}`,
      });
    }
  }

  const { rows: cnt } = await db.query(
    `SELECT COUNT(*)::int AS count FROM comment_likes WHERE comment_id = $1`,
    [commentId],
  );
  return { liked, count: cnt[0]?.count ?? 0 };
});
