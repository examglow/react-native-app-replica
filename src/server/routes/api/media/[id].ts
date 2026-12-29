import { defineEventHandler, getHeader, getRouterParam } from "h3";
import { ensureSchema, getDb } from "../../../../lib/db";

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, "id");
  if (!id) {
    return new Response("Missing media id", { status: 400 });
  }

  await ensureSchema();
  const db = getDb();

  const { rows: metaRows } = await db.query(
    `SELECT id, mime_type, size FROM media_files WHERE id = $1`,
    [id]
  );
  const meta = metaRows[0] as { id: string; mime_type: string; size: number } | undefined;
  if (!meta) {
    return new Response("Not found", { status: 404 });
  }

  const total = Number(meta.size);
  const rangeHeader = getHeader(event, "range");
  const baseHeaders: Record<string, string> = {
    "Content-Type": meta.mime_type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
  };

  if (event.method === "HEAD") {
    return new Response(null, {
      status: 200,
      headers: { ...baseHeaders, "Content-Length": String(total) },
    });
  }

  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const [startStr, endStr] = rangeHeader.replace("bytes=", "").split("-");
    const start = startStr ? parseInt(startStr, 10) : 0;
    const end = endStr ? Math.min(parseInt(endStr, 10), total - 1) : total - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
      return new Response(null, {
        status: 416,
        headers: { ...baseHeaders, "Content-Range": `bytes */${total}` },
      });
    }

    const chunkLen = end - start + 1;
    // PostgreSQL substring() on BYTEA is 1-indexed
    const { rows } = await db.query(
      `SELECT substring(data from $2 for $3) AS chunk FROM media_files WHERE id = $1`,
      [id, start + 1, chunkLen]
    );
    const chunk: Buffer = rows[0]?.chunk ?? Buffer.alloc(0);

    return new Response(new Uint8Array(chunk), {
      status: 206,
      headers: {
        ...baseHeaders,
        "Content-Range": `bytes ${start}-${end}/${total}`,
        "Content-Length": String(chunk.length),
      },
    });
  }

  const { rows } = await db.query(`SELECT data FROM media_files WHERE id = $1`, [id]);
  const data: Buffer = rows[0]?.data ?? Buffer.alloc(0);
  return new Response(new Uint8Array(data), {
    status: 200,
    headers: {
      ...baseHeaders,
      "Content-Length": String(data.length),
    },
  });
});
