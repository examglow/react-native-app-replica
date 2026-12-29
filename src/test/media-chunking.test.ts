import { beforeEach, describe, expect, it, vi } from "vitest";

// In-memory mock PostgreSQL backing store for verifying real chunk upload, retry & 206 streaming
const mockChunks = new Map<string, Buffer>();
const mockFiles = new Map<
  string,
  { id: string; owner_id: string; mime_type: string; size: number; chunk_size: number; chunk_count: number; data: Buffer | null }
>();
let failNextCount = 0;
let failErrorToThrow: Error | null = null;
let queryCalls = 0;

function makeKey(mediaId: string, idx: number) {
  return `${mediaId}:${idx}`;
}

vi.mock("pg", () => {
  class MockPool {
    on() {}
    async end() {}
    async query(sql: string, params: unknown[] = []) {
      queryCalls++;
      if (failNextCount > 0 && failErrorToThrow) {
        failNextCount--;
        throw failErrorToThrow;
      }

      const norm = sql.replace(/\s+/g, " ").trim().toUpperCase();
      if (
        norm.startsWith("CREATE TABLE") ||
        norm.startsWith("ALTER TABLE") ||
        norm.startsWith("CREATE INDEX") ||
        norm.startsWith("DELETE FROM VIDEO_") ||
        norm.startsWith("DELETE FROM COMMENTS") ||
        norm.startsWith("DELETE FROM NOTIFICATIONS") ||
        norm.startsWith("DELETE FROM FOLLOWS") ||
        norm.startsWith("DELETE FROM VIDEOS") ||
        norm.startsWith("DELETE FROM USERS")
      ) {
        return { rows: [], rowCount: 0 };
      }

      if (norm.startsWith("INSERT INTO MEDIA_CHUNKS")) {
        const [mediaId, chunkIndex, data] = params as [string, number, Buffer];
        mockChunks.set(makeKey(mediaId, chunkIndex), Buffer.from(data));
        return { rows: [], rowCount: 1 };
      }

      if (norm.includes("FROM MEDIA_CHUNKS") && norm.includes("COUNT(*)")) {
        const [mediaId] = params as [string];
        let cnt = 0;
        let total = 0;
        for (const [k, buf] of mockChunks.entries()) {
          if (k.startsWith(`${mediaId}:`)) {
            cnt++;
            total += buf.length;
          }
        }
        return { rows: [{ cnt, total_bytes: total }], rowCount: 1 };
      }

      if (norm.includes("SUBSTRING(DATA FROM 1 FOR 16)")) {
        const [mediaId] = params as [string];
        const b = mockChunks.get(makeKey(mediaId, 0));
        return { rows: b ? [{ head: b.subarray(0, 16) }] : [], rowCount: b ? 1 : 0 };
      }

      if (norm.startsWith("INSERT INTO MEDIA_FILES")) {
        const [id, owner_id, mime_type, size, chunk_size, chunk_count] = params as [
          string,
          string,
          string,
          number,
          number,
          number,
        ];
        mockFiles.set(id, { id, owner_id, mime_type, size, chunk_size, chunk_count, data: null });
        return { rows: [], rowCount: 1 };
      }

      if (norm.includes("FROM MEDIA_FILES WHERE ID = $1") && norm.includes("CHUNK_SIZE")) {
        const [id] = params as [string];
        const f = mockFiles.get(id);
        return { rows: f ? [f] : [], rowCount: f ? 1 : 0 };
      }

      if (norm.includes("SELECT CHUNK_INDEX, DATA FROM MEDIA_CHUNKS")) {
        const [mediaId, firstIdx, lastIdx] = params as [string, number, number];
        const rows: { chunk_index: number; data: Buffer }[] = [];
        for (let i = firstIdx; i <= lastIdx; i++) {
          const b = mockChunks.get(makeKey(mediaId, i));
          if (b) rows.push({ chunk_index: i, data: b });
        }
        return { rows, rowCount: rows.length };
      }

      return { rows: [], rowCount: 0 };
    }
  }
  return { Pool: MockPool };
});

import { queryWithRetry, resetDbPool } from "@/lib/db";

