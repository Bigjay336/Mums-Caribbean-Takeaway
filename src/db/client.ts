import { drizzle } from "drizzle-orm/d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import * as schema from "./schema";

// Pulls the D1 binding out of the Cloudflare context (works in both
// `next dev` via initOpenNextCloudflareForDev and the deployed Worker).
export async function getDb() {
  const { env } = await getCloudflareContext({ async: true });
  return drizzle(env.DB, { schema });
}

export async function getBucket() {
  const { env } = await getCloudflareContext({ async: true });
  return env.MENU_IMAGES;
}

export type Db = Awaited<ReturnType<typeof getDb>>;
