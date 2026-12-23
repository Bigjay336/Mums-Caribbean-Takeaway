import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUser } from "@/lib/session";
import { AdminLogoutButton } from "@/components/admin-logout-button";

export default async function AdminProtectedLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user || user.type !== "admin") redirect("/admin/login");

  return (
    <div className="flex min-h-screen bg-ink text-cream">
      <aside className="flex w-56 shrink-0 flex-col border-r border-cream/10 p-5">
        <div className="font-display text-lg font-bold">Mum&rsquo;s Admin</div>
        <nav className="mt-8 flex flex-col gap-1">
          <Link
            href="/admin/orders"
            className="rounded-lg px-3 py-2 text-sm font-semibold text-cream/80 hover:bg-cream/5 hover:text-mango"
          >
            Orders
          </Link>
          <Link
            href="/admin/menu"
            className="rounded-lg px-3 py-2 text-sm font-semibold text-cream/80 hover:bg-cream/5 hover:text-mango"
          >
            Menu builder
          </Link>
          <Link
            href="/staff"
            className="rounded-lg px-3 py-2 text-sm font-semibold text-cream/80 hover:bg-cream/5 hover:text-mango"
          >
            Staff stock
          </Link>
        </nav>
        <div className="mt-auto space-y-2">
          <div className="text-xs text-cream/40">{user.email}</div>
          <AdminLogoutButton />
        </div>
      </aside>
      <main className="flex-1 overflow-x-hidden bg-cream text-ink">{children}</main>
    </div>
  );
}
