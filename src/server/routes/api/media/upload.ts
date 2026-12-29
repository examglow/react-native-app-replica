import { defineEventHandler, getHeader } from "h3";
import { ensureSchema, queryWithRetry } from "../../../../lib/db";

const MAX_BYTES = 50 * 1024 * 1024; // 50 MB
const CHUNK_SIZE = 1024 * 1024; // 1 MB safe chunk size

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function normalizeMime(raw: string | undefined): string {
  return (raw || "").split(";")[0]?.trim().toLowerCase() ?? "";
}

function isAllowedMime(mime: string): boolean {
  return mime.startsWith("video/") || mime.startsWith("image/");
}

export default defineEventHandler(async (event) => {
  if (event.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    await ensureSchema();
    const userId = getHeader(event, "x-user-id") || "";
    const contentType = normalizeMime(getHeader(event, "content-type"));

    let buffer: Buffer;
    let mimeType = "";

    if (contentType.includes("multipart/form-data")) {
      const form = await event.req.formData();
      const entry = form.get("file");
      if (!entry || typeof entry === "string") {
        return json({ error: "No file uploaded" }, 400);
      }
      const ab = await entry.arrayBuffer();
      buffer = Buffer.from(ab);
      mimeType = normalizeMime(entry.type) || normalizeMime(getHeader(event, "x-file-type"));
    } else {
      const ab = await event.req.arrayBuffer();
      buffer = Buffer.from(ab);
      mimeType = normalizeMime(getHeader(event, "x-file-type")) || contentType;
    }

    if (!buffer || buffer.length === 0) {
      return json({ error: "Uploaded file is empty" }, 400);
    }

    if (!mimeType || mimeType === "application/octet-stream") {
      if (buffer.length >= 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp") {
        mimeType = "video/mp4";
      } else if (buffer.length >= 4 && buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) {
        mimeType = "video/webm";
      } else if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        mimeType = "image/jpeg";
      } else if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
        mimeType = "image/png";
      }
    }

    if (!isAllowedMime(mimeType)) {
      return json({ error: `Unsupported file type: ${mimeType || "unknown"}` }, 400);
    }

    if (buffer.length > MAX_BYTES) {
      return json({ error: "File too large (max 50 MB)" }, 413);
    }

    const id = `m_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const chunkCount = Math.ceil(buffer.length / CHUNK_SIZE);

    for (let i = 0; i < chunkCount; i++) {
      const slice = buffer.subarray(i * CHUNK_SIZE, Math.min((i + 1) * CHUNK_SIZE, buffer.length));
      await queryWithRetry(
        `INSERT INTO media_chunks(media_id, chunk_index, data)
         VALUES($1, $2, $3)
         ON CONFLICT (media_id, chunk_index) DO UPDATE SET data = EXCLUDED.data`,
        [id, i, slice],
      );
    }

    await queryWithRetry(
      `INSERT INTO media_files(id, owner_id, mime_type, size, chunk_size, chunk_count, data)
       VALUES($1, $2, $3, $4, $5, $6, NULL)`,
      [id, userId, mimeType, buffer.length, CHUNK_SIZE, chunkCount],
    );

    return json({
      id,
      url: `/api/media/${id}`,
      mimeType,
      size: buffer.length,
    });
  } catch (err) {
    console.error("Media upload error:", err);
    const message = err instanceof Error ? err.message : "Upload failed on server";
    return json({ error: message }, 500);
  }
});
