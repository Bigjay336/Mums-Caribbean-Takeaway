import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { stockItems } from "@/db/schema";
import { requireStaff, requireStaffManager } from "@/lib/session";
import { handleApiError, jsonError } from "@/lib/api";
import { itemFields, logActivity, statusFor } from "@/lib/stock";

const action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("out") }),
  z.object({ action: z.literal("low") }),
  z.object({ action: z.literal("restock"), qty: z.number().min(0).max(1_000_000) }),
  z.object({ action: z.literal("blocked"), note: z.string().trim().max(300).default("") }),
  z.object({ action: z.literal("edit"), fields: itemFields }),
]);

// Out / low / restocked / couldn't-get: any signed-in staff member.
// Editing an item's details: managers only.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = action.parse(await req.json());
    const me = body.action === "edit" ? await requireStaffManager() : await requireStaff();
    const db = await getDb();
    const [item] = await db.select().from(stockItems).where(eq(stockItems.id, id)).limit(1);
    if (!item) return jsonError("Item not found", 404);

    const stamp = { updatedAt: Date.now(), updatedBy: me.name };
    const want = item.reorderQty || item.qtyNeeded || 1;

    if (body.action === "out") {
      await db.update(stockItems).set({ status: "out", stock: 0, qtyNeeded: want, note: "", ...stamp }).where(eq(stockItems.id, id));
      await logActivity("out", item, `${item.name} has run out`, me.name);
    } else if (body.action === "low") {
      await db.update(stockItems).set({ status: "low", qtyNeeded: want, ...stamp }).where(eq(stockItems.id, id));
      await logActivity("low", item, `${item.name} is running low`, me.name);
    } else if (body.action === "restock") {
      await db
        .update(stockItems)
        .set({ status: "ok", stock: item.stock + body.qty, qtyNeeded: 0, note: "", ...stamp })
        .where(eq(stockItems.id, id));
      await logActivity(
        "restocked",
        item,
        `${item.name} restocked (+${body.qty}${item.unit ? " " + item.unit : ""})`,
        me.name
      );
    } else if (body.action === "blocked") {
      const note = body.note || "Could not get this";
      await db.update(stockItems).set({ note, ...stamp }).where(eq(stockItems.id, id));
      await logActivity("blocked", item, `Couldn't get ${item.name}${body.note ? ": " + body.note : ""}`, me.name);
    } else {
      const f = body.fields;
      const status = statusFor(f.stock, f.lowAt);
      await db
        .update(stockItems)
        .set({ ...f, status, qtyNeeded: status === "ok" ? 0 : item.qtyNeeded || f.reorderQty || 1, ...stamp })
        .where(eq(stockItems.id, id));
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireStaffManager();
    const { id } = await params;
    const db = await getDb();
    await db.delete(stockItems).where(eq(stockItems.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
