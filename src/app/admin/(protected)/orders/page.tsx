"use client";

import { useEffect, useState } from "react";
import { formatPence } from "@/lib/money";

type AdminOrder = {
  id: string;
  status: string;
  pickupLocation: string;
  subtotal: number;
  discountAmount: number;
  total: number;
  guestName: string | null;
  guestEmail: string | null;
  customerId: string | null;
  createdAt: string;
  pointsEarned: number;
};

const STATUS_FLOW = ["pending", "preparing", "ready", "collected"] as const;

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-gold/20 text-gold",
  preparing: "bg-mango/20 text-mango",
  ready: "bg-jerk-red/15 text-jerk-red",
  collected: "bg-ink/10 text-ink/50",
  cancelled: "bg-ink/10 text-ink/40 line-through",
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [filter, setFilter] = useState<string>("active");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/orders");
    const data = (await res.json()) as { orders?: AdminOrder[]; error?: string };
    if (!res.ok) {
      setError(data.error ?? "Failed to load orders");
      return;
    }
    setOrders(data.orders ?? []);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch-on-mount
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, []);

  async function setStatus(id: string, status: string) {
    setOrders((prev) => prev?.map((o) => (o.id === id ? { ...o, status } : o)) ?? prev);
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) load(); // revert to server truth on failure
  }

  const visible = (orders ?? []).filter((o) =>
    filter === "active" ? !["collected", "cancelled"].includes(o.status) : true
  );

  return (
    <div className="p-6 sm:p-8">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-ink">Orders</h1>
        <div className="flex gap-2 text-sm">
          <button
            onClick={() => setFilter("active")}
            className={`rounded-full px-3 py-1.5 font-semibold ${
              filter === "active" ? "bg-ink text-cream" : "bg-ink/5 text-ink/60"
            }`}
          >
            Active
          </button>
          <button
            onClick={() => setFilter("all")}
            className={`rounded-full px-3 py-1.5 font-semibold ${
              filter === "all" ? "bg-ink text-cream" : "bg-ink/5 text-ink/60"
            }`}
          >
            All
          </button>
        </div>
      </div>

      {error && <p className="mt-4 text-sm text-jerk-red-dark">{error}</p>}

      <div className="mt-6 overflow-x-auto rounded-2xl border border-ink/10 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/50">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Pickup</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/5">
            {visible.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3 font-mono text-xs text-ink/60">
                  {o.id.slice(0, 8)}
                  <div className="text-[10px] text-ink/40">
                    {new Date(o.createdAt).toLocaleString("en-GB")}
                  </div>
                </td>
                <td className="px-4 py-3">{o.guestName ?? (o.customerId ? "Account holder" : "—")}</td>
                <td className="px-4 py-3">{o.pickupLocation}</td>
                <td className="px-4 py-3 font-semibold">{formatPence(o.total)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase ${
                      STATUS_STYLES[o.status] ?? ""
                    }`}
                  >
                    {o.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {STATUS_FLOW.includes(o.status as (typeof STATUS_FLOW)[number]) && (
                    <select
                      value={o.status}
                      onChange={(e) => setStatus(o.id, e.target.value)}
                      className="rounded-lg border border-ink/15 px-2 py-1 text-xs"
                    >
                      {STATUS_FLOW.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  )}
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-ink/40">
                  {orders === null ? "Loading…" : "No orders here."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
