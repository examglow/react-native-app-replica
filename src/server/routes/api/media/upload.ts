import { defineEventHandler, getHeader, readMultipartFormData, readRawBody, setResponseStatus } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

const MAX_BYTES = 50 * 1024 * 1024; // 50 MB

function isAllowedMime(mime: string): boolean {
  return mime.startsWith("video/") || mime.startsWith("image/");
}

export default defineEventHandler(async (event) => {
  if (event.method !== "POST") {
    setResponseStatus(event, 405);
    return { error: "Method not allowed" };
  }

  await ensureSchema();
  const userId = getHeader(event, "x-user-id") || "";
  const contentType = (getHeader(event, "content-type") || "").toLowerCase();

  let buffer: Buffer | null = null;
  let mimeType = "";

  if (contentType.includes("multipart/form-data")) {
    const parts = await readMultipartFormData(event);
    const filePart = parts?.find((p) => p.name === "file" && p.data?.length);
    if (!filePart) {
      setResponseStatus(event, 400);
      return { error: "No file uploaded" };
    }
    buffer = Buffer.from(filePart.data);
    mimeType = (filePart.type || "application/octet-stream").split(";")[0]?.trim().toLowerCase() ?? "application/octet-stream";
  } else {
    const raw = await readRawBody(event, false);
    if (!raw || raw.length === 0) {
      setResponseStatus(event, 400);
      return { error: "Empty upload body" };
    }
    buffer = Buffer.from(raw);
    mimeType = (getHeader(event, "x-file-type") || contentType || "application/octet-stream")
      .split(";")[0]?.trim().toLowerCase() ?? "application/octet-stream";
  }

  if (!isAllowedMime(mimeType)) {
    setResponseStatus(event, 400);
    return { error: "Only image and video files are supported" };
  }

  if (buffer.length > MAX_BYTES) {
    setResponseStatus(event, 413);
    return { error: "File too large (max 50 MB)" };
  }

  const id = `m_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const db = getDb();
  await db.query(
    `INSERT INTO media_files(id, owner_id, mime_type, size, data) VALUES($1, $2, $3, $4, $5)`,
    [id, userId, mimeType, buffer.length, buffer]
  );

  return {
    id,
    url: `/api/media/${id}`,
    mimeType,
    size: buffer.length,
  };
});
