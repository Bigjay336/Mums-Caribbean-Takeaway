"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  return (
    <footer id="locations" className="mt-24 bg-ink text-cream">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3">
        <div>
          <div className="font-display text-xl font-bold text-cream">
            Mum&rsquo;s Caribbean &amp; English Cuisine
          </div>
          <p className="mt-3 max-w-xs text-sm text-cream/70">
            Home-cooked Caribbean plates, made fresh daily. Order ahead and
            skip the queue for pickup.
          </p>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold uppercase tracking-widest text-mango">
            Harlesden
          </h3>
          <p className="mt-3 text-sm text-cream/70">Harlesden, NW10, London</p>
          <p className="mt-1 text-sm text-cream/70">Open daily, 11am–9pm</p>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold uppercase tracking-widest text-mango">
            Harrow Road
          </h3>
          <p className="mt-3 text-sm text-cream/70">Harrow Road, NW10, London</p>
          <p className="mt-1 text-sm text-cream/70">Open daily, 11am–9pm</p>
        </div>
      </div>

      <div id="loyalty" className="border-t border-cream/10">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <h3 className="font-display text-sm font-bold uppercase tracking-widest text-gold">
            Mum&rsquo;s Rewards
          </h3>
          <p className="mt-2 max-w-2xl text-sm text-cream/70">
            Earn 1 point for every £1 you spend. 100 points = £5 off,
            redeemable on orders of £15 or more.{" "}
            <Link href="/account" className="text-mango underline underline-offset-4">
              Check your balance
            </Link>
            .
          </p>
        </div>
      </div>

      <div className="border-t border-cream/10 px-4 py-6 text-center text-xs text-cream/40 sm:px-6">
        © {new Date().getFullYear()} Mum&rsquo;s Caribbean &amp; English Cuisine.{" "}
        <Link href="/admin" className="hover:text-cream/70">
          Staff login
        </Link>
      </div>
    </footer>
  );
}
