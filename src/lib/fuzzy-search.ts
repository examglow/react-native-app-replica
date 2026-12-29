/**
 * Precise, typo-tolerant fuzzy search scorer (Damerau-Levenshtein + exact/prefix/substring priority).
 * Used across both accounts and video captions so typos like "anme" -> "anime" or "peice" -> "piece"
 * match accurately without requiring PostgreSQL pg_trgm extensions.
 */

function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i]![0] = i;
  for (let j = 0; j <= n; j++) dp[0]![j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2]![j - 2]! + cost);
      }
      dp[i]![j] = val;
    }
  }
  return dp[m]![n]!;
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/[^a-z0-9\s_]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function maxTyposFor(len: number): number {
  if (len <= 2) return 0;
  if (len <= 5) return 1;
  return 2;
}

function scoreTokenAgainstWords(token: string, words: string[]): number {
  let best = 0;
  const allowed = maxTyposFor(token.length);

  for (const w of words) {
    if (!w) continue;
    if (w === token) return 100;
    if (w.startsWith(token) && token.length >= 2) {
      best = Math.max(best, 88);
      continue;
    }
    if (w.includes(token) && token.length >= 3) {
      best = Math.max(best, 76);
      continue;
    }
    if (allowed > 0 && Math.abs(w.length - token.length) <= allowed) {
      const dist = damerauLevenshtein(token, w);
      if (dist <= allowed) {
        const sim = dist === 1 ? 66 : 52;
        best = Math.max(best, sim);
        continue;
      }
    }
    // Forgive typos on the prefix of longer handles/words (e.g. "zenithozne" -> "zenithzone18")
    if (allowed > 0 && token.length >= 4 && w.length > token.length) {
      const prefixDist = Math.min(
        damerauLevenshtein(token, w.slice(0, token.length)),
        damerauLevenshtein(token, w.slice(0, token.length + 1)),
      );
      if (prefixDist <= allowed) {
        const sim = prefixDist === 1 ? 62 : 48;
        best = Math.max(best, sim);
      }
    }
  }
  return best;
}

/**
 * Returns a relevance score (0 = no match, higher = better match).
 * Weighted fields allow prioritizing e.g. handle/name/caption over category/bio.
 */
export function scoreSearchMatch(
  rawQuery: string,
  fields: Array<{ text: string | null | undefined; weight?: number }>,
): number {
  const query = normalize(rawQuery);
  if (!query) return 1;

  const queryTokens = query.split(" ").filter(Boolean);
  let bestScore = 0;

  for (const f of fields) {
    const raw = normalize(String(f.text ?? ""));
    if (!raw) continue;
    const weight = f.weight ?? 1;

    if (raw === query) {
      bestScore = Math.max(bestScore, 120 * weight);
      continue;
    }
    if (raw.startsWith(query)) {
      bestScore = Math.max(bestScore, 102 * weight);
      continue;
    }
    if (raw.includes(query)) {
      bestScore = Math.max(bestScore, 88 * weight);
      continue;
    }

    // Token-by-token typo-tolerant matching
    const words = raw.split(/[\s_]+/).filter(Boolean);
    let total = 0;
    let matched = 0;
    for (const qt of queryTokens) {
      const s = scoreTokenAgainstWords(qt, words);
      if (s > 0) {
        total += s;
        matched++;
      }
    }
    if (matched === queryTokens.length) {
      bestScore = Math.max(bestScore, (total / queryTokens.length) * weight);
    } else if (queryTokens.length >= 2 && matched >= Math.ceil(queryTokens.length * 0.6)) {
      bestScore = Math.max(bestScore, (total / queryTokens.length) * 0.72 * weight);
    }
  }

  return bestScore;
}
