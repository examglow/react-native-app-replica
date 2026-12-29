import { defineEventHandler, getHeader, getQuery } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";
import { scoreSearchMatch } from "../../../../lib/fuzzy-search";

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const qObj = getQuery(event) as Record<string, string>;
  const userId = qObj["userId"] || getHeader(event, "x-user-id") || "";
  const category = qObj["category"] || "";
  const creatorId = qObj["creatorId"] || "";
  const search = (qObj["q"] || "").trim();
  const db = getDb();

  // Only show real users' non-deactivated posts (never fake 'system' seed posts or dead blob URLs)
  let where = `
    WHERE v.creator_id != 'system'
      AND v.video_url NOT LIKE 'blob:%'
      AND COALESCE(u.is_deactivated, false) = false
  `;
  const params: unknown[] = [userId || null];

  if (userId) {
    where += `
      AND NOT EXISTS (
        SELECT 1 FROM user_blocks ub
        WHERE (ub.blocker_id = $1 AND ub.blocked_id = v.creator_id)
           OR (ub.blocker_id = v.creator_id AND ub.blocked_id = $1)
      )
    `;
  }

  // Respect private accounts and friends-only posts
  if (!creatorId || creatorId !== userId) {
    where += `
      AND (
        v.creator_id = $1
        OR (
          COALESCE(u.is_private, false) = false
          AND LOWER(COALESCE(v.visibility, 'everyone')) = 'everyone'
        )
        OR (
          $1 IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM follows f2
            WHERE f2.follower_id = $1 AND f2.following_id = v.creator_id
          )
        )
      )
    `;
  }

  if (category) {
    params.push(category);
    where += ` AND LOWER(v.category) = LOWER($${params.length})`;
  }
  if (creatorId) {
    params.push(creatorId);
    where += ` AND v.creator_id = $${params.length}`;
  }

  const { rows } = await db.query(
    `SELECT
       v.id, v.title, v.description, v.creator_id, v.video_url, v.thumbnail_url,
       v.category, v.media_type, v.visibility, v.allow_comments, v.allow_reuse,
       v.allow_visual_search, v.allow_downloads, v.high_quality, v.audience_control,
       v.targeted_countries, v.created_at,
       (SELECT COUNT(*)::int FROM video_views vv WHERE vv.video_id = v.id) AS view_count,
       u.name  AS creator_name,
       u.handle AS creator_handle,
       u.avatar AS creator_avatar,
       COUNT(DISTINCT vl.user_id)::int  AS like_count,
       COUNT(DISTINCT vs.user_id)::int  AS save_count,
       COUNT(DISTINCT c.id)::int        AS comment_count,
       MAX(CASE WHEN vl2.user_id = $1 THEN 1 ELSE 0 END)::int AS liked_by_user,
       MAX(CASE WHEN vs2.user_id = $1 THEN 1 ELSE 0 END)::int AS saved_by_user,
       MAX(CASE WHEN f.follower_id = $1 THEN 1 ELSE 0 END)::int AS is_following
     FROM videos v
     LEFT JOIN users       u   ON v.creator_id = u.id
     LEFT JOIN video_likes vl  ON v.id = vl.video_id
     LEFT JOIN video_saves vs  ON v.id = vs.video_id
     LEFT JOIN comments    c   ON v.id = c.video_id
     LEFT JOIN video_likes vl2 ON v.id = vl2.video_id AND vl2.user_id = $1
     LEFT JOIN video_saves vs2 ON v.id = vs2.video_id AND vs2.user_id = $1
     LEFT JOIN follows     f   ON f.following_id = v.creator_id AND f.follower_id = $1
     ${where}
     GROUP BY v.id, u.name, u.handle, u.avatar, u.is_private, u.is_deactivated
     ORDER BY v.created_at DESC`,
    params
  );

  // Typo-tolerant precise search across captions, titles, categories, and creator names/handles
  if (search) {
    return rows
      .map((row) => ({
        row,
        score: scoreSearchMatch(search, [
          { text: row.description, weight: 1.1 },
          { text: row.title, weight: 1.1 },
          { text: row.creator_handle, weight: 1.05 },
          { text: row.creator_name, weight: 1.0 },
          { text: row.category, weight: 0.9 },
        ]),
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.row);
  }

  // For Home feed (no explicit creatorId/category/search): shuffle videos so order is NEVER
  // strictly "who posted first", while blending in the user's algorithm preferences & watch intent.
  if (rows.length > 1 && !creatorId && !category && !search) {
    let moreTerms: string[] = [];
    let lessTerms: string[] = [];
    const catBoost = new Map<string, number>();
    const skippedIds = new Set<string>();

    if (userId) {
      const [{ rows: algoRows }, { rows: watchRows }, { rows: userRows }] = await Promise.all([
        db.query(`SELECT more_topics, less_topics FROM user_algorithm WHERE user_id = $1`, [userId]),
        db.query(
          `SELECT v.category, we.video_id, we.completed, we.skipped, we.watch_ms
           FROM user_watch_events we
           LEFT JOIN videos v ON v.id = we.video_id
           WHERE we.user_id = $1`,
          [userId]
        ),
        db.query(`SELECT preferences FROM users WHERE id = $1`, [userId]),
      ]);

      moreTerms = [
        ...(algoRows[0]?.more_topics ?? []),
        ...(userRows[0]?.preferences ?? []),
      ].map((t: string) => t.toLowerCase());
      lessTerms = (algoRows[0]?.less_topics ?? []).map((t: string) => t.toLowerCase());

      for (const w of watchRows) {
        if (w.skipped) skippedIds.add(w.video_id);
        if (w.category) {
          const key = String(w.category).toLowerCase();
          const delta = w.completed ? 10 : w.watch_ms >= 5000 ? 6 : w.skipped ? -8 : 0;
          catBoost.set(key, (catBoost.get(key) ?? 0) + delta);
        }
      }
    }

    // Score each video with a LARGE random shuffle weight so order genuinely shuffles every load
    const scored = rows.map((row) => {
      const hay = `${row.category ?? ""} ${row.title ?? ""} ${row.description ?? ""} ${row.creator_handle ?? ""}`.toLowerCase();
      let score = Math.random() * 100; // primary shuffle driver

      // Explicit "see more" / "see less" gently steer the shuffle
      for (const term of moreTerms) {
        if (term && hay.includes(term)) score += 28;
      }
      for (const term of lessTerms) {
        if (term && hay.includes(term)) score -= 75;
      }
      if (row.category) {
        score += catBoost.get(String(row.category).toLowerCase()) ?? 0;
      }
      if (skippedIds.has(row.id) && row.creator_id !== userId) {
        score -= 18;
      }

      return { row, score };
    });

    scored.sort((a, b) => b.score - a.score);

    // Spread same-creator posts apart so users don't see one person's posts clumped together
    const result: typeof rows = [];
    const remaining = scored.map((s) => s.row);
    while (remaining.length > 0) {
      const lastCreator = result[result.length - 1]?.creator_id;
      const pickIdx = remaining.findIndex((r) => r.creator_id !== lastCreator);
      const [picked] = remaining.splice(pickIdx === -1 ? 0 : pickIdx, 1);
      if (picked) result.push(picked);
    }
    return result;
  }

  return rows;
});
