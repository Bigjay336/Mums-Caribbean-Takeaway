import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { staffUsers } from "@/db/schema";
import { verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/session";
import { jsonError, handleApiError } from "@/lib/api";

const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

// Valid-format hash of nothing: verified against when the name is unknown so
// a wrong name and a wrong PIN take about the same time.
const DUMMY_HASH = `pbkdf2$100000$${"0".repeat(32)}$${"0".repeat(64)}`;

const schema = z.object({
  name: z.string().trim().min(1).max(60),
  pin: z.string().regex(/^\d{6}$/, "PIN is 6 digits"),
});

export async function POST(req: NextRequest) {
  try {
    const body = schema.parse(await req.json());
    const db = await getDb();

    const [staff] = await db
      .select()
      .from(staffUsers)
      .where(eq(staffUsers.nameKey, body.name.toLowerCase()))
      .limit(1);

    if (!staff || !staff.active) {
      await verifyPassword(body.pin, DUMMY_HASH);
      return jsonError("Wrong name or PIN", 401);
    }

    if (staff.lockedUntil > Date.now()) {
      return jsonError("Too many wrong tries. Wait 15 minutes or ask a manager to reset your PIN.", 429);
    }

    if (!(await verifyPassword(body.pin, staff.pinHash))) {
      const attempts = staff.failedAttempts + 1;
      const lock = attempts >= MAX_ATTEMPTS;
      await db
        .update(staffUsers)
        .set({
          failedAttempts: lock ? 0 : attempts,
          lockedUntil: lock ? Date.now() + LOCK_MS : 0,
        })
        .where(eq(staffUsers.id, staff.id));
      return jsonError("Wrong name or PIN", 401);
    }

    await db
      .update(staffUsers)
      .set({ failedAttempts: 0, lockedUntil: 0 })
      .where(eq(staffUsers.id, staff.id));
    await createSession(staff.id, "staff");

    return NextResponse.json({ name: staff.name, role: staff.role });
  } catch (err) {
    return handleApiError(err);
  }
}
