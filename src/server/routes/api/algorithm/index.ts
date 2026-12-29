import { defineEventHandler, getHeader, readBody, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "have", "about",
  "into", "just", "like", "what", "when", "will", "more", "some", "them", "very",
  "here", "there", "been", "were", "they", "their", "our", "out", "you", "not",
  "are", "but", "all", "can", "had", "was", "one", "get", "new", "now", "how",
  "its", "who", "too", "day", "way", "see", "video", "post", "untitled", "photo",
  "tiko", "watch", "making", "short",
]);

function extractTopics(text: string): string[] {
  const tags = text.match(/#[a-z0-9_]+/gi) ?? [];
  const tagWords = tags.map((t) => t.slice(1).replace(/_/g, " ").trim());
  const words = text
    .replace(/#[a-z0-9_]+/gi, " ")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  return [...tagWords, ...words.slice(0, 4)];
}

function titleCase(s: string): string {
  return s
    .trim()
    .split(/\s+/)
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ""))
    .join(" ");
}

const DEFAULT_SUGGESTIONS = [
  "Art", "Music", "Science", "Gaming", "Tech", "Animals", "Space", "Comedy", "Action", "Anime",
];

export default defineEventHandler(async (event) => {
  await ensureSchema();
  const userId = getHeader(event, "x-user-id");
  const db = getDb();

  if (event.method === "PUT") {
    if (!userId) {
      setResponseStatus(event, 401);
      return { error: "Unauthorized" };
    }
    const body = (await readBody(event)) as { moreTopics?: string[]; lessTopics?: string[]; reset?: boolean } | null;

    if (body?.reset) {
      await db.query(`DELETE FROM user_algorithm WHERE user_id = $1`, [userId]);
      await db.query(`DELETE FROM user_watch_events WHERE user_id = $1`, [userId]);
      return {
        moreTopics: [],
        lessTopics: [],
        inferredTopics: [],
        suggestions: DEFAULT_SUGGESTIONS,
        summary: "Your algorithm has been reset. Watch videos to teach Tiko what you like.",
        watchedCount: 0,
      };
    }

    const more = Array.isArray(body?.moreTopics)
      ? Array.from(new Set(body.moreTopics.map((t) => String(t).trim()).filter(Boolean))).slice(0, 20)
      : [];
    const less = Array.isArray(body?.lessTopics)
      ? Array.from(new Set(body.lessTopics.map((t) => String(t).trim()).filter(Boolean))).slice(0, 20)
      : [];

    await db.query(
      `INSERT INTO user_algorithm(user_id, more_topics, less_topics, updated_at)
       VALUES($1, $2, $3, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         more_topics = EXCLUDED.more_topics,
         less_topics = EXCLUDED.less_topics,
         updated_at = NOW()`,
      [userId, more, less]
    );
  }

  if (!userId) {
    return {
      moreTopics: [],
      lessTopics: [],
      inferredTopics: [],
      suggestions: DEFAULT_SUGGESTIONS,
      summary: "Tell Tiko what you want to see more of.",
      watchedCount: 0,
    };
  }

  const { rows: algoRows } = await db.query(
    `SELECT more_topics, less_topics FROM user_algorithm WHERE user_id = $1`,
    [userId]
  );
  const { rows: userRows } = await db.query(
    `SELECT preferences FROM users WHERE id = $1`,
    [userId]
  );

  const moreTopics: string[] = algoRows[0]?.more_topics ?? [];
  const lessTopics: string[] = algoRows[0]?.less_topics ?? [];
  const onboardPrefs: string[] = (userRows[0]?.preferences ?? []).map(titleCase);

  // Study watch history, likes, and saves to infer real user intent
  const { rows: signals } = await db.query(
    `SELECT
       v.category, v.title, v.description,
       COALESCE(we.watch_ms, 0) AS watch_ms,
       COALESCE(we.completed, false) AS completed,
       COALESCE(we.skipped, false) AS skipped,
       CASE WHEN vl.user_id IS NOT NULL THEN 1 ELSE 0 END AS liked,
       CASE WHEN vs.user_id IS NOT NULL THEN 1 ELSE 0 END AS saved
     FROM videos v
     LEFT JOIN user_watch_events we ON we.video_id = v.id AND we.user_id = $1
     LEFT JOIN video_likes vl ON vl.video_id = v.id AND vl.user_id = $1
     LEFT JOIN video_saves vs ON vs.video_id = v.id AND vs.user_id = $1
     WHERE we.user_id = $1 OR vl.user_id = $1 OR vs.user_id = $1
     ORDER BY COALESCE(we.updated_at, vl.created_at, vs.created_at) DESC
     LIMIT 60`,
    [userId]
  );

  const scores = new Map<string, number>();
  const addScore = (topic: string, pts: number) => {
    const clean = titleCase(topic);
    if (!clean || clean.length < 3) return;
    scores.set(clean, (scores.get(clean) ?? 0) + pts);
  };

  for (const s of signals) {
    let weight = 0;
    if (s.liked) weight += 6;
    if (s.saved) weight += 8;
    if (s.completed) weight += 5;
    if (s.watch_ms >= 5000) weight += Math.min(6, Math.round(s.watch_ms / 5000));
    if (s.skipped && !s.liked && !s.saved) weight -= 3;
    if (weight === 0) continue;

    if (s.category) addScore(String(s.category), weight * 1.5);
    const extracted = extractTopics(`${s.title ?? ""} ${s.description ?? ""}`);
    for (const kw of extracted) addScore(kw, weight * 0.7);
  }

  for (const p of onboardPrefs) {
    addScore(p, 2);
  }

  const lessLower = new Set(lessTopics.map((t) => t.toLowerCase()));
  const moreLower = new Set(moreTopics.map((t) => t.toLowerCase()));

  const inferredTopics = Array.from(scores.entries())
    .filter(([k, score]) => score > 0 && !lessLower.has(k.toLowerCase()))
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k)
    .slice(0, 8);

  const suggestions = Array.from(
    new Set([
      ...inferredTopics.filter((t) => !moreLower.has(t.toLowerCase())),
      ...onboardPrefs.filter((t) => !moreLower.has(t.toLowerCase()) && !lessLower.has(t.toLowerCase())),
      ...DEFAULT_SUGGESTIONS.filter((t) => !moreLower.has(t.toLowerCase()) && !lessLower.has(t.toLowerCase())),
    ])
  ).slice(0, 8);

  const topHighlights = Array.from(new Set([...moreTopics, ...inferredTopics])).slice(0, 3);
  let summary = "Tell Tiko what you want to see more of.";
  if (topHighlights.length === 1) {
    summary = `Lately you've been into ${topHighlights[0]}.`;
  } else if (topHighlights.length === 2) {
    summary = `Lately you've been into ${topHighlights[0]} and ${topHighlights[1]}.`;
  } else if (topHighlights.length >= 3) {
    summary = `Lately you've been into ${topHighlights[0]}, ${topHighlights[1]} and ${topHighlights[2]}.`;
  }

  return {
    moreTopics,
    lessTopics,
    inferredTopics,
    suggestions,
    summary,
    watchedCount: signals.length,
  };
});
