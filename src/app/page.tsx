import Link from "next/link";
import { getActiveMenu } from "@/db/queries";
import { formatPence } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function Home() {
  const categories = await getActiveMenu();
  const featured = categories.find((c) => c.slug === "meals")?.items.slice(0, 3) ?? [];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink text-cream">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-jerk-red/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-mango/20 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
            Harlesden &amp; Harrow Road, NW10
          </p>
          <h1 className="mt-4 max-w-xl font-display text-5xl font-black leading-[1.05] tracking-tight sm:text-6xl">
            Real Caribbean cooking,{" "}
            <span className="text-mango">made fresh</span> every day.
          </h1>
          <p className="mt-5 max-w-md text-lg text-cream/70">
            Jerk chicken, curry mutton, callaloo &amp; saltfish — order ahead
            for pickup and skip the delivery-app markup.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/menu"
              className="rounded-full bg-jerk-red px-7 py-3.5 text-sm font-bold uppercase tracking-wide text-cream shadow-lg shadow-jerk-red/30 transition hover:bg-jerk-red-dark"
            >
              Order for pickup
            </Link>
            <a
              href="#locations"
              className="rounded-full border-2 border-cream/25 px-7 py-3.5 text-sm font-bold uppercase tracking-wide text-cream transition hover:border-cream/50"
            >
              Find a location
            </a>
          </div>
        </div>
      </section>

      {/* Why order direct */}
      <section className="bg-mango">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 text-sm font-bold text-ink sm:flex-row sm:items-center sm:justify-center sm:gap-10 sm:px-6">
          <span>🔥 No delivery-app commission</span>
          <span>⭐ Earn loyalty points on every order</span>
          <span>📍 Pick up from Harlesden or Harrow Road</span>
        </div>
      </section>

      {/* Featured meals */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-jerk-red">
                Fan favourites
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold text-ink">
                Straight from the pot
              </h2>
            </div>
            <Link href="/menu" className="hidden text-sm font-bold text-jerk-red underline underline-offset-4 sm:block">
              View full menu →
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
            {featured.map((item) => {
              const medium = item.variants.find((v) => v.isDefault) ?? item.variants[0];
              return (
                <Link
                  key={item.id}
                  href="/menu"
                  className="group overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm transition hover:shadow-md"
                >
                  <div className="flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-ink to-ink-soft">
                    <span className="font-display text-4xl font-bold text-mango/40">
                      {item.name.charAt(0)}
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="font-display font-bold text-ink group-hover:text-jerk-red">
                      {item.name}
                    </h3>
                    {medium && (
                      <p className="mt-1 text-sm text-ink/50">From {formatPence(medium.price)}</p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Locations */}
      <section id="locations" className="bg-ink-soft/5 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-widest text-jerk-red">
            Two spots, one menu
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold text-ink">
            Order ahead, skip the queue
          </h2>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <div className="rounded-2xl bg-ink p-6 text-cream">
              <h3 className="font-display text-xl font-bold text-mango">Harlesden</h3>
              <p className="mt-2 text-sm text-cream/70">Harlesden, NW10, London</p>
              <p className="mt-1 text-sm text-cream/70">Open daily, 11am–9pm</p>
              <Link
                href="/menu"
                className="mt-4 inline-block rounded-full bg-jerk-red px-5 py-2 text-xs font-bold uppercase tracking-wide text-cream"
              >
                Order from Harlesden
              </Link>
            </div>
            <div className="rounded-2xl bg-ink p-6 text-cream">
              <h3 className="font-display text-xl font-bold text-mango">Harrow Road</h3>
              <p className="mt-2 text-sm text-cream/70">Harrow Road, NW10, London</p>
              <p className="mt-1 text-sm text-cream/70">Open daily, 11am–9pm</p>
              <Link
                href="/menu"
                className="mt-4 inline-block rounded-full bg-jerk-red px-5 py-2 text-xs font-bold uppercase tracking-wide text-cream"
              >
                Order from Harrow Road
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Loyalty */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-8 rounded-3xl bg-gradient-to-br from-jerk-red to-jerk-red-dark p-8 text-cream sm:grid-cols-2 sm:p-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-gold">
              Mum&rsquo;s Rewards
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
              Every order pays you back.
            </h2>
            <p className="mt-3 text-cream/80">
              Earn 1 point for every £1 you spend. 100 points = £5 off, on any
              order of £15 or more. No expiry, no catch.
            </p>
            <Link
              href="/account/register"
              className="mt-6 inline-block rounded-full bg-cream px-6 py-3 text-sm font-bold uppercase tracking-wide text-jerk-red-dark"
            >
              Join free
            </Link>
          </div>
          <div className="hidden sm:block">
            <div className="rounded-2xl bg-ink/20 p-6 backdrop-blur">
              <p className="text-xs uppercase tracking-widest text-cream/60">Example</p>
              <p className="mt-2 font-display text-2xl font-bold">Spend £45 → earn 45 pts</p>
              <p className="mt-1 text-sm text-cream/70">
                Collect 100+ points and take £5 off your next order.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
