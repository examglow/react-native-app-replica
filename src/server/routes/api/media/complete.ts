import { defineEventHandler, getHeader, readBody } from "h3";
import { ensureSchema, queryWithRetry } from "../../../../lib/db";

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function normalizeMime(raw: string | undefined): string {
  return (raw || "").split(";")[0]?.trim().toLowerCase() ?? "";
}

export default defineEventHandler(async (event) => {
  if (event.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    await ensureSchema();
    const userId = getHeader(event, "x-user-id") || "";
    const body = (await readBody(event)) as {
      mediaId?: string;
      mimeType?: string;
      chunkSize?: number;
      chunkCount?: number;
      totalSize?: number;
    } | null;

    const mediaId = String(body?.mediaId ?? "").trim();
    const chunkCount = Number(body?.chunkCount ?? 0);
    const chunkSize = Number(body?.chunkSize ?? 0);
    let mimeType = normalizeMime(body?.mimeType);

    if (!mediaId || !/^[a-zA-Z0-9_-]{4,80}$/.test(mediaId)) {
      return json({ error: "Invalid media id" }, 400);
    }
    if (!Number.isInteger(chunkCount) || chunkCount <= 0) {
      return json({ error: "Invalid chunk count" }, 400);
    }

    const { rows: stats } = await queryWithRetry<{ cnt: number; total_bytes: number }>(
      `SELECT COUNT(*)::int AS cnt, COALESCE(SUM(octet_length(data)), 0)::int AS total_bytes
       FROM media_chunks WHERE media_id = $1`,
      [mediaId],
    );
    const cnt = stats[0]?.cnt ?? 0;
    const totalBytes = stats[0]?.total_bytes ?? 0;

    if (cnt < chunkCount || totalBytes <= 0) {
      return json(
        { error: `Upload incomplete (${cnt}/${chunkCount} chunks received)` },
        400,
      );
    }

    if (!mimeType || mimeType === "application/octet-stream") {
      const { rows: first } = await queryWithRetry<{ head: Buffer }>(
        `SELECT substring(data from 1 for 16) AS head FROM media_chunks WHERE media_id = $1 AND chunk_index = 0`,
        [mediaId],
      );
      const b = first[0]?.head;
      if (b && b.length >= 12 && b.subarray(4, 8).toString("ascii") === "ftyp") {
        mimeType = "video/mp4";
      } else if (b && b.length >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) {
        mimeType = "video/webm";
      } else if (b && b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
        mimeType = "image/jpeg";
      } else if (b && b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
        mimeType = "image/png";
      }
    }

    if (!mimeType.startsWith("video/") && !mimeType.startsWith("image/")) {
      return json({ error: `Unsupported media type: ${mimeType || "unknown"}` }, 400);
    }

    await queryWithRetry(
      `INSERT INTO media_files(id, owner_id, mime_type, size, chunk_size, chunk_count, data)
       VALUES($1, $2, $3, $4, $5, $6, NULL)
       ON CONFLICT (id) DO UPDATE SET
         mime_type = EXCLUDED.mime_type,
         size = EXCLUDED.size,
         chunk_size = EXCLUDED.chunk_size,
         chunk_count = EXCLUDED.chunk_count,
         data = NULL`,
      [mediaId, userId, mimeType, totalBytes, chunkSize || totalBytes, chunkCount],
    );

    return json({
      id: mediaId,
      url: `/api/media/${mediaId}`,
      mimeType,
      size: totalBytes,
    });
  } catch (err) {
    console.error("Complete upload error:", err);
    const msg = err instanceof Error ? err.message : "Could not finalize upload";
    return json({ error: msg }, 500);
  }
});
