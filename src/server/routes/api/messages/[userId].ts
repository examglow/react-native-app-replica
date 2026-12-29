import { defineEventHandler, getHeader, getRouterParam, readBody, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";
import { sendPushToUser } from "../../../../lib/push-server";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const userId = getHeader(event, "x-user-id");
  const peerId = getRouterParam(event, "userId");
  if (!userId) {
    setResponseStatus(event, 401);
    return { error: "Unauthorized" };
  }
  if (!peerId) {
    setResponseStatus(event, 400);
    return { error: "Missing peer userId" };
  }

  const db = getDb();

  if (event.method === "POST") {
    const body = (await readBody(event)) as { text?: string } | null;
    const text = (body?.text ?? "").trim();
    if (!text) {
      setResponseStatus(event, 400);
      return { error: "Message cannot be empty" };
    }
    if (peerId === userId) {
      setResponseStatus(event, 400);
      return { error: "Cannot message yourself" };
    }

    // Check blocks
    const { rows: blocked } = await db.query(
      `SELECT 1 FROM user_blocks
       WHERE (blocker_id = $1 AND blocked_id = $2)
          OR (blocker_id = $2 AND blocked_id = $1)
       LIMIT 1`,
      [userId, peerId]
    );
    if (blocked.length > 0) {
      setResponseStatus(event, 403);
      return { error: "Messaging is unavailable for this account" };
    }

    const { rows } = await db.query(
      `INSERT INTO messages(sender_id, recipient_id, text)
       VALUES($1, $2, $3)
       RETURNING id, sender_id, recipient_id, text, read, created_at`,
      [userId, peerId, text]
    );
    const { rows: sRows } = await db.query(`SELECT name, handle FROM users WHERE id = $1`, [userId]);
    const sender = sRows[0]?.name || (sRows[0]?.handle ? `@${sRows[0].handle}` : "New message");
    void sendPushToUser(peerId, {
      title: sender,
      body: text.slice(0, 100),
      url: `/messages/${encodeURIComponent(userId)}`,
      tag: `dm_${userId}`,
    });
    return rows[0];
  }

  // GET: fetch peer info + full chat history + mark incoming messages as read
  const { rows: peerRows } = await db.query(
    `SELECT id, name, handle, avatar, bio FROM users WHERE id = $1 OR LOWER(handle) = LOWER($1) LIMIT 1`,
    [peerId]
  );
  const peer = peerRows[0];
  const resolvedPeerId = peer?.id ?? peerId;

  await db.query(
    `UPDATE messages SET read = true WHERE sender_id = $1 AND recipient_id = $2 AND read = false`,
    [resolvedPeerId, userId]
  );

  const { rows: messages } = await db.query(
    `SELECT id, sender_id, recipient_id, text, read, created_at
     FROM messages
     WHERE (sender_id = $1 AND recipient_id = $2)
        OR (sender_id = $2 AND recipient_id = $1)
     ORDER BY created_at ASC
     LIMIT 200`,
    [userId, resolvedPeerId]
  );

  return { peer: peer ?? null, messages };
});
