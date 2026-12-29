import { defineEventHandler, getHeader, readBody, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const userId = getHeader(event, "x-user-id");
  if (!userId) {
    setResponseStatus(event, 401);
    return { error: "Unauthorized — please sign in first" };
  }

  const body = (await readBody(event)) ?? {};
  const {
    title,
    description,
    videoUrl,
    thumbnailUrl,
    category,
    mediaType,
    visibility,
    allowComments,
    allowReuse,
    allowVisualSearch,
    highQuality,
    audienceControl,
  } = body;

  if (!videoUrl?.trim()) {
    setResponseStatus(event, 400);
    return { error: "Media URL is required" };
  }
  if (String(videoUrl).startsWith("blob:")) {
    setResponseStatus(event, 400);
    return { error: "Media must be uploaded to the server before posting" };
  }

  const db = getDb();
  const id = `v_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const safeTitle = (title ?? "").trim() || "Untitled";
  const safeThumb =
    thumbnailUrl && !String(thumbnailUrl).startsWith("blob:")
      ? String(thumbnailUrl)
      : "";
  const safeMediaType = mediaType === "image" ? "image" : "video";
  const safeVisibility = String(visibility ?? "everyone").toLowerCase().includes("friend")
    ? "friends"
    : "everyone";

  const { rows } = await db.query(
    `INSERT INTO videos(
       id, title, description, creator_id, video_url, thumbnail_url, category,
       media_type, visibility, allow_comments, allow_reuse, allow_visual_search,
       high_quality, audience_control
     )
     VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
     RETURNING *`,
    [
      id,
      safeTitle,
      (description ?? "").trim(),
      userId,
      String(videoUrl).trim(),
      safeThumb,
      String(category ?? "").trim(),
      safeMediaType,
      safeVisibility,
      allowComments !== false,
      allowReuse !== false,
      allowVisualSearch !== false,
      highQuality !== false,
      Boolean(audienceControl),
    ]
  );

  return rows[0] ?? { error: "Failed to create post" };
});
