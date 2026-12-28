import { defineEventHandler, getHeader } from "h3";
import { getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  const userId = getHeader(event, "x-user-id");
  if (!userId) return [];

  const db = getDb();
  const { rows } = await db.query(
    `SELECT n.*, u.name AS from_name, u.handle AS from_handle, u.avatar AS from_avatar
     FROM notifications n
     LEFT JOIN users u ON n.from_user_id = u.id
     WHERE n.user_id = $1
     ORDER BY n.created_at DESC
     LIMIT 50`,
    [userId]
  );

  // Mark all as read
  await db.query(`UPDATE notifications SET read=true WHERE user_id=$1`, [userId]);

  return rows;
});
