import { defineEventHandler, getHeader, readBody, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const userId = getHeader(event, "x-user-id");
  if (!userId) {
    setResponseStatus(event, 401);
    return event.method === "GET" ? [] : { error: "Unauthorized" };
  }

  const db = getDb();

  if (event.method === "POST") {
    const { targetId, action } = (await readBody(event)) ?? {};
    if (!targetId || targetId === userId) {
      setResponseStatus(event, 400);
      return { error: "Invalid user" };
    }

    const { rows } = await db.query(
      `SELECT 1 FROM user_blocks WHERE blocker_id = $1 AND blocked_id = $2`,
      [userId, targetId]
    );
    const already = rows.length > 0;

    if (action === "unblock" || (already && action !== "block")) {
      await db.query(`DELETE FROM user_blocks WHERE blocker_id = $1 AND blocked_id = $2`, [userId, targetId]);
      return { blocked: false };
    } else {
      await db.query(
        `INSERT INTO user_blocks(blocker_id, blocked_id) VALUES($1, $2) ON CONFLICT DO NOTHING`,
        [userId, targetId]
      );
      await db.query(
        `DELETE FROM follows WHERE (follower_id = $1 AND following_id = $2) OR (follower_id = $2 AND following_id = $1)`,
        [userId, targetId]
      );
      return { blocked: true };
    }
  }

  const { rows } = await db.query(
    `SELECT u.id, u.name, u.handle, u.avatar, ub.created_at AS blocked_at
     FROM user_blocks ub
     JOIN users u ON ub.blocked_id = u.id
     WHERE ub.blocker_id = $1
     ORDER BY ub.created_at DESC`,
    [userId]
  );
  return rows;
});
