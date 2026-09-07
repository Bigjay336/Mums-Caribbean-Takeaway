"use client";

import { useRouter } from "next/navigation";

export function AccountLogoutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/");
        router.refresh();
      }}
      className="rounded-full border border-ink/15 px-4 py-2 text-xs font-bold text-ink/60 hover:bg-ink/5"
    >
      Log out
    </button>
  );
}
