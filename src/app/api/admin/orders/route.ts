import { NextResponse } from "next/server";
import { desc, ne } from "drizzle-orm";
import { getDb } from "@/db/client";
import { orders } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    await requireAdmin();
    const db = await getDb();
    const list = await db
      .select()
      .from(orders)
      .where(ne(orders.status, "awaiting_payment"))
      .orderBy(desc(orders.createdAt));
    return NextResponse.json({ orders: list });
  } catch (err) {
    return handleApiError(err);
  }
}