describe("Chunked media storage & resilient Postgres retries", () => {
  beforeEach(async () => {
    mockChunks.clear();
    mockFiles.clear();
    failNextCount = 0;
    failErrorToThrow = null;
    queryCalls = 0;
    await resetDbPool();
  });

  it("retries automatically on transient 'Connection terminated unexpectedly' errors", async () => {
    failNextCount = 2;
    failErrorToThrow = new Error("Connection terminated unexpectedly");

    const res = await queryWithRetry("SELECT 1", []);
    expect(res).toBeDefined();
    expect(queryCalls).toBe(3); // 2 failures + 1 success
  });

  it("retries automatically on transient Render DNS ENOTFOUND dpg-* errors", async () => {
    const dnsErr = Object.assign(new Error("getaddrinfo ENOTFOUND dpg-test-postgres-a"), {
      code: "ENOTFOUND",
    });
    failNextCount = 1;
    failErrorToThrow = dnsErr;

    const res = await queryWithRetry("SELECT 1", []);
    expect(res).toBeDefined();
    expect(queryCalls).toBe(2);
  });

  it("splits a 2.5MB video into 1MB chunks and serves byte-exact HTTP 206 ranges across chunk boundaries", async () => {
    const chunkMod = await import("@/server/routes/api/media/chunk");
    const completeMod = await import("@/server/routes/api/media/complete");
    const serveMod = await import("@/server/routes/api/media/[id]");

    const CHUNK_SIZE = 1024 * 1024;
    const totalSize = Math.floor(2.5 * CHUNK_SIZE);
    const original = Buffer.alloc(totalSize);
    for (let i = 0; i < totalSize; i++) original[i] = i % 251;
    // Write MP4 magic bytes at offset 4..8 ('ftyp')
    original.write("ftyp", 4, "ascii");

    const mediaId = "m_test_video_1";
    const chunkCount = Math.ceil(totalSize / CHUNK_SIZE);

    for (let i = 0; i < chunkCount; i++) {
      const slice = original.subarray(i * CHUNK_SIZE, Math.min((i + 1) * CHUNK_SIZE, totalSize));
      const req = new Request("http://localhost/api/media/chunk", {
        method: "POST",
        headers: {
          "x-user-id": "user1",
          "x-media-id": mediaId,
          "x-chunk-index": String(i),
          "Content-Type": "application/octet-stream",
        },
        body: slice,
      });
      const res = (await chunkMod.default({
        method: "POST",
        req,
        node: { req: { headers: Object.fromEntries(req.headers) } },
        context: {},
      } as never)) as Response;
      expect(res.status).toBe(200);
    }

    // Finalize with MIME sniffing
    const completeReq = {
      method: "POST",
      req: new Request("http://localhost/api/media/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-id": "user1" },
        body: JSON.stringify({
          mediaId,
          mimeType: "application/octet-stream",
          chunkSize: CHUNK_SIZE,
          chunkCount,
          totalSize,
        }),
      }),
      node: { req: { headers: { "x-user-id": "user1", "content-type": "application/json" } } },
      context: {},
    };
    const completeRes = (await completeMod.default(completeReq as never)) as Response;
    expect(completeRes.status).toBe(200);
    const meta = (await completeRes.json()) as { url: string; mimeType: string; size: number };
    expect(meta.url).toBe(`/api/media/${mediaId}`);
    expect(meta.mimeType).toBe("video/mp4");
    expect(meta.size).toBe(totalSize);

    // Request a byte range that crosses the 1MB chunk boundary (900KB..1.2MB)
    const start = 900 * 1024;
    const end = 1200 * 1024;
    const rangeRes = (await serveMod.default({
      method: "GET",
      node: { req: { headers: { range: `bytes=${start}-${end}` } } },
      req: new Request(`http://localhost/api/media/${mediaId}`, {
        headers: { range: `bytes=${start}-${end}` },
      }),
      context: { params: { id: mediaId } },
    } as never)) as Response;

    expect(rangeRes.status).toBe(206);
    expect(rangeRes.headers.get("Content-Range")).toBe(`bytes ${start}-${end}/${totalSize}`);
    const received = Buffer.from(await rangeRes.arrayBuffer());
    expect(received.length).toBe(end - start + 1);
    expect(received.equals(original.subarray(start, end + 1))).toBe(true);
  });
});
