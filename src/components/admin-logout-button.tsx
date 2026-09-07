"use client";

import { useRouter } from "next/navigation";

export function AdminLogoutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/admin/login");
        router.refresh();
      }}
      className="w-full rounded-lg border border-cream/15 px-3 py-2 text-left text-sm font-semibold text-cream/70 hover:bg-cream/5"
    >
      Log out
    </button>
  );
}
