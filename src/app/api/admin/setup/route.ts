import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDb } from "@/db/client";
import { adminUsers } from "@/db/schema";
import { hashPassword } from "@/lib/password";
import { createSession } from "@/lib/session";
import { jsonError, handleApiError } from "@/lib/api";

// Bootstraps the very first admin account. Requires ADMIN_SETUP_KEY (set via
// `wrangler secret put ADMIN_SETUP_KEY` in production) and only works while
// no admin account exists yet — after that this route always 403s.
const schema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(200),
  setupKey: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = schema.parse(await req.json());
    const { env } = await getCloudflareContext({ async: true });

    if (!env.ADMIN_SETUP_KEY || body.setupKey !== env.ADMIN_SETUP_KEY) {
      return jsonError("Invalid setup key", 403);
    }

    const db = await getDb();
    const existing = await db.select({ id: adminUsers.id }).from(adminUsers).limit(1);
    if (existing.length > 0) {
      return jsonError("An admin account already exists", 403);
    }

    const passwordHash = await hashPassword(body.password);
    const [admin] = await db
      .insert(adminUsers)
      .values({ name: body.name, email: body.email, passwordHash })
      .returning();

    await createSession(admin.id, "admin");

    return NextResponse.json({ id: admin.id, name: admin.name, email: admin.email });
  } catch (err) {
    return handleApiError(err);
  }
}
