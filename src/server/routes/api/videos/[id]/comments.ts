import { defineEventHandler, getHeader, getQuery, getRouterParam, readBody, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../../lib/db";
import { sendPushToUser } from "../../../../../lib/push-server";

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
    const { text, parentId } = ((await readBody(event)) ?? {}) as {
      text?: string;
      parentId?: string | null;
    };
    const cleanText = (text ?? "").trim();
    if (!cleanText) {
      setResponseStatus(event, 400);
      return { error: "Comment cannot be empty" };
    }

    const { rows: vid } = await db.query(
      `SELECT creator_id, allow_comments FROM videos WHERE id=$1`,
      [videoId],
    );
    if (!vid[0]) {
      setResponseStatus(event, 404);
      return { error: "Video not found" };
    }
    if (vid[0].allow_comments === false) {
      setResponseStatus(event, 403);
      return { error: "Comments are disabled for this video" };
    }

    const resolvedParentId = parentId ? String(parentId).trim() : null;
    const { rows } = await db.query(
      `INSERT INTO comments(video_id, user_id, parent_id, text)
       VALUES($1, $2, $3, $4)
       RETURNING *`,
      [videoId, userId, resolvedParentId, cleanText],
    );
    const created = rows[0];

    const { rows: uRows } = await db.query(
      `SELECT name, handle, avatar FROM users WHERE id=$1`,
      [userId],
    );
    const actor = uRows[0] ?? {};
    const actorLabel = actor.handle ? `@${actor.handle}` : actor.name || "Someone";
    const snippet = cleanText.slice(0, 80);

    // If this is a reply to another user's comment, notify & push the parent comment author!
    let notifiedParentOwnerId: string | null = null;
    if (resolvedParentId) {
      const { rows: pRows } = await db.query(
        `SELECT user_id FROM comments WHERE id = $1 LIMIT 1`,
        [resolvedParentId],
      );
      const parentOwnerId = pRows[0]?.user_id as string | undefined;
      if (parentOwnerId && parentOwnerId !== userId) {
        notifiedParentOwnerId = parentOwnerId;
        await db.query(
          `INSERT INTO notifications(user_id, from_user_id, type, video_id, comment_id, text)
           VALUES($1, $2, 'reply', $3, $4, $5)`,
          [parentOwnerId, userId, videoId, created.id, snippet],
        );
        void sendPushToUser(parentOwnerId, {
          title: `${actorLabel} replied to your comment`,
          body: snippet,
          url: `/?v=${encodeURIComponent(videoId)}`,
          tag: `reply_${created.id}`,
        });
      }
    }

    // Also notify the video creator if they aren't the commenter or already notified as parent owner
    const creatorId = vid[0].creator_id as string | undefined;
    if (creatorId && creatorId !== userId && creatorId !== notifiedParentOwnerId) {
      await db.query(
        `INSERT INTO notifications(user_id, from_user_id, type, video_id, comment_id, text)
         VALUES($1, $2, 'comment', $3, $4, $5)`,
        [creatorId, userId, videoId, created.id, snippet],
      );
      void sendPushToUser(creatorId, {
        title: `${actorLabel} commented on your video`,
        body: snippet,
        url: `/?v=${encodeURIComponent(videoId)}`,
        tag: `comment_${created.id}`,
      });
    }

    return {
      ...created,
      user_name: actor.name || "",
      user_handle: actor.handle || "",
      user_avatar: actor.avatar || "",
      like_count: 0,
      liked_by_user: 0,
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
      [commentId, videoId],
    );
    if (!cRows[0]) {
      setResponseStatus(event, 404);
      return { error: "Comment not found" };
    }
    if (cRows[0].user_id !== userId && cRows[0].creator_id !== userId) {
      setResponseStatus(event, 403);
      return { error: "Forbidden" };
    }
    await db.query(`DELETE FROM comment_likes WHERE comment_id IN (SELECT id FROM comments WHERE id=$1 OR parent_id=$1)`, [commentId]);
    await db.query(`DELETE FROM comments WHERE id=$1 OR parent_id=$1`, [commentId]);
    return { ok: true };
  }

  // GET: return comments with like counts & liked_by_user
  const viewerId = getHeader(event, "x-user-id") || "";
  const { rows } = await db.query(
    `SELECT
       c.id, c.video_id, c.user_id, c.parent_id, c.text, c.created_at,
       u.name AS user_name,
       u.handle AS user_handle,
       u.avatar AS user_avatar,
       COUNT(DISTINCT cl.user_id)::int AS like_count,
       MAX(CASE WHEN cl2.user_id = $2 THEN 1 ELSE 0 END)::int AS liked_by_user
     FROM comments c
     LEFT JOIN users u ON c.user_id = u.id
     LEFT JOIN comment_likes cl ON c.id = cl.comment_id
     LEFT JOIN comment_likes cl2 ON c.id = cl2.comment_id AND cl2.user_id = $2
     WHERE c.video_id = $1
     GROUP BY c.id, u.name, u.handle, u.avatar
     ORDER BY c.created_at ASC`,
    [videoId, viewerId || null],
  );
  return rows;
});
