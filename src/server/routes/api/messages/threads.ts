import { defineEventHandler, getHeader } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const userId = getHeader(event, "x-user-id");
  if (!userId) return [];

  const db = getDb();
  const { rows } = await db.query(
    `WITH ranked AS (
       SELECT
         CASE WHEN m.sender_id = $1 THEN m.recipient_id ELSE m.sender_id END AS peer_id,
         m.text AS last_text,
         m.sender_id AS last_sender_id,
         m.created_at AS last_at,
         ROW_NUMBER() OVER (
           PARTITION BY CASE WHEN m.sender_id = $1 THEN m.recipient_id ELSE m.sender_id END
           ORDER BY m.created_at DESC
         ) AS rn
       FROM messages m
       WHERE m.sender_id = $1 OR m.recipient_id = $1
     )
     SELECT
       r.peer_id,
       r.last_text,
       r.last_sender_id,
       r.last_at,
       u.name AS peer_name,
       u.handle AS peer_handle,
       u.avatar AS peer_avatar,
       (SELECT COUNT(*)::int FROM messages m2
        WHERE m2.sender_id = r.peer_id AND m2.recipient_id = $1 AND m2.read = false) AS unread_count
     FROM ranked r
     LEFT JOIN users u ON u.id = r.peer_id
     WHERE r.rn = 1 AND COALESCE(u.is_deactivated, false) = false
     ORDER BY r.last_at DESC`,
    [userId]
  );

  return rows;
});
