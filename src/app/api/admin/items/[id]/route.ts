import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import { items } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { handleApiError } from "@/lib/api";

const schema = z.object({
  categoryId: z.string().min(1).optional(),
  name: z.string().trim().min(1).max(150).optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().trim().max(500).nullable().optional(),
  basePrice: z.number().int().min(0).optional(),
  hasVariants: z.boolean().optional(),
  active: z.boolean().optional(),
  photoUrl: z.string().trim().min(1).nullable().optional(),
  allergenTags: z.array(z.string()).optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = schema.parse(await req.json());
    const { allergenTags, ...rest } = body;
    const db = await getDb();
    const [item] = await db
      .update(items)
      .set({
        ...rest,
        ...(allergenTags ? { allergenTags: JSON.stringify(allergenTags) } : {}),
      })
      .where(eq(items.id, id))
      .returning();
    return NextResponse.json({ item });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const db = await getDb();
    await db.delete(items).where(eq(items.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
