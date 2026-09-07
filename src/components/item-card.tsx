"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { MenuItem } from "@/db/queries";
import { formatPence } from "@/lib/money";
import { SizeSelector } from "./size-selector";
import { useCart } from "./cart-context";
import { buildCartKey, CartModifier } from "@/lib/cart-types";

type ModifierGroup = {
  name: string;
  options: MenuItem["modifiers"];
  kind: "single" | "multi";
};

function groupModifiers(modifiers: MenuItem["modifiers"]): ModifierGroup[] {
  const byGroup = new Map<string, MenuItem["modifiers"]>();
  for (const m of modifiers) {
    if (!byGroup.has(m.modifierGroup)) byGroup.set(m.modifierGroup, []);
    byGroup.get(m.modifierGroup)!.push(m);
  }
  return Array.from(byGroup.entries()).map(([name, options]) => ({
    name,
    options,
    kind: options.length > 1 && options.every((o) => o.required) ? "single" : "multi",
  }));
}

export function ItemCard({ item }: { item: MenuItem }) {
  const { addLine } = useCart();
  const groups = useMemo(() => groupModifiers(item.modifiers), [item.modifiers]);

  const defaultVariant =
    item.variants.find((v) => v.isDefault) ?? item.variants[0] ?? null;
  const [variantId, setVariantId] = useState<string | null>(defaultVariant?.id ?? null);

  const [selectedSingle, setSelectedSingle] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const g of groups) {
      if (g.kind === "single") initial[g.name] = g.options[0].id;
    }
    return initial;
  });
  const [selectedMulti, setSelectedMulti] = useState<Set<string>>(new Set());
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  const selectedVariant = item.variants.find((v) => v.id === variantId) ?? null;
  const basePrice = selectedVariant ? selectedVariant.price : item.basePrice;

  const activeModifiers: CartModifier[] = useMemo(() => {
    const result: CartModifier[] = [];
    for (const g of groups) {
      if (g.kind === "single") {
        const chosenId = selectedSingle[g.name];
        const opt = g.options.find((o) => o.id === chosenId);
        if (opt)
          result.push({ id: opt.id, group: g.name, label: opt.optionLabel, priceDelta: opt.priceDelta });
      } else {
        for (const o of g.options) {
          if (selectedMulti.has(o.id)) {
            result.push({ id: o.id, group: g.name, label: o.optionLabel, priceDelta: o.priceDelta });
          }
        }
      }
    }
    return result;
  }, [groups, selectedSingle, selectedMulti]);

  const unitPrice =
    basePrice + activeModifiers.reduce((sum, m) => sum + m.priceDelta, 0);

  function handleAdd() {
    const key = buildCartKey(item.id, variantId, activeModifiers);
    addLine({
      key,
      itemId: item.id,
      itemName: item.name,
      photoUrl: item.photoUrl,
      variantId,
      variantLabel: selectedVariant?.sizeLabel ?? null,
      unitPrice,
      modifiers: activeModifiers,
      quantity,
    });
    setJustAdded(true);
    setQuantity(1);
    setTimeout(() => setJustAdded(false), 1600);
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm transition hover:shadow-md">
      <div className="relative aspect-[4/3] w-full bg-ink-soft">
        {item.photoUrl ? (
          <Image
            src={item.photoUrl}
            alt={item.name}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ink to-ink-soft">
            <span className="font-display text-3xl font-bold text-mango/40">
              {item.name.charAt(0)}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h3 className="font-display text-lg font-bold text-ink">{item.name}</h3>
          {item.description && (
            <p className="mt-1 text-sm text-ink/60">{item.description}</p>
          )}
        </div>

        {item.variants.length > 0 && (
          <SizeSelector
            options={item.variants.map((v) => ({
              id: v.id,
              label: v.sizeLabel,
              price: v.price,
            }))}
            selectedId={variantId ?? ""}
            onChange={setVariantId}
          />
        )}

        {groups.map((g) => (
          <div key={g.name}>
            <div className="text-xs font-bold uppercase tracking-wide text-ink/50">
              {g.name}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {g.options.map((opt) => {
                const active =
                  g.kind === "single"
                    ? selectedSingle[g.name] === opt.id
                    : selectedMulti.has(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      if (g.kind === "single") {
                        setSelectedSingle((prev) => ({ ...prev, [g.name]: opt.id }));
                      } else {
                        setSelectedMulti((prev) => {
                          const next = new Set(prev);
                          if (next.has(opt.id)) next.delete(opt.id);
                          else next.add(opt.id);
                          return next;
                        });
                      }
                    }}
                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? "border-jerk-red bg-jerk-red/10 text-jerk-red-dark"
                        : "border-ink/15 text-ink/70 hover:border-ink/30"
                    }`}
                  >
                    {opt.optionLabel}
                    {opt.priceDelta > 0 && (
                      <span className="ml-1 opacity-70">+{formatPence(opt.priceDelta)}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2 rounded-full border border-ink/15 px-1">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="h-7 w-7 rounded-full text-lg font-bold text-ink/60 hover:bg-ink/5"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span className="w-4 text-center text-sm font-semibold">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="h-7 w-7 rounded-full text-lg font-bold text-ink/60 hover:bg-ink/5"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className="flex-1 rounded-full bg-jerk-red px-4 py-2 text-sm font-bold text-cream shadow-sm transition hover:bg-jerk-red-dark"
          >
            {justAdded ? "Added ✓" : `Add · ${formatPence(unitPrice * quantity)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
