// Variables and secrets set in the Cloudflare dashboard (not in wrangler.jsonc),
// so `wrangler types` does not generate them. Merged into CloudflareEnv.
interface CloudflareEnv {
  SITE_URL: string;
  STRIPE_SECRET_KEY: string;
  STRIPE_PUBLISHABLE_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
  ADMIN_SETUP_KEY: string;
}
