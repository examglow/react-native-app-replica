import { defineEventHandler, getHeader, readBody } from "h3";
import { getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  const userId = getHeader(event, "x-user-id");
  if (!userId) return { error: "Unauthorized" };

  const body = await readBody(event);
  const { title, description, videoUrl, thumbnailUrl, category } = body ?? {};

  if (!title?.trim() || !videoUrl?.trim()) {
    return { error: "Title and video URL are required" };
  }

  const db = getDb();
  const id = `v_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const { rows } = await db.query(
    `INSERT INTO videos(id, title, description, creator_id, video_url, thumbnail_url, category)
     VALUES($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [id, title.trim(), (description ?? "").trim(), userId, videoUrl.trim(), thumbnailUrl ?? "", category ?? ""]
  );

  return rows[0] ?? { error: "Failed to create video" };
});
