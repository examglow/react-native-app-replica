import { defineEventHandler, getHeader, readBody, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";
import { hashPassword, verifyPassword } from "../../../../lib/password";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const userId = getHeader(event, "x-user-id");
  if (!userId) {
    setResponseStatus(event, 401);
    return { error: "Unauthorized" };
  }

  const { currentPassword, newPassword } = (await readBody(event)) ?? {};
  if (!newPassword || String(newPassword).length < 6) {
    setResponseStatus(event, 400);
    return { error: "New password must be at least 6 characters." };
  }

  const db = getDb();
  const { rows } = await db.query(`SELECT password_hash FROM users WHERE id = $1`, [userId]);
  if (!rows[0]) {
    setResponseStatus(event, 404);
    return { error: "Account not found" };
  }

  const existing = rows[0].password_hash as string;
  if (existing && !verifyPassword(String(currentPassword ?? ""), existing)) {
    setResponseStatus(event, 401);
    return { error: "Current password is incorrect." };
  }

  const hash = hashPassword(String(newPassword));
  await db.query(`UPDATE users SET password_hash = $1 WHERE id = $2`, [hash, userId]);
  return { ok: true, hasPassword: true };
});
