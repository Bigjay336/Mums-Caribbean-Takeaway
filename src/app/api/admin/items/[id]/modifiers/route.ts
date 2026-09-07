import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db/client";
import { itemModifiers } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { handleApiError } from "@/lib/api";

const schema = z.object({
  modifierGroup: z.string().trim().min(1).max(60),
  optionLabel: z.string().trim().min(1).max(60),
  priceDelta: z.number().int().default(0),
  required: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = schema.parse(await req.json());
    const db = await getDb();
    const [modifier] = await db
      .insert(itemModifiers)
      .values({ ...body, itemId: id })
      .returning();
    return NextResponse.json({ modifier });
  } catch (err) {
    return handleApiError(err);
  }
}
