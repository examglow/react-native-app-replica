import { defineEventHandler, getHeader, readBody } from "h3";
import { getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  const followerId = getHeader(event, "x-user-id");
  const { targetId } = (await readBody(event)) ?? {};
  if (!followerId || !targetId) return { error: "Missing params" };

  const db = getDb();
  const { rows } = await db.query(
    `SELECT 1 FROM follows WHERE follower_id=$1 AND following_id=$2`, [followerId, targetId]
  );

  let following: boolean;
  if (rows.length > 0) {
    await db.query(`DELETE FROM follows WHERE follower_id=$1 AND following_id=$2`, [followerId, targetId]);
    following = false;
  } else {
    await db.query(`INSERT INTO follows(follower_id, following_id) VALUES($1,$2)`, [followerId, targetId]);
    following = true;
    await db.query(
      `INSERT INTO notifications(user_id, from_user_id, type) VALUES($1,$2,'follow')`,
      [targetId, followerId]
    );
  }
  return { following };
});
