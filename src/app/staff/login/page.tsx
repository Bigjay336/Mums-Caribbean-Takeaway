"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AddToPhone } from "@/components/staff/add-to-phone";

export default function StaffLoginPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch("/api/staff/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, pin }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Could not sign in");
      setBusy(false);
      return;
    }
    router.push("/staff");
    router.refresh();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-auto bg-ink px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-cream p-8 shadow-xl">
        <h1 className="font-display text-2xl font-bold text-ink">Staff sign in</h1>
        <p className="mt-1 text-sm text-ink/60">Managers and delivery drivers only.</p>
        <div className="mt-6 space-y-3">
          <input
            required
            autoComplete="username"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-ink/15 bg-white px-3 py-3 text-base"
          />
          <input
            required
            type="password"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            autoComplete="current-password"
            placeholder="6-digit PIN"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            className="w-full rounded-lg border border-ink/15 bg-white px-3 py-3 text-base"
          />
        </div>
        {error && <p className="mt-3 text-sm text-jerk-red-dark">{error}</p>}
        <button
          type="submit"
          disabled={busy || pin.length !== 6}
          className="mt-6 w-full rounded-full bg-jerk-red py-3 text-sm font-bold text-cream hover:bg-jerk-red-dark disabled:opacity-50"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <div className="mt-6">
          <AddToPhone />
        </div>
      </form>
    </div>
  );
}
