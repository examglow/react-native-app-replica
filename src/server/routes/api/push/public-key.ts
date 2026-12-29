import { defineEventHandler } from "h3";
import { getVapidKeys } from "../../../../lib/push-server";

export default defineEventHandler(async () => {
  const { publicKey } = await getVapidKeys();
  return { publicKey };
});
