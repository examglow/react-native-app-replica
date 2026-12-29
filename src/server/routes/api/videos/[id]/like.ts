import { defineEventHandler, getHeader, getRouterParam } from "h3";
import { ensureSchema, getDb } from "../../../../../lib/db";
import { sendPushToUser } from "../../../../../lib/push-server";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const videoId = getRouterParam(event, "id");
  const userId = getHeader(event, "x-user-id");
  if (!videoId || !userId) return { error: "Missing params" };

  const db = getDb();
  const { rows } = await db.query(
    `SELECT 1 FROM video_likes WHERE user_id=$1 AND video_id=$2`,
    [userId, videoId],
  );

  let liked: boolean;
  if (rows.length > 0) {
    await db.query(`DELETE FROM video_likes WHERE user_id=$1 AND video_id=$2`, [userId, videoId]);
    await db.query(
      `DELETE FROM notifications WHERE from_user_id=$1 AND video_id=$2 AND type='like'`,
      [userId, videoId],
    );
    liked = false;
  } else {
    await db.query(`INSERT INTO video_likes(user_id, video_id) VALUES($1,$2) ON CONFLICT DO NOTHING`, [userId, videoId]);
    liked = true;
    const { rows: vid } = await db.query(
      `SELECT v.creator_id, u.handle AS actor_handle, u.name AS actor_name
       FROM videos v
       LEFT JOIN users u ON u.id = $2
       WHERE v.id=$1`,
      [videoId, userId],
    );
    const creatorId = vid[0]?.creator_id;
    if (creatorId && creatorId !== userId && creatorId !== "system") {
      const { rows: existing } = await db.query(
        `SELECT 1 FROM notifications WHERE user_id=$1 AND from_user_id=$2 AND video_id=$3 AND type='like'`,
        [creatorId, userId, videoId],
      );
      if (existing.length === 0) {
        await db.query(
          `INSERT INTO notifications(user_id, from_user_id, type, video_id) VALUES($1,$2,'like',$3)`,
          [creatorId, userId, videoId],
        );
        const actor = vid[0]?.actor_handle ? `@${vid[0].actor_handle}` : vid[0]?.actor_name || "Someone";
        void sendPushToUser(creatorId, {
          title: "Tiko",
          body: `${actor} liked your video`,
          url: `/?v=${encodeURIComponent(videoId)}`,
          tag: `like_${videoId}_${userId}`,
        });
      }
    }
  }

  const { rows: cnt } = await db.query(
    `SELECT COUNT(*)::int AS count FROM video_likes WHERE video_id=$1`,
    [videoId],
  );
  return { liked, count: cnt[0]?.count ?? 0 };
});
