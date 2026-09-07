"use client";

import { useState } from "react";
import { AdminCategory, slugify } from "@/lib/admin-menu-types";
import { formatPence } from "@/lib/money";
import { ItemEditor } from "./item-editor";

async function api<T>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new Error((data as { error?: string }).error ?? "Request failed");
  return data;
}

export function CategorySection({
  category,
  onChanged,
}: {
  category: AdminCategory;
  onChanged: () => void;
}) {
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [newItemName, setNewItemName] = useState("");
  const [adding, setAdding] = useState(false);

  async function toggleActive() {
    await api(`/api/admin/categories/${category.id}`, "PATCH", { active: !category.active });
    onChanged();
  }

  async function deleteCategory() {
    if (!confirm(`Delete "${category.name}" and all its items?`)) return;
    await api(`/api/admin/categories/${category.id}`, "DELETE");
    onChanged();
  }

  async function addItem() {
    if (!newItemName.trim()) return;
    setAdding(true);
    try {
      const { item } = await api<{ item: { id: string } }>("/api/admin/items", "POST", {
        categoryId: category.id,
        name: newItemName.trim(),
        slug: slugify(newItemName) || crypto.randomUUID().slice(0, 8),
        basePrice: 0,
        hasVariants: false,
        sortOrder: category.items.length * 10,
      });
      setNewItemName("");
      onChanged();
      setExpandedItemId(item.id);
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="rounded-2xl border border-ink/10 bg-white">
      <div className="flex items-center justify-between p-4">
        <div>
          <h3 className="font-display text-lg font-bold text-ink">
            {category.name}{" "}
            {!category.active && (
              <span className="ml-1 text-xs font-normal text-ink/40">(hidden)</span>
            )}
          </h3>
          <p className="text-xs text-ink/40">{category.items.length} item(s)</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={toggleActive}
            className="rounded-full border border-ink/15 px-3 py-1 text-xs font-bold text-ink/60"
          >
            {category.active ? "Hide" : "Show"}
          </button>
          <button
            onClick={deleteCategory}
            className="rounded-full border border-jerk-red/30 px-3 py-1 text-xs font-bold text-jerk-red"
          >
            Delete
          </button>
        </div>
      </div>

      <ul className="divide-y divide-ink/10 border-t border-ink/10">
        {category.items.map((item) => (
          <li key={item.id}>
            <button
              onClick={() => setExpandedItemId((id) => (id === item.id ? null : item.id))}
              className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-ink/[0.02]"
            >
              <div>
                <div className="font-semibold text-ink">
                  {item.name}
                  {!item.active && (
                    <span className="ml-1 text-xs font-normal text-ink/40">(hidden)</span>
                  )}
                </div>
                <div className="text-xs text-ink/50">
                  {item.hasVariants
                    ? item.variants.map((v) => v.sizeLabel).join(" / ") || "sizes not set"
                    : formatPence(item.basePrice)}
                </div>
              </div>
              <span className="text-xs font-bold text-jerk-red">
                {expandedItemId === item.id ? "Close" : "Edit"}
              </span>
            </button>
            {expandedItemId === item.id && <ItemEditor item={item} onChanged={onChanged} />}
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-2 border-t border-ink/10 p-4">
        <input
          value={newItemName}
          onChange={(e) => setNewItemName(e.target.value)}
          placeholder="New item name"
          className="flex-1 rounded-lg border border-ink/15 px-3 py-1.5 text-sm"
        />
        <button
          onClick={addItem}
          disabled={adding}
          className="rounded-full bg-jerk-red px-4 py-1.5 text-xs font-bold text-cream disabled:opacity-50"
        >
          Add item
        </button>
      </div>
    </div>
  );
}
