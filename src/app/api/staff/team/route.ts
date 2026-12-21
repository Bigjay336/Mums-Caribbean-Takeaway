import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { staffUsers } from "@/db/schema";
import { requireStaffManager } from "@/lib/session";
import { hashPassword } from "@/lib/password";
import { handleApiError, jsonError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireStaffManager();
    const db = await getDb();
    const team = await db
      .select({
        id: staffUsers.id,
        name: staffUsers.name,
        role: staffUsers.role,
        active: staffUsers.active,
        lockedUntil: staffUsers.lockedUntil,
      })
      .from(staffUsers)
      .orderBy(asc(staffUsers.name));
    const now = Date.now();
    return NextResponse.json({
      team: team.map(({ lockedUntil, ...m }) => ({ ...m, locked: lockedUntil > now })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

const createSchema = z.object({
  name: z.string().trim().min(2).max(60),
  pin: z.string().regex(/^\d{6}$/, "PIN must be 6 digits"),
  role: z.enum(["manager", "driver"]),
});

export async function POST(req: NextRequest) {
  try {
    await requireStaffManager();
    const body = createSchema.parse(await req.json());
    const db = await getDb();
    const [existing] = await db
      .select({ id: staffUsers.id })
      .from(staffUsers)
      .where(eq(staffUsers.nameKey, body.name.toLowerCase()))
      .limit(1);
    if (existing) return jsonError("Someone with that name already exists", 409);
    await db.insert(staffUsers).values({
      name: body.name,
      nameKey: body.name.toLowerCase(),
      role: body.role,
      pinHash: await hashPassword(body.pin),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
