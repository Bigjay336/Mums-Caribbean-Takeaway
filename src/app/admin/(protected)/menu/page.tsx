"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminCategory, slugify } from "@/lib/admin-menu-types";
import { CategorySection } from "@/components/admin/category-section";

export default function AdminMenuPage() {
  const [categories, setCategories] = useState<AdminCategory[] | null>(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/menu");
    const data = (await res.json()) as { categories?: AdminCategory[]; error?: string };
    if (!res.ok) {
      setError(data.error ?? "Failed to load menu");
      return;
    }
    setCategories(data.categories ?? []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch-on-mount
    load();
  }, [load]);

  async function addCategory() {
    if (!newCategoryName.trim()) return;
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newCategoryName.trim(),
        slug: slugify(newCategoryName) || crypto.randomUUID().slice(0, 8),
        sortOrder: (categories?.length ?? 0) * 10,
      }),
    });
    if (res.ok) {
      setNewCategoryName("");
      load();
    }
  }

  return (
    <div className="p-6 sm:p-8">
      <h1 className="font-display text-2xl font-bold text-ink">Menu builder</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink/60">
        Prices here are placeholders until the real ingredient costs come in —
        edit any price at any time, it updates the live site immediately.
      </p>

      {error && <p className="mt-4 text-sm text-jerk-red-dark">{error}</p>}

      <div className="mt-6 space-y-5">
        {categories?.map((cat) => (
          <CategorySection key={cat.id} category={cat} onChanged={load} />
        ))}
        {categories === null && <p className="text-ink/40">Loading…</p>}
      </div>

      <div className="mt-6 flex items-center gap-2 rounded-2xl border border-dashed border-ink/20 p-4">
        <input
          value={newCategoryName}
          onChange={(e) => setNewCategoryName(e.target.value)}
          placeholder="New category name (e.g. Specials)"
          className="flex-1 rounded-lg border border-ink/15 px-3 py-2 text-sm"
        />
        <button
          onClick={addCategory}
          className="rounded-full bg-ink px-4 py-2 text-xs font-bold text-cream"
        >
          Add category
        </button>
      </div>
    </div>
  );
}
