import { defineEventHandler, getRouterParam, getHeader } from "h3";
import { getDb } from "../../../../../lib/db";

export default defineEventHandler(async (event) => {
  const videoId = getRouterParam(event, "id");
  const userId = getHeader(event, "x-user-id");
  if (!videoId || !userId) return { error: "Missing params" };

  const db = getDb();
  const { rows } = await db.query(
    `SELECT 1 FROM video_likes WHERE user_id=$1 AND video_id=$2`, [userId, videoId]
  );

  let liked: boolean;
  if (rows.length > 0) {
    await db.query(`DELETE FROM video_likes WHERE user_id=$1 AND video_id=$2`, [userId, videoId]);
    liked = false;
  } else {
    await db.query(`INSERT INTO video_likes(user_id, video_id) VALUES($1,$2)`, [userId, videoId]);
    liked = true;
  }

  const { rows: cnt } = await db.query(
    `SELECT COUNT(*)::int AS count FROM video_likes WHERE video_id=$1`, [videoId]
  );
  return { liked, count: cnt[0]?.count ?? 0 };
});
