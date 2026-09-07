import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { adminUsers } from "@/db/schema";
import { verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/session";
import { jsonError, handleApiError } from "@/lib/api";

const schema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = schema.parse(await req.json());
    const db = await getDb();

    const [admin] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, body.email))
      .limit(1);

    if (!admin || !(await verifyPassword(body.password, admin.passwordHash))) {
      return jsonError("Invalid email or password", 401);
    }

    await createSession(admin.id, "admin");

    return NextResponse.json({ id: admin.id, name: admin.name, email: admin.email });
  } catch (err) {
    return handleApiError(err);
  }
}
