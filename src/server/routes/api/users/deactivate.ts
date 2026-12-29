import { defineEventHandler, getHeader, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const userId = getHeader(event, "x-user-id");
  if (!userId) {
    setResponseStatus(event, 401);
    return { error: "Unauthorized" };
  }

  const db = getDb();
  await db.query(`UPDATE users SET is_deactivated = true WHERE id = $1`, [userId]);
  return { ok: true, deactivated: true };
});
