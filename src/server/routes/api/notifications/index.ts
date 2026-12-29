import { defineEventHandler, getHeader, getQuery } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const userId = getHeader(event, "x-user-id");
  if (!userId) return [];

  const db = getDb();

  if (event.method === "DELETE") {
    await db.query(`DELETE FROM notifications WHERE user_id = $1`, [userId]);
    return { ok: true };
  }

  const { countOnly } = getQuery(event) as { countOnly?: string };
  if (countOnly === "1") {
    const { rows } = await db.query(
      `SELECT
         (SELECT COUNT(*)::int FROM notifications WHERE user_id = $1 AND read = false) AS unread_notifs,
         (SELECT COUNT(*)::int FROM messages WHERE recipient_id = $1 AND read = false) AS unread_messages`,
      [userId]
    );
    const notifs = rows[0]?.unread_notifs ?? 0;
    const msgs = rows[0]?.unread_messages ?? 0;
    return { unread: notifs + msgs, unreadNotifs: notifs, unreadMessages: msgs };
  }

  const { rows } = await db.query(
    `SELECT n.*, u.name AS from_name, u.handle AS from_handle, u.avatar AS from_avatar
     FROM notifications n
     LEFT JOIN users u ON n.from_user_id = u.id
     WHERE n.user_id = $1
     ORDER BY n.created_at DESC
     LIMIT 50`,
    [userId]
  );

  // Mark all as read once viewed
  await db.query(`UPDATE notifications SET read=true WHERE user_id=$1`, [userId]);

  return rows;
});
