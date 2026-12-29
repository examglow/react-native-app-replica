import { defineEventHandler, getHeader, getRouterParam } from "h3";
import { ensureSchema, getDb } from "../../../../../lib/db";

// Strict per-account view counting: each account (or anonymous device viewer id) counts ONCE per video.
export default defineEventHandler(async (event) => {
  await ensureSchema();
  const id = getRouterParam(event, "id");
  const viewerId = (
    getHeader(event, "x-user-id") ||
    getHeader(event, "x-viewer-id") ||
    getHeader(event, "x-viewer") ||
    ""
  ).trim();

  if (!id) return { error: "Missing id" };
  const db = getDb();

  if (viewerId) {
    const ins = await db.query(
      `INSERT INTO video_views(user_id, video_id) VALUES($1, $2) ON CONFLICT (user_id, video_id) DO NOTHING`,
      [viewerId, id]
    );
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS count FROM video_views WHERE video_id = $1`,
      [id]
    );
    const viewCount = rows[0]?.count ?? 0;
    await db.query(`UPDATE videos SET view_count = $1 WHERE id = $2`, [viewCount, id]);
    return { ok: true, view_count: viewCount, counted: (ins.rowCount ?? 0) > 0 };
  }

  // Without a viewer id, never inflate the count
  const { rows } = await db.query(
    `SELECT COUNT(*)::int AS count FROM video_views WHERE video_id = $1`,
    [id]
  );
  return { ok: true, view_count: rows[0]?.count ?? 0, counted: false };
});
