import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import { orderItems } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { ORDER_STATUSES, updateOrderStatus } from "@/lib/orders";
import { handleApiError, jsonError } from "@/lib/api";

const schema = z.object({ status: z.enum(ORDER_STATUSES) });

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = schema.parse(await req.json());
    const updated = await updateOrderStatus(id, body.status);
    return NextResponse.json({ order: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const db = await getDb();
    const lineItems = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
    if (lineItems.length === 0) return jsonError("Order not found", 404);
    return NextResponse.json({ items: lineItems });
  } catch (err) {
    return handleApiError(err);
  }
}
