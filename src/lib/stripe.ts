import Stripe from "stripe";
import { getCloudflareContext } from "@opennextjs/cloudflare";

let cached: { key: string; client: Stripe } | null = null;

/** Stripe client using the fetch-based HTTP client so it works on Workers. */
export async function getStripe(): Promise<Stripe> {
  const { env } = await getCloudflareContext({ async: true });
  const key = env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error(
      "STRIPE_SECRET_KEY is not set. Add it to .dev.vars locally or `wrangler secret put STRIPE_SECRET_KEY` in production."
    );
  }
  if (cached && cached.key === key) return cached.client;
  const client = new Stripe(key, {
    httpClient: Stripe.createFetchHttpClient(),
  });
  cached = { key, client };
  return client;
}

export async function getSiteUrl(): Promise<string> {
  const { env } = await getCloudflareContext({ async: true });
  return env.SITE_URL || "http://localhost:3000";
}
