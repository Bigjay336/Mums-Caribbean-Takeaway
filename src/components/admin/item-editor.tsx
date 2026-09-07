"use client";

import { useState } from "react";
import { AdminItem } from "@/lib/admin-menu-types";
import { penceToPounds, poundsToPence, formatPence } from "@/lib/money";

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

export function ItemEditor({ item, onChanged }: { item: AdminItem; onChanged: () => void }) {
  const [name, setName] = useState(item.name);
  const [description, setDescription] = useState(item.description ?? "");
  const [basePrice, setBasePrice] = useState(penceToPounds(item.basePrice).toFixed(2));
  const [hasVariants, setHasVariants] = useState(item.hasVariants);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveItem() {
    setSaving(true);
    setError(null);
    try {
      await api(`/api/admin/items/${item.id}`, "PATCH", {
        name,
        description: description || null,
        basePrice: poundsToPence(parseFloat(basePrice || "0")),
        hasVariants,
      });
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive() {
    await api(`/api/admin/items/${item.id}`, "PATCH", { active: !item.active });
    onChanged();
  }

  async function deleteItem() {
    if (!confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
    await api(`/api/admin/items/${item.id}`, "DELETE");
    onChanged();
  }

  async function handleUpload(file: File) {
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? "Upload failed");
      await api(`/api/admin/items/${item.id}`, "PATCH", { photoUrl: data.url });
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function addVariant() {
    await api(`/api/admin/items/${item.id}/variants`, "POST", {
      sizeLabel: "Medium",
      price: item.basePrice || 0,
      isDefault: item.variants.length === 0,
      sortOrder: item.variants.length * 10,
    });
    onChanged();
  }

  async function updateVariant(id: string, patch: Record<string, unknown>) {
    await api(`/api/admin/variants/${id}`, "PATCH", patch);
    onChanged();
  }

  async function deleteVariant(id: string) {
    await api(`/api/admin/variants/${id}`, "DELETE");
    onChanged();
  }

  async function addModifierGroup() {
    const group = prompt("Modifier group name (e.g. Rice choice, Spice level)");
    if (!group) return;
    await api(`/api/admin/items/${item.id}/modifiers`, "POST", {
      modifierGroup: group,
      optionLabel: "Option 1",
      priceDelta: 0,
      required: false,
      sortOrder: item.modifiers.length * 10,
    });
    onChanged();
  }

  async function addModifierOption(group: string) {
    await api(`/api/admin/items/${item.id}/modifiers`, "POST", {
      modifierGroup: group,
      optionLabel: "New option",
      priceDelta: 0,
      required: item.modifiers.find((m) => m.modifierGroup === group)?.required ?? false,
      sortOrder: item.modifiers.length * 10,
    });
    onChanged();
  }

  async function updateModifier(id: string, patch: Record<string, unknown>) {
    await api(`/api/admin/modifiers/${id}`, "PATCH", patch);
    onChanged();
  }

  async function deleteModifier(id: string) {
    await api(`/api/admin/modifiers/${id}`, "DELETE");
    onChanged();
  }

  const modifierGroups = Array.from(new Set(item.modifiers.map((m) => m.modifierGroup)));

  return (
    <div className="space-y-5 border-t border-ink/10 bg-ink/[0.02] p-4">
      {error && <p className="text-xs text-jerk-red-dark">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-bold uppercase tracking-wide text-ink/50">
          Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-ink/15 px-2.5 py-1.5 text-sm font-normal normal-case"
          />
        </label>
        <label className="text-xs font-bold uppercase tracking-wide text-ink/50">
          Base price (£) {item.hasVariants && <span className="font-normal">— unused while sizes are on</span>}
          <input
            type="number"
            step="0.01"
            value={basePrice}
            onChange={(e) => setBasePrice(e.target.value)}
            className="mt-1 w-full rounded-lg border border-ink/15 px-2.5 py-1.5 text-sm font-normal normal-case"
          />
        </label>
      </div>

      <label className="block text-xs font-bold uppercase tracking-wide text-ink/50">
        Description
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className="mt-1 w-full rounded-lg border border-ink/15 px-2.5 py-1.5 text-sm font-normal normal-case"
        />
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm font-semibold text-ink/70">
          <input
            type="checkbox"
            checked={hasVariants}
            onChange={(e) => setHasVariants(e.target.checked)}
          />
          Small / Medium / Large sizes
        </label>

        <button
          onClick={saveItem}
          disabled={saving}
          className="rounded-full bg-ink px-4 py-1.5 text-xs font-bold text-cream disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
        <button
          onClick={toggleActive}
          className="rounded-full border border-ink/20 px-4 py-1.5 text-xs font-bold text-ink/70"
        >
          {item.active ? "Deactivate" : "Activate"}
        </button>
        <button
          onClick={deleteItem}
          className="rounded-full border border-jerk-red/30 px-4 py-1.5 text-xs font-bold text-jerk-red"
        >
          Delete item
        </button>
      </div>

      <div>
        <label className="text-xs font-bold uppercase tracking-wide text-ink/50">Photo</label>
        <div className="mt-1 flex items-center gap-3">
          {item.photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.photoUrl} alt="" className="h-14 w-14 rounded-lg object-cover" />
          )}
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
            className="text-xs"
          />
          {uploading && <span className="text-xs text-ink/50">Uploading…</span>}
        </div>
      </div>

      {hasVariants && (
        <div>
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wide text-ink/50">
              Sizes (Small / Medium / Large)
            </h4>
            <button onClick={addVariant} className="text-xs font-bold text-jerk-red">
              + Add size
            </button>
          </div>
          <div className="mt-2 space-y-2">
            {item.variants.map((v) => (
              <div key={v.id} className="flex items-center gap-2">
                <input
                  value={v.sizeLabel}
                  onChange={(e) => updateVariant(v.id, { sizeLabel: e.target.value })}
                  className="w-28 rounded-lg border border-ink/15 px-2 py-1 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  value={penceToPounds(v.price)}
                  onChange={(e) =>
                    updateVariant(v.id, { price: poundsToPence(parseFloat(e.target.value || "0")) })
                  }
                  className="w-24 rounded-lg border border-ink/15 px-2 py-1 text-sm"
                />
                <label className="flex items-center gap-1 text-xs text-ink/60">
                  <input
                    type="checkbox"
                    checked={v.isDefault}
                    onChange={(e) => updateVariant(v.id, { isDefault: e.target.checked })}
                  />
                  Default
                </label>
                <button
                  onClick={() => deleteVariant(v.id)}
                  className="ml-auto text-xs font-bold text-jerk-red"
                >
                  Remove
                </button>
              </div>
            ))}
            {item.variants.length === 0 && (
              <p className="text-xs text-ink/40">No sizes yet — add Small, Medium, Large.</p>
            )}
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wide text-ink/50">
            Modifiers (rice choice, spice level, extra gravy…)
          </h4>
          <button onClick={addModifierGroup} className="text-xs font-bold text-jerk-red">
            + Add group
          </button>
        </div>
        <div className="mt-2 space-y-3">
          {modifierGroups.map((group) => (
            <div key={group} className="rounded-lg border border-ink/10 p-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-ink/70">{group}</span>
                <button
                  onClick={() => addModifierOption(group)}
                  className="text-xs font-semibold text-jerk-red"
                >
                  + Option
                </button>
              </div>
              <div className="mt-1.5 space-y-1.5">
                {item.modifiers
                  .filter((m) => m.modifierGroup === group)
                  .map((m) => (
                    <div key={m.id} className="flex items-center gap-2">
                      <input
                        value={m.optionLabel}
                        onChange={(e) => updateModifier(m.id, { optionLabel: e.target.value })}
                        className="flex-1 rounded-lg border border-ink/15 px-2 py-1 text-sm"
                      />
                      <input
                        type="number"
                        step="0.01"
                        title="Price add-on (£)"
                        value={penceToPounds(m.priceDelta)}
                        onChange={(e) =>
                          updateModifier(m.id, {
                            priceDelta: poundsToPence(parseFloat(e.target.value || "0")),
                          })
                        }
                        className="w-20 rounded-lg border border-ink/15 px-2 py-1 text-sm"
                      />
                      <label className="flex items-center gap-1 text-xs text-ink/60">
                        <input
                          type="checkbox"
                          checked={m.required}
                          onChange={(e) => updateModifier(m.id, { required: e.target.checked })}
                        />
                        Required choice
                      </label>
                      <button
                        onClick={() => deleteModifier(m.id)}
                        className="text-xs font-bold text-jerk-red"
                      >
                        ×
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          ))}
          {modifierGroups.length === 0 && (
            <p className="text-xs text-ink/40">No modifiers yet.</p>
          )}
        </div>
      </div>

      <p className="text-xs text-ink/40">
        Current price shown to customers:{" "}
        {item.hasVariants
          ? item.variants.map((v) => `${v.sizeLabel} ${formatPence(v.price)}`).join(" · ") ||
            "no sizes set"
          : formatPence(item.basePrice)}
      </p>
    </div>
  );
}
