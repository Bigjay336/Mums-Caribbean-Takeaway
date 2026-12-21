import { desc } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import { stockActivity } from "@/db/schema";

export type StockType = "out" | "low" | "restocked" | "blocked" | "added";

// Status follows the numbers: out at 0, low at or below the "low" level.
export function statusFor(stock: number, lowAt: number): "ok" | "low" | "out" {
  if (stock <= 0) return "out";
  if (stock <= lowAt) return "low";
  return "ok";
}

export async function logActivity(
  type: StockType,
  item: { id: string; name: string },
  text: string,
  byName: string
) {
  const db = await getDb();
  await db.insert(stockActivity).values({
    type,
    itemId: item.id,
    itemName: item.name,
    text,
    byName,
    at: Date.now(),
  });
}

export async function recentActivity(limit = 40) {
  const db = await getDb();
  return db.select().from(stockActivity).orderBy(desc(stockActivity.at)).limit(limit);
}

// Fields a manager can set on an item.
export const itemFields = z.object({
  name: z.string().trim().min(1).max(150),
  detail: z.string().trim().max(300).default(""),
  location: z.string().trim().max(100).default(""),
  address: z.string().trim().max(300).default(""),
  aisle: z.string().trim().max(30).default(""),
  unit: z.string().trim().max(30).default(""),
  stock: z.number().min(0).max(1_000_000).default(0),
  lowAt: z.number().min(0).max(1_000_000).default(1),
  reorderQty: z.number().min(0).max(1_000_000).default(1),
});

