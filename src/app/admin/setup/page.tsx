"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminSetupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [setupKey, setSetupKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/admin/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, setupKey }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Setup failed");
      setSubmitting(false);
      return;
    }
    router.push("/admin/orders");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl bg-cream p-8 shadow-xl"
      >
        <h1 className="font-display text-2xl font-bold text-ink">Create admin account</h1>
        <p className="mt-1 text-sm text-ink/60">
          One-time setup. Requires the setup key from your Cloudflare Worker secrets
          (<code className="text-xs">ADMIN_SETUP_KEY</code>). Only works before an
          admin account exists.
        </p>

        <div className="mt-6 space-y-3">
          <input
            required
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm"
          />
          <input
            required
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm"
          />
          <input
            required
            type="password"
            placeholder="Password (min 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm"
          />
          <input
            required
            type="password"
            placeholder="Setup key"
            value={setupKey}
            onChange={(e) => setSetupKey(e.target.value)}
            className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm"
          />
        </div>

        {error && <p className="mt-3 text-sm text-jerk-red-dark">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="mt-6 w-full rounded-full bg-jerk-red py-2.5 text-sm font-bold text-cream hover:bg-jerk-red-dark disabled:opacity-50"
        >
          {submitting ? "Creating…" : "Create admin account"}
        </button>
      </form>
    </div>
  );
}
