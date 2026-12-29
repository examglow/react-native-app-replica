import { defineEventHandler, getHeader, getRouterParam } from "h3";
import { ensureSchema, queryWithRetry } from "../../../../lib/db";

type MediaMeta = {
  id: string;
  mime_type: string;
  size: number;
  chunk_size: number;
  chunk_count: number;
};

async function readChunkedRange(
  mediaId: string,
  chunkSize: number,
  start: number,
  end: number,
): Promise<Buffer> {
  const firstIdx = Math.floor(start / chunkSize);
  const lastIdx = Math.floor(end / chunkSize);

  const { rows } = await queryWithRetry<{ chunk_index: number; data: Buffer }>(
    `SELECT chunk_index, data
     FROM media_chunks
     WHERE media_id = $1 AND chunk_index >= $2 AND chunk_index <= $3
     ORDER BY chunk_index ASC`,
    [mediaId, firstIdx, lastIdx],
  );

  if (rows.length === 0) return Buffer.alloc(0);

  const slices: Buffer[] = [];
  for (const row of rows) {
    const chunkStartByte = row.chunk_index * chunkSize;
    const chunkBuf = Buffer.isBuffer(row.data) ? row.data : Buffer.from(row.data);
    const localStart = Math.max(0, start - chunkStartByte);
    const localEnd = Math.min(chunkBuf.length, end - chunkStartByte + 1);
    if (localEnd > localStart) {
      slices.push(chunkBuf.subarray(localStart, localEnd));
    }
  }
  return slices.length === 1 ? slices[0]! : Buffer.concat(slices);
}

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, "id");
  if (!id) {
    return new Response("Missing media id", { status: 400 });
  }

  try {
    await ensureSchema();
    const { rows: metaRows } = await queryWithRetry<MediaMeta>(
      `SELECT id, mime_type, size, COALESCE(chunk_size, 0)::int AS chunk_size, COALESCE(chunk_count, 0)::int AS chunk_count
       FROM media_files WHERE id = $1`,
      [id],
    );
    const meta = metaRows[0];
    if (!meta) {
      return new Response("Not found", { status: 404 });
    }

    const total = Number(meta.size);
    const isChunked = meta.chunk_count > 0 && meta.chunk_size > 0;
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
      let end = endStr ? Math.min(parseInt(endStr, 10), total - 1) : total - 1;

      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
        return new Response(null, {
          status: 416,
          headers: { ...baseHeaders, "Content-Range": `bytes */${total}` },
        });
      }

      // Cap unbounded open-ended range responses to 2 MB for fast streaming & low DB RAM
      const MAX_RANGE_BYTES = 2 * 1024 * 1024;
      if (!endStr && isChunked && end - start + 1 > MAX_RANGE_BYTES) {
        end = start + MAX_RANGE_BYTES - 1;
      }

      let chunk: Buffer;
      if (isChunked) {
        chunk = await readChunkedRange(id, meta.chunk_size, start, end);
      } else {
        const chunkLen = end - start + 1;
        const { rows } = await queryWithRetry<{ chunk: Buffer }>(
          `SELECT substring(data from $2 for $3) AS chunk FROM media_files WHERE id = $1`,
          [id, start + 1, chunkLen],
        );
        chunk = rows[0]?.chunk ?? Buffer.alloc(0);
      }

      return new Response(new Uint8Array(chunk), {
        status: 206,
        headers: {
          ...baseHeaders,
          "Content-Range": `bytes ${start}-${start + chunk.length - 1}/${total}`,
          "Content-Length": String(chunk.length),
        },
      });
    }

    let data: Buffer;
    if (isChunked) {
      data = await readChunkedRange(id, meta.chunk_size, 0, total - 1);
    } else {
      const { rows } = await queryWithRetry<{ data: Buffer }>(
        `SELECT data FROM media_files WHERE id = $1`,
        [id],
      );
      data = rows[0]?.data ?? Buffer.alloc(0);
    }

    return new Response(new Uint8Array(data), {
      status: 200,
      headers: {
        ...baseHeaders,
        "Content-Length": String(data.length),
      },
    });
  } catch (err) {
    console.error("Media serve error:", err);
    return new Response("Media temporarily unavailable", { status: 503 });
  }
});
