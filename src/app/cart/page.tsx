"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart-context";
import { formatPence } from "@/lib/money";
import { PICKUP_LOCATIONS } from "@/lib/cart-types";

export default function CartPage() {
  const { lines, updateQuantity, removeLine, subtotal, pickupLocation, setPickupLocation } =
    useCart();
  const router = useRouter();

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-3xl font-bold text-ink">Your cart is empty</h1>
        <p className="mt-2 text-ink/60">Add something delicious from the menu.</p>
        <Link
          href="/menu"
          className="mt-6 inline-block rounded-full bg-jerk-red px-6 py-3 text-sm font-bold text-cream hover:bg-jerk-red-dark"
        >
          Browse the menu
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-ink">Your cart</h1>

      <ul className="mt-6 divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-white">
        {lines.map((line) => (
          <li key={line.key} className="flex items-start gap-4 p-4">
            <div className="flex-1">
              <div className="font-display font-bold text-ink">
                {line.itemName}
                {line.variantLabel && (
                  <span className="ml-1 text-sm font-normal text-ink/50">
                    ({line.variantLabel})
                  </span>
                )}
              </div>
              {line.modifiers.length > 0 && (
                <div className="mt-0.5 text-xs text-ink/50">
                  {line.modifiers.map((m) => m.label).join(", ")}
                </div>
              )}
              <div className="mt-2 flex items-center gap-2">
                <div className="flex items-center gap-2 rounded-full border border-ink/15 px-1">
                  <button
                    onClick={() => updateQuantity(line.key, line.quantity - 1)}
                    className="h-6 w-6 rounded-full text-sm font-bold text-ink/60 hover:bg-ink/5"
                  >
                    −
                  </button>
                  <span className="w-4 text-center text-sm font-semibold">{line.quantity}</span>
                  <button
                    onClick={() => updateQuantity(line.key, line.quantity + 1)}
                    className="h-6 w-6 rounded-full text-sm font-bold text-ink/60 hover:bg-ink/5"
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => removeLine(line.key)}
                  className="text-xs font-semibold text-jerk-red hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
            <div className="font-bold text-ink">
              {formatPence(line.unitPrice * line.quantity)}
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6 rounded-2xl border border-ink/10 bg-white p-5">
        <h2 className="font-display text-sm font-bold uppercase tracking-wide text-ink/60">
          Pickup location
        </h2>
        <div className="mt-3 flex gap-3">
          {PICKUP_LOCATIONS.map((loc) => (
            <button
              key={loc.value}
              onClick={() => setPickupLocation(loc.value)}
              className={`flex-1 rounded-xl border-2 p-3 text-left transition ${
                pickupLocation === loc.value
                  ? "border-jerk-red bg-jerk-red/5"
                  : "border-ink/10 hover:border-ink/20"
              }`}
            >
              <div className="font-bold text-ink">{loc.value}</div>
              <div className="text-xs text-ink/50">{loc.address}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between rounded-2xl border border-ink/10 bg-white p-5">
        <span className="font-display text-lg font-bold text-ink">Subtotal</span>
        <span className="font-display text-lg font-bold text-ink">{formatPence(subtotal)}</span>
      </div>

      <button
        disabled={!pickupLocation}
        onClick={() => router.push("/checkout")}
        className="mt-6 w-full rounded-full bg-jerk-red py-3.5 text-center text-sm font-bold uppercase tracking-wide text-cream shadow-sm transition hover:bg-jerk-red-dark disabled:cursor-not-allowed disabled:opacity-40"
      >
        {pickupLocation ? "Continue to checkout" : "Choose a pickup location to continue"}
      </button>
    </div>
  );
}

