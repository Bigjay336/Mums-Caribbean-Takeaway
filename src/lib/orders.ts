import { eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import {
  items,
  itemVariants,
  itemModifiers,
  orders,
  orderItems,
  customers,
  loyaltyTransactions,
} from "@/db/schema";
import { PickupLocation } from "@/lib/cart-types";
import {
  POINTS_BLOCK,
  POINTS_BLOCK_VALUE_PENCE,
  MIN_ORDER_FOR_REDEMPTION_PENCE,
} from "@/lib/loyalty";

export type CheckoutLineInput = {
  itemId: string;
  variantId: string | null;
  modifierIds: string[];
  quantity: number;
};

export type PricedLine = {
  itemId: string;
  itemName: string;
  variantId: string | null;
  variantLabel: string | null;
  modifiers: { group: string; label: string; priceDelta: number }[];
  unitPrice: number;
  quantity: number;
  linePrice: number;
};

/**
 * Recomputes cart pricing straight from the DB — the client's own price
 * numbers are never trusted for the charge amount.
 */
export async function priceCheckoutLines(
  lines: CheckoutLineInput[]
): Promise<PricedLine[]> {
  if (lines.length === 0) throw new Error("Cart is empty");
  const db = await getDb();

  const itemIds = [...new Set(lines.map((l) => l.itemId))];
  const dbItems = await db.select().from(items).where(inArray(items.id, itemIds));
  const itemById = new Map(dbItems.map((i) => [i.id, i]));

  const variantIds = [...new Set(lines.map((l) => l.variantId).filter((v): v is string => !!v))];
  const dbVariants = variantIds.length
    ? await db.select().from(itemVariants).where(inArray(itemVariants.id, variantIds))
    : [];
  const variantById = new Map(dbVariants.map((v) => [v.id, v]));

  const modifierIds = [...new Set(lines.flatMap((l) => l.modifierIds))];
  const dbModifiers = modifierIds.length
    ? await db.select().from(itemModifiers).where(inArray(itemModifiers.id, modifierIds))
    : [];
  const modifierById = new Map(dbModifiers.map((m) => [m.id, m]));

  return lines.map((line) => {
    const item = itemById.get(line.itemId);
    if (!item || !item.active) throw new Error(`Item unavailable: ${line.itemId}`);
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 50) {
      throw new Error(`Invalid quantity for ${item.name}`);
    }

    let unitPrice = item.basePrice;
    let variantLabel: string | null = null;
    if (line.variantId) {
      const variant = variantById.get(line.variantId);
      if (!variant || variant.itemId !== item.id) {
        throw new Error(`Invalid size selection for ${item.name}`);
      }
      unitPrice = variant.price;
      variantLabel = variant.sizeLabel;
    }

    const modifiers = line.modifierIds.map((id) => {
      const mod = modifierById.get(id);
      if (!mod || mod.itemId !== item.id) {
        throw new Error(`Invalid option selected for ${item.name}`);
      }
      return { group: mod.modifierGroup, label: mod.optionLabel, priceDelta: mod.priceDelta };
    });
    unitPrice += modifiers.reduce((sum, m) => sum + m.priceDelta, 0);

    return {
      itemId: item.id,
      itemName: item.name,
      variantId: line.variantId,
      variantLabel,
      modifiers,
      unitPrice,
      quantity: line.quantity,
      linePrice: unitPrice * line.quantity,
    };
  });
}

export type DraftOrderInput = {
  pickupLocation: PickupLocation;
  customerId: string | null;
  guestName: string | null;
  guestEmail: string | null;
  guestPhone: string | null;
  pointsToRedeem: number;
  notes: string | null;
};

