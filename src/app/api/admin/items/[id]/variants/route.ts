import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db/client";
import { itemVariants } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { handleApiError } from "@/lib/api";

const schema = z.object({
  sizeLabel: z.string().trim().min(1).max(30),
  price: z.number().int().min(0),
  isDefault: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = schema.parse(await req.json());
    const db = await getDb();
    const [variant] = await db
      .insert(itemVariants)
      .values({ ...body, itemId: id })
      .returning();
    return NextResponse.json({ variant });
  } catch (err) {
    return handleApiError(err);
  }
}
