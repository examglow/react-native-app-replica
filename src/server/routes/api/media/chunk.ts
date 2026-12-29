import { defineEventHandler, getHeader } from "h3";
import { ensureSchema, queryWithRetry } from "../../../../lib/db";

const MAX_CHUNK_BYTES = 4 * 1024 * 1024; // Safety cap: 4 MB per chunk

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export default defineEventHandler(async (event) => {
  if (event.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    await ensureSchema();
    const mediaId = (getHeader(event, "x-media-id") || "").trim();
    const chunkIndexRaw = getHeader(event, "x-chunk-index");
    const chunkIndex = Number.parseInt(chunkIndexRaw ?? "", 10);

    if (!mediaId || !/^[a-zA-Z0-9_-]{4,80}$/.test(mediaId)) {
      return json({ error: "Invalid media id" }, 400);
    }
    if (!Number.isInteger(chunkIndex) || chunkIndex < 0 || chunkIndex > 500) {
      return json({ error: "Invalid chunk index" }, 400);
    }

    const ab = await event.req.arrayBuffer();
    const buffer = Buffer.from(ab);
    if (buffer.length === 0) {
      return json({ error: "Empty chunk" }, 400);
    }
    if (buffer.length > MAX_CHUNK_BYTES) {
      return json({ error: "Chunk too large" }, 413);
    }

    await queryWithRetry(
      `INSERT INTO media_chunks(media_id, chunk_index, data)
       VALUES($1, $2, $3)
       ON CONFLICT (media_id, chunk_index) DO UPDATE SET data = EXCLUDED.data`,
      [mediaId, chunkIndex, buffer],
    );

    return json({ ok: true, mediaId, chunkIndex, bytes: buffer.length });
  } catch (err) {
    console.error("Chunk upload error:", err);
    const msg = err instanceof Error ? err.message : "Chunk upload failed";
    return json({ error: msg }, 500);
  }
});
