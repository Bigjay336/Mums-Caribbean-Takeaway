import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import { itemModifiers } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { handleApiError } from "@/lib/api";

const schema = z.object({
  modifierGroup: z.string().trim().min(1).max(60).optional(),
  optionLabel: z.string().trim().min(1).max(60).optional(),
  priceDelta: z.number().int().optional(),
  required: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = schema.parse(await req.json());
    const db = await getDb();
    const [modifier] = await db
      .update(itemModifiers)
      .set(body)
      .where(eq(itemModifiers.id, id))
      .returning();
    return NextResponse.json({ modifier });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const db = await getDb();
    await db.delete(itemModifiers).where(eq(itemModifiers.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
