import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { orders, orderItems } from "@/db/schema";
import { confirmOrderPaid } from "@/lib/orders";
import { formatPence } from "@/lib/money";
import { getStripe } from "@/lib/stripe";

export const dynamic = "force-dynamic";

const STATUS_COPY: Record<string, { label: string; blurb: string }> = {
  awaiting_payment: { label: "Awaiting payment", blurb: "We're confirming your payment." },
  pending: { label: "Order received", blurb: "We've got your order and will start preparing it soon." },
  preparing: { label: "Preparing", blurb: "Your food is being freshly prepared." },
  ready: { label: "Ready for pickup", blurb: "Come on down — it's ready!" },
  collected: { label: "Collected", blurb: "Enjoy your meal!" },
  cancelled: { label: "Cancelled", blurb: "This order was cancelled." },
};

export default async function OrderStatusPage({
  params,
  searchParams,
}: PageProps<"/orders/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const sessionId = typeof sp.session_id === "string" ? sp.session_id : null;

  const db = await getDb();
  let [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) notFound();

  // Fallback reconciliation in case the Stripe webhook hasn't landed yet
  // (e.g. local dev without `stripe listen`, or webhook delivery lag).
  if (order.status === "awaiting_payment" && sessionId && sessionId === order.stripeSessionId) {
    const stripe = await getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status === "paid") {
      const paymentIntent =
        typeof session.payment_intent === "string" ? session.payment_intent : null;
      const updated = await confirmOrderPaid(order.id, paymentIntent);
      if (updated) order = updated;
    }
  }

  const lineItems = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  const status = STATUS_COPY[order.status] ?? STATUS_COPY.pending;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-widest text-jerk-red">
        Order #{order.id.slice(0, 8)}
      </p>
      <h1 className="mt-1 font-display text-3xl font-bold text-ink">{status.label}</h1>
      <p className="mt-2 text-ink/60">{status.blurb}</p>

      <div className="mt-4 flex gap-2">
        {(["pending", "preparing", "ready", "collected"] as const).map((s, i) => {
          const statusOrder = ["pending", "preparing", "ready", "collected"];
          const active = statusOrder.indexOf(order.status) >= i;
          return (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full ${active ? "bg-jerk-red" : "bg-ink/10"}`}
            />
          );
        })}
      </div>

      <div className="mt-8 rounded-2xl border border-ink/10 bg-white p-5">
        <h2 className="font-display text-sm font-bold uppercase tracking-wide text-ink/60">
          Pickup from {order.pickupLocation}
        </h2>

        <ul className="mt-4 divide-y divide-ink/10">
          {lineItems.map((li) => (
            <li key={li.id} className="flex justify-between gap-4 py-2 text-sm">
              <div>
                <div className="font-semibold text-ink">
                  {li.quantity}× {li.itemName}
                  {li.variantLabel && <span className="text-ink/50"> ({li.variantLabel})</span>}
                </div>
                {li.modifiersJson && li.modifiersJson !== "[]" && (
                  <div className="text-xs text-ink/50">
                    {(JSON.parse(li.modifiersJson) as { label: string }[])
                      .map((m) => m.label)
                      .join(", ")}
                  </div>
                )}
              </div>
              <div className="shrink-0 font-semibold text-ink">{formatPence(li.linePrice)}</div>
            </li>
          ))}
        </ul>

        <div className="mt-4 space-y-1 border-t border-ink/10 pt-4 text-sm">
          <div className="flex justify-between text-ink/60">
            <span>Subtotal</span>
            <span>{formatPence(order.subtotal)}</span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-jerk-red">
              <span>Loyalty discount</span>
              <span>−{formatPence(order.discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between font-display text-lg font-bold text-ink">
            <span>Total</span>
            <span>{formatPence(order.total)}</span>
          </div>
        </div>
      </div>

      {order.pointsEarned > 0 && (
        <p className="mt-4 text-sm text-ink/60">
          You earned <strong>{order.pointsEarned} points</strong> on this order.
        </p>
      )}
    </div>
  );
}
