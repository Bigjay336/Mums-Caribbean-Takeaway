import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db/client";
import { items } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { handleApiError } from "@/lib/api";

const schema = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(1).max(150),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers and hyphens"),
  description: z.string().trim().max(500).optional(),
  basePrice: z.number().int().min(0).default(0),
  hasVariants: z.boolean().default(false),
  photoUrl: z.string().trim().min(1).optional(),
  allergenTags: z.array(z.string()).default([]),
  sortOrder: z.number().int().default(0),
});

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = schema.parse(await req.json());
    const db = await getDb();
    const [item] = await db
      .insert(items)
      .values({ ...body, allergenTags: JSON.stringify(body.allergenTags) })
      .returning();
    return NextResponse.json({ item });
  } catch (err) {
    return handleApiError(err);
  }
}
