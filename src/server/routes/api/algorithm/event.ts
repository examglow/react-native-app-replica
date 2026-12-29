import { defineEventHandler, getHeader, readBody } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const userId = getHeader(event, "x-user-id");
  if (!userId) return { ok: false };

  const body = (await readBody(event)) as {
    videoId?: string;
    watchMs?: number;
    durationMs?: number;
    completed?: boolean;
    skipped?: boolean;
  } | null;

  const videoId = (body?.videoId ?? "").trim();
  if (!videoId) return { ok: false };

  const watchMs = Math.max(0, Math.min(3_600_000, Math.round(Number(body?.watchMs) || 0)));
  const durationMs = Math.max(0, Math.min(3_600_000, Math.round(Number(body?.durationMs) || 0)));
  const completed = Boolean(body?.completed) || (durationMs > 0 && watchMs >= durationMs * 0.75);
  const skipped = Boolean(body?.skipped) || (watchMs > 0 && watchMs < 2000 && !completed);

  const db = getDb();
  await db.query(
    `INSERT INTO user_watch_events(user_id, video_id, watch_ms, duration_ms, completed, skipped, view_sessions, updated_at)
     VALUES($1, $2, $3, $4, $5, $6, 1, NOW())
     ON CONFLICT (user_id, video_id) DO UPDATE SET
       watch_ms = GREATEST(user_watch_events.watch_ms, EXCLUDED.watch_ms),
       duration_ms = GREATEST(user_watch_events.duration_ms, EXCLUDED.duration_ms),
       completed = user_watch_events.completed OR EXCLUDED.completed,
       skipped = CASE WHEN (user_watch_events.completed OR EXCLUDED.completed) THEN false ELSE EXCLUDED.skipped END,
       view_sessions = user_watch_events.view_sessions + 1,
       updated_at = NOW()`,
    [userId, videoId, watchMs, durationMs, completed, skipped]
  );

  return { ok: true };
});
