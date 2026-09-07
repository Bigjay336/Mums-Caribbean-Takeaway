"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "./cart-context";
import { useSession } from "@/lib/use-session";

const NAV_LINKS = [
  { href: "/menu", label: "Menu" },
  { href: "/#locations", label: "Locations" },
  { href: "/#loyalty", label: "Loyalty" },
];

export function SiteHeader() {
  const { itemCount } = useCart();
  const { user } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isAdminRoute = pathname?.startsWith("/admin");
  if (isAdminRoute) return null;

  return (
    <header className="sticky top-0 z-50 border-b border-black/10 bg-ink/95 backdrop-blur supports-[backdrop-filter]:bg-ink/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="font-display text-xl font-bold tracking-tight text-cream sm:text-2xl">
            Mum&rsquo;s <span className="text-mango">Caribbean</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-semibold uppercase tracking-wide text-cream/80 transition hover:text-mango"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href={user?.type === "customer" ? "/account" : "/account/login"}
            className="hidden text-sm font-semibold uppercase tracking-wide text-cream/80 transition hover:text-mango sm:block"
          >
            {user?.type === "customer" ? user.name.split(" ")[0] : "Sign in"}
          </Link>

          <Link
            href="/cart"
            className="relative flex items-center gap-2 rounded-full bg-jerk-red px-4 py-2 text-sm font-bold text-cream shadow-sm transition hover:bg-jerk-red-dark"
          >
            Cart
            {itemCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-xs font-extrabold text-ink">
                {itemCount}
              </span>
            )}
          </Link>

          <button
            className="ml-1 flex flex-col gap-1.5 p-2 md:hidden"
            aria-label="Toggle menu"
            onClick={() => setOpen((o) => !o)}
          >
            <span className="h-0.5 w-6 bg-cream" />
            <span className="h-0.5 w-6 bg-cream" />
            <span className="h-0.5 w-6 bg-cream" />
          </button>
        </div>
      </div>

      {open && (
        <nav className="flex flex-col gap-1 border-t border-cream/10 bg-ink px-4 py-3 md:hidden">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-semibold uppercase tracking-wide text-cream/80 hover:bg-cream/5 hover:text-mango"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href={user?.type === "customer" ? "/account" : "/account/login"}
            onClick={() => setOpen(false)}
            className="rounded-lg px-3 py-2 text-sm font-semibold uppercase tracking-wide text-cream/80 hover:bg-cream/5 hover:text-mango"
          >
            {user?.type === "customer" ? "My account" : "Sign in"}
          </Link>
        </nav>
      )}
    </header>
  );
}
