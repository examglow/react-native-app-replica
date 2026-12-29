import { defineEventHandler, getHeader, readBody, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const userId = getHeader(event, "x-user-id");
  if (!userId) {
    setResponseStatus(event, 401);
    return { error: "Unauthorized" };
  }

  const db = getDb();
  const body = (await readBody(event)) as {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
  } | null;

  if (event.method === "DELETE") {
    if (body?.endpoint) {
      await db.query(
        `DELETE FROM push_subscriptions WHERE user_id = $1 AND endpoint = $2`,
        [userId, body.endpoint],
      );
    } else {
      await db.query(`DELETE FROM push_subscriptions WHERE user_id = $1`, [userId]);
    }
    return { ok: true };
  }

  const endpoint = body?.endpoint;
  const p256dh = body?.keys?.p256dh;
  const auth = body?.keys?.auth;
  if (!endpoint || !p256dh || !auth) {
    setResponseStatus(event, 400);
    return { error: "Invalid subscription" };
  }

  await db.query(
    `INSERT INTO push_subscriptions(user_id, endpoint, p256dh, auth)
     VALUES($1, $2, $3, $4)
     ON CONFLICT (endpoint) DO UPDATE SET
       user_id = EXCLUDED.user_id,
       p256dh = EXCLUDED.p256dh,
       auth = EXCLUDED.auth`,
    [userId, endpoint, p256dh, auth],
  );

  return { ok: true };
});