export async function createDraftOrder(lines: PricedLine[], input: DraftOrderInput) {
  const db = await getDb();
  const subtotal = lines.reduce((sum, l) => sum + l.linePrice, 0);

  let discountAmount = 0;
  if (input.pointsToRedeem > 0) {
    if (!input.customerId) throw new Error("Sign in to redeem loyalty points");
    if (input.pointsToRedeem % POINTS_BLOCK !== 0) {
      throw new Error("Points can only be redeemed in blocks of 100");
    }
    if (subtotal < MIN_ORDER_FOR_REDEMPTION_PENCE) {
      throw new Error("Loyalty points can only be redeemed on orders of £15 or more");
    }
    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, input.customerId))
      .limit(1);
    if (!customer || customer.pointsBalance < input.pointsToRedeem) {
      throw new Error("Not enough points for that redemption");
    }
    discountAmount = (input.pointsToRedeem / POINTS_BLOCK) * POINTS_BLOCK_VALUE_PENCE;
    if (discountAmount > subtotal) {
      throw new Error("Redemption amount exceeds order subtotal");
    }
  }

  const total = subtotal - discountAmount;

  const [order] = await db
    .insert(orders)
    .values({
      customerId: input.customerId,
      guestName: input.guestName,
      guestEmail: input.guestEmail,
      guestPhone: input.guestPhone,
      subtotal,
      discountAmount,
      total,
      status: "awaiting_payment",
      pickupLocation: input.pickupLocation,
      pointsRedeemed: input.pointsToRedeem,
      notes: input.notes,
    })
    .returning();

  await db.insert(orderItems).values(
    lines.map((l) => ({
      orderId: order.id,
      itemId: l.itemId,
      itemName: l.itemName,
      variantId: l.variantId,
      variantLabel: l.variantLabel,
      modifiersJson: JSON.stringify(l.modifiers),
      quantity: l.quantity,
      linePrice: l.linePrice,
    }))
  );

  return order;
}

/**
 * Idempotently marks an order as paid: deducts any redeemed points and
 * flips status from awaiting_payment -> pending. Safe to call from both the
 * Stripe webhook and the order success page (in case the webhook is slow
 * or, in local dev, not configured at all).
 */
export async function confirmOrderPaid(orderId: string, paymentIntentId: string | null) {
  const db = await getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) return null;
  if (order.status !== "awaiting_payment") return order; // already confirmed

  if (order.pointsRedeemed > 0 && order.customerId) {
    await db
      .update(customers)
      .set({ pointsBalance: sqlDecrement(order.pointsRedeemed) })
      .where(eq(customers.id, order.customerId));
    await db.insert(loyaltyTransactions).values({
      customerId: order.customerId,
      orderId: order.id,
      pointsChange: -order.pointsRedeemed,
      reason: "redeem",
    });
  }

  const [updated] = await db
    .update(orders)
    .set({
      status: "pending",
      stripePaymentIntent: paymentIntentId,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(orders.id, orderId))
    .returning();

  return updated;
}

export const ORDER_STATUSES = ["pending", "preparing", "ready", "collected", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  const db = await getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) throw new Error("Order not found");
  if (order.status === "awaiting_payment") {
    throw new Error("Order has not been paid for yet");
  }

  let pointsEarned = order.pointsEarned;
  if (status === "collected" && order.status !== "collected" && order.customerId && order.pointsEarned === 0) {
    pointsEarned = Math.floor(order.total / 100);
    if (pointsEarned > 0) {
      await getDbAndCredit(order.customerId, order.id, pointsEarned);
    }
  }

  const [updated] = await db
    .update(orders)
    .set({ status, pointsEarned, updatedAt: new Date().toISOString() })
    .where(eq(orders.id, orderId))
    .returning();
  return updated;
}

async function getDbAndCredit(customerId: string, orderId: string, points: number) {
  const db = await getDb();
  await db
    .update(customers)
    .set({ pointsBalance: sqlIncrement(points) })
    .where(eq(customers.id, customerId));
  await db.insert(loyaltyTransactions).values({
    customerId,
    orderId,
    pointsChange: points,
    reason: "earn",
  });
}

// Small helpers so balance updates are atomic relative to the row's current
// value rather than a stale read-then-write.
function sqlIncrement(n: number) {
  return sql`${customers.pointsBalance} + ${n}`;
}
function sqlDecrement(n: number) {
  return sql`${customers.pointsBalance} - ${n}`;
}
