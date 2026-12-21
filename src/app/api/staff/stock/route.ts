import { NextRequest, NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { getDb } from "@/db/client";
import { stockItems } from "@/db/schema";
import { requireStaff, requireStaffManager } from "@/lib/session";
import { handleApiError } from "@/lib/api";
import { itemFields, logActivity, recentActivity, statusFor } from "@/lib/stock";

export const dynamic = "force-dynamic";

// Everything the staff screen needs in one call (the screen polls this).
export async function GET() {
  try {
    const me = await requireStaff();
    const db = await getDb();
    const items = await db.select().from(stockItems).orderBy(asc(stockItems.name));
    const activity = await recentActivity();
    return NextResponse.json({ me: { name: me.name, role: me.role }, items, activity });
  } catch (err) {
    return handleApiError(err);
  }
}

// Add an item (managers only).
export async function POST(req: NextRequest) {
  try {
    const me = await requireStaffManager();
    const body = itemFields.parse(await req.json());
    const status = statusFor(body.stock, body.lowAt);
    const db = await getDb();
    const [item] = await db
      .insert(stockItems)
      .values({
        ...body,
        status,
        qtyNeeded: status === "ok" ? 0 : body.reorderQty || 1,
        updatedAt: Date.now(),
        updatedBy: me.name,
      })
      .returning();
    await logActivity("added", item, `${item.name} added`, me.name);
    return NextResponse.json({ item });
  } catch (err) {
    return handleApiError(err);
  }
}
