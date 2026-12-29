import { defineEventHandler, readBody, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";
import { verifyPassword } from "../../../../lib/password";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const { email, password } = (await readBody(event)) ?? {};
  const cleanEmail = String(email ?? "").trim().toLowerCase();
  if (!cleanEmail) {
    setResponseStatus(event, 400);
    return { ok: false, error: "Please enter your email address." };
  }

  const db = getDb();
  const { rows } = await db.query(
    `SELECT id, name, handle, email, avatar, cover, bio, preferences, onboarded, from_google,
            is_private, is_deactivated, settings, password_hash, passkey_id
     FROM users WHERE LOWER(email) = $1 LIMIT 1`,
    [cleanEmail]
  );

  const user = rows[0];
  if (!user) {
    setResponseStatus(event, 404);
    return { ok: false, error: "No account found with that email." };
  }

  // If the account has a password set, require it
  if (user.password_hash) {
    if (!password) {
      return { ok: false, needsPassword: true, error: "Please enter your password." };
    }
    if (!verifyPassword(String(password), user.password_hash)) {
      setResponseStatus(event, 401);
      return { ok: false, needsPassword: true, error: "Incorrect password." };
    }
  }

  // Automatically reactivate if deactivated
  if (user.is_deactivated) {
    await db.query(`UPDATE users SET is_deactivated = false WHERE id = $1`, [user.id]);
  }

  return {
    ok: true,
    user: {
      userId: user.id,
      name: user.name || "",
      handle: user.handle || "",
      email: user.email,
      avatar: user.avatar || "",
      cover: user.cover || "",
      bio: user.bio || "",
      preferences: user.preferences || [],
      onboarded: Boolean(user.onboarded),
      fromGoogle: Boolean(user.from_google),
      isPrivate: Boolean(user.is_private),
      hasPassword: Boolean(user.password_hash),
      hasPasskey: Boolean(user.passkey_id),
      settings: user.settings || {},
    },
  };
});
