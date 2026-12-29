import * as webpush from "web-push";
import { ensureSchema, getDb } from "./db";

let cachedKeys: { publicKey: string; privateKey: string } | null = null;

export async function getVapidKeys(): Promise<{ publicKey: string; privateKey: string }> {
  if (cachedKeys) return cachedKeys;

  const envPub = process.env["VAPID_PUBLIC_KEY"];
  const envPriv = process.env["VAPID_PRIVATE_KEY"];
  if (envPub && envPriv) {
    cachedKeys = { publicKey: envPub, privateKey: envPriv };
    return cachedKeys;
  }

  await ensureSchema();
  const db = getDb();
  const { rows } = await db.query(
    `SELECT public_key, private_key FROM push_config WHERE id = 'default' LIMIT 1`,
  );
  if (rows[0]?.public_key && rows[0]?.private_key) {
    cachedKeys = { publicKey: rows[0].public_key, privateKey: rows[0].private_key };
    return cachedKeys;
  }

  const generated = webpush.generateVAPIDKeys();
  await db.query(
    `INSERT INTO push_config(id, public_key, private_key)
     VALUES('default', $1, $2)
     ON CONFLICT (id) DO NOTHING`,
    [generated.publicKey, generated.privateKey],
  );
  const { rows: reread } = await db.query(
    `SELECT public_key, private_key FROM push_config WHERE id = 'default' LIMIT 1`,
  );
  cachedKeys = {
    publicKey: reread[0]?.public_key ?? generated.publicKey,
    privateKey: reread[0]?.private_key ?? generated.privateKey,
  };
  return cachedKeys;
}

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
};

/** Fire-and-forget real Web Push notification to all registered devices of a user. */
export async function sendPushToUser(userId: string, payload: PushPayload): Promise<void> {
  if (!userId || userId === "system") return;
  try {
    await ensureSchema();
    const keys = await getVapidKeys();
    const contact = process.env["VAPID_SUBJECT"] || "mailto:support@tiko.app";
    webpush.setVapidDetails(contact, keys.publicKey, keys.privateKey);

    const db = getDb();
    const { rows: subs } = await db.query(
      `SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1`,
      [userId],
    );
    if (subs.length === 0) return;

    const json = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url || "/notifications",
      tag: payload.tag || "tiko",
      icon: "/icon-192.png?v=2",
      badge: "/icon-192.png?v=2",
    });

    await Promise.allSettled(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            json,
          );
        } catch (err: unknown) {
          const status = (err as { statusCode?: number })?.statusCode;
          // Clean up expired or revoked subscriptions
          if (status === 404 || status === 410) {
            await db.query(`DELETE FROM push_subscriptions WHERE id = $1`, [sub.id]);
          }
        }
      }),
    );
  } catch (err) {
    console.warn("Push notification error:", err);
  }
}
