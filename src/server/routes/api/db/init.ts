import { defineEventHandler } from "h3";
import { ensureSchema } from "../../../../lib/db";

export default defineEventHandler(async () => {
  await ensureSchema();
  return { ok: true };
});
