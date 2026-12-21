import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { staffUsers, sessions } from "@/db/schema";
import { requireStaffManager } from "@/lib/session";
import { hashPassword } from "@/lib/password";
import { handleApiError } from "@/lib/api";

const schema = z.object({
  pin: z.string().regex(/^\d{6}$/, "PIN must be 6 digits").optional(),
  active: z.boolean().optional(),
  role: z.enum(["manager", "driver"]).optional(),
});

// Reset a PIN, change role, or switch someone off/on. Switching off also ends
// any phone they are signed in on.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const me = await requireStaffManager();
    const { id } = await params;
    const body = schema.parse(await req.json());
    const db = await getDb();

    const changes: Partial<typeof staffUsers.$inferInsert> = {};
    if (body.pin) {
      changes.pinHash = await hashPassword(body.pin);
      changes.failedAttempts = 0;
      changes.lockedUntil = 0;
    }
    if (body.role) changes.role = body.role;
    if (body.active !== undefined) changes.active = body.active;

    // A manager can't lock themselves out by accident.
    if (id === me.id && (body.active === false || body.role === "driver")) {
      throw new Error("You can't switch yourself off or demote yourself");
    }

    if (Object.keys(changes).length) {
      await db.update(staffUsers).set(changes).where(eq(staffUsers.id, id));
    }
    if (body.active === false || body.pin) {
      await db.delete(sessions).where(eq(sessions.userId, id));
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
