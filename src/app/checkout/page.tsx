"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/components/cart-context";
import { useSession } from "@/lib/use-session";
import { formatPence } from "@/lib/money";
import { MIN_ORDER_FOR_REDEMPTION_PENCE, POINTS_BLOCK, POINTS_BLOCK_VALUE_PENCE } from "@/lib/loyalty";

export default function CheckoutPage() {
  const { lines, pickupLocation, subtotal, clearCart } = useCart();
  const { user, loading: userLoading } = useSession();
  const router = useRouter();

  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [pointsBlocks, setPointsBlocks] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (lines.length === 0 || !pickupLocation) router.replace("/cart");
  }, [lines.length, pickupLocation, router]);

  const canRedeem =
    user?.type === "customer" &&
    user.pointsBalance >= POINTS_BLOCK &&
    subtotal >= MIN_ORDER_FOR_REDEMPTION_PENCE;

  const maxBlocks = useMemo(() => {
    if (!canRedeem || user?.type !== "customer") return 0;
    const byBalance = Math.floor(user.pointsBalance / POINTS_BLOCK);
    const bySubtotal = Math.floor(subtotal / POINTS_BLOCK_VALUE_PENCE);
    return Math.max(0, Math.min(byBalance, bySubtotal));
  }, [canRedeem, user, subtotal]);

  const discount = pointsBlocks * POINTS_BLOCK_VALUE_PENCE;
  const total = subtotal - discount;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: lines.map((l) => ({
            itemId: l.itemId,
            variantId: l.variantId,
            modifierIds: l.modifiers.map((m) => m.id),
            quantity: l.quantity,
          })),
          pickupLocation,
          pointsToRedeem: pointsBlocks * POINTS_BLOCK,
          guestName: user ? undefined : guestName,
          guestEmail: user ? undefined : guestEmail,
          guestPhone: user ? undefined : guestPhone,
          notes: notes || undefined,
        }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? "Checkout failed");
      clearCart();
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setSubmitting(false);
    }
  }

  if (lines.length === 0 || !pickupLocation) return null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-ink">Checkout</h1>
      <p className="mt-1 text-sm text-ink/60">
        Pickup from <strong>{pickupLocation}</strong>.{" "}
        <Link href="/cart" className="underline underline-offset-4">
          Change
        </Link>
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {!userLoading && !user && (
          <div className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-sm font-bold uppercase tracking-wide text-ink/60">
              Your details
            </h2>
            <p className="mt-1 text-xs text-ink/50">
              <Link href="/account/login" className="underline underline-offset-4">
                Sign in
              </Link>{" "}
              to earn and redeem loyalty points, or continue as a guest.
            </p>
            <div className="mt-3 space-y-3">
              <input
                required
                placeholder="Full name"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm"
              />
              <input
                placeholder="Phone (optional)"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {user?.type === "customer" && (
          <div className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-sm font-bold uppercase tracking-wide text-ink/60">
              Mum&rsquo;s Rewards
            </h2>
            <p className="mt-1 text-sm text-ink/70">
              You have <strong>{user.pointsBalance} points</strong>.
            </p>
            {canRedeem ? (
              <div className="mt-3 flex items-center gap-3">
                <div className="flex items-center gap-2 rounded-full border border-ink/15 px-1">
                  <button
                    type="button"
                    onClick={() => setPointsBlocks((b) => Math.max(0, b - 1))}
                    className="h-7 w-7 rounded-full text-lg font-bold text-ink/60 hover:bg-ink/5"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm font-semibold">{pointsBlocks}</span>
                  <button
                    type="button"
                    onClick={() => setPointsBlocks((b) => Math.min(maxBlocks, b + 1))}
                    className="h-7 w-7 rounded-full text-lg font-bold text-ink/60 hover:bg-ink/5"
                  >
                    +
                  </button>
                </div>
                <span className="text-sm text-ink/70">
                  × 100 pts = {formatPence(discount)} off
                </span>
              </div>
            ) : (
              <p className="mt-2 text-xs text-ink/50">
                Redeem 100 points for £5 off on orders of{" "}
                {formatPence(MIN_ORDER_FOR_REDEMPTION_PENCE)}+.
              </p>
            )}
          </div>
        )}

        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <h2 className="font-display text-sm font-bold uppercase tracking-wide text-ink/60">
            Order notes (optional)
          </h2>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Allergies, collection time, anything else we should know..."
            rows={3}
            className="mt-2 w-full rounded-lg border border-ink/15 px-3 py-2 text-sm"
          />
        </div>

        <div className="rounded-2xl border border-ink/10 bg-white p-5 text-sm">
          <div className="flex justify-between py-1">
            <span className="text-ink/60">Subtotal</span>
            <span>{formatPence(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between py-1 text-jerk-red">
              <span>Loyalty discount</span>
              <span>−{formatPence(discount)}</span>
            </div>
          )}
          <div className="mt-2 flex justify-between border-t border-ink/10 pt-2 font-display text-lg font-bold text-ink">
            <span>Total</span>
            <span>{formatPence(total)}</span>
          </div>
        </div>

        {error && (
          <p className="rounded-lg bg-jerk-red/10 px-4 py-2 text-sm text-jerk-red-dark">{error}</p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-jerk-red py-3.5 text-center text-sm font-bold uppercase tracking-wide text-cream shadow-sm transition hover:bg-jerk-red-dark disabled:opacity-50"
        >
          {submitting ? "Redirecting to payment…" : "Pay with card"}
        </button>
      </form>
    </div>
  );
}
