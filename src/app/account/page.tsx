import { redirect } from "next/navigation";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/session";
import { getDb } from "@/db/client";
import { orders, loyaltyTransactions } from "@/db/schema";
import { formatPence } from "@/lib/money";
import { POINTS_BLOCK, POINTS_BLOCK_VALUE_PENCE, MIN_ORDER_FOR_REDEMPTION_PENCE } from "@/lib/loyalty";
import { AccountLogoutButton } from "@/components/account-logout-button";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user || user.type !== "customer") redirect("/account/login");

  const db = await getDb();
  const [orderHistory, pointsHistory] = await Promise.all([
    db
      .select()
      .from(orders)
      .where(eq(orders.customerId, user.id))
      .orderBy(desc(orders.createdAt))
      .limit(20),
    db
      .select()
      .from(loyaltyTransactions)
      .where(eq(loyaltyTransactions.customerId, user.id))
      .orderBy(desc(loyaltyTransactions.createdAt))
      .limit(20),
  ]);

  const redeemableBlocks = Math.floor(user.pointsBalance / POINTS_BLOCK);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">Hi, {user.name.split(" ")[0]}</h1>
          <p className="text-sm text-ink/60">{user.email}</p>
        </div>
        <AccountLogoutButton />
      </div>

      <div className="mt-6 rounded-2xl bg-ink p-6 text-cream">
        <p className="text-xs font-bold uppercase tracking-widest text-gold">Mum&rsquo;s Rewards</p>
        <p className="mt-2 font-display text-4xl font-bold">{user.pointsBalance} pts</p>
        <p className="mt-1 text-sm text-cream/70">
          {redeemableBlocks > 0
            ? `Worth ${formatPence(redeemableBlocks * POINTS_BLOCK_VALUE_PENCE)} off your next order of ${formatPence(MIN_ORDER_FOR_REDEMPTION_PENCE)}+.`
            : `Earn ${POINTS_BLOCK} points to unlock ${formatPence(POINTS_BLOCK_VALUE_PENCE)} off.`}
        </p>
      </div>

      <section className="mt-8">
        <h2 className="font-display text-lg font-bold text-ink">Order history</h2>
        {orderHistory.length === 0 ? (
          <p className="mt-2 text-sm text-ink/50">
            No orders yet.{" "}
            <Link href="/menu" className="underline underline-offset-4">
              Browse the menu
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-white">
            {orderHistory.map((o) => (
              <li key={o.id}>
                <Link href={`/orders/${o.id}`} className="flex items-center justify-between p-4 text-sm hover:bg-ink/[0.02]">
                  <div>
                    <div className="font-semibold text-ink">
                      {o.pickupLocation} · {new Date(o.createdAt).toLocaleDateString("en-GB")}
                    </div>
                    <div className="text-xs uppercase tracking-wide text-ink/50">{o.status}</div>
                  </div>
                  <div className="font-semibold text-ink">{formatPence(o.total)}</div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="font-display text-lg font-bold text-ink">Points activity</h2>
        {pointsHistory.length === 0 ? (
          <p className="mt-2 text-sm text-ink/50">No points activity yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-white">
            {pointsHistory.map((t) => (
              <li key={t.id} className="flex items-center justify-between p-3 text-sm">
                <div>
                  <div className="font-semibold capitalize text-ink">{t.reason}</div>
                  <div className="text-xs text-ink/40">
                    {new Date(t.createdAt).toLocaleDateString("en-GB")}
                  </div>
                </div>
                <div className={t.pointsChange >= 0 ? "font-bold text-jerk-red" : "font-bold text-ink/50"}>
                  {t.pointsChange >= 0 ? "+" : ""}
                  {t.pointsChange}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
