import { defineEventHandler, getRouterParam } from "h3";
import { getDb } from "../../../../../lib/db";

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, "id");
  if (!id) return { error: "Missing id" };
  const db = getDb();
  await db.query(`UPDATE videos SET view_count = view_count + 1 WHERE id = $1`, [id]);
  return { ok: true };
});
