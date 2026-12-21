import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { orders } from "@/db/schema";
import { getStripe, getSiteUrl } from "@/lib/stripe";
import { getSessionUser } from "@/lib/session";
import { priceCheckoutLines, createDraftOrder } from "@/lib/orders";
import { jsonError, handleApiError } from "@/lib/api";

const schema = z.object({
  lines: z
    .array(
      z.object({
        itemId: z.string(),
        variantId: z.string().nullable(),
        modifierIds: z.array(z.string()),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1),
  pickupLocation: z.enum(["Harlesden", "Harrow Road"]),
  pointsToRedeem: z.number().int().min(0).default(0),
  guestName: z.string().trim().min(1).max(100).optional(),
  guestEmail: z.string().trim().toLowerCase().email().optional(),
  guestPhone: z.string().trim().max(30).optional(),
  notes: z.string().trim().max(500).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = schema.parse(await req.json());
    const user = await getSessionUser();
    const customerId = user?.type === "customer" ? user.id : null;

    if (!customerId && (!body.guestName || !body.guestEmail)) {
      return jsonError("Name and email are required for guest checkout", 400);
    }

    const pricedLines = await priceCheckoutLines(body.lines);

    const order = await createDraftOrder(pricedLines, {
      pickupLocation: body.pickupLocation,
      customerId,
      guestName: body.guestName ?? null,
      guestEmail: body.guestEmail ?? null,
      guestPhone: body.guestPhone ?? null,
      pointsToRedeem: body.pointsToRedeem,
      notes: body.notes ?? null,
    });

    const stripe = await getStripe();
    const siteUrl = await getSiteUrl();

    const lineItems = pricedLines.map((l) => ({
      price_data: {
        currency: "gbp",
        product_data: {
          name: l.variantLabel ? `${l.itemName} (${l.variantLabel})` : l.itemName,
          description: l.modifiers.length
            ? l.modifiers.map((m) => `${m.group}: ${m.label}`).join(", ")
            : undefined,
        },
        unit_amount: l.unitPrice,
      },
      quantity: l.quantity,
    }));

    let discounts: { coupon: string }[] | undefined;
    if (order.discountAmount > 0) {
      const coupon = await stripe.coupons.create({
        amount_off: order.discountAmount,
        currency: "gbp",
        duration: "once",
        name: `Loyalty points redemption (${order.pointsRedeemed} pts)`,
      });
      discounts = [{ coupon: coupon.id }];
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      discounts,
      customer_email: body.guestEmail ?? (user && "email" in user ? user.email : undefined),
      success_url: `${siteUrl}/orders/${order.id}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/checkout?cancelled=1`,
      metadata: { orderId: order.id },
    });

    const db = await getDb();
    await db
      .update(orders)
      .set({ stripeSessionId: session.id })
      .where(eq(orders.id, order.id));

    return NextResponse.json({ url: session.url, orderId: order.id });
  } catch (err) {
    return handleApiError(err);
  }
}
