"use client";

import { useState } from "react";
import { MenuCategory } from "@/db/queries";
import { ItemCard } from "./item-card";

export function MenuBrowser({ categories }: { categories: MenuCategory[] }) {
  const [activeSlug, setActiveSlug] = useState(categories[0]?.slug ?? "");
  const active = categories.find((c) => c.slug === activeSlug) ?? categories[0];

  return (
    <div>
      <div className="sticky top-[57px] z-40 -mx-4 border-b border-ink/10 bg-cream/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex gap-2 overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveSlug(cat.slug)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold uppercase tracking-wide transition ${
                cat.slug === activeSlug
                  ? "bg-ink text-cream"
                  : "bg-ink/5 text-ink/60 hover:bg-ink/10"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {active && (
        <section className="py-8">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              {active.name}
            </h2>
            {active.description && (
              <p className="mt-1 text-ink/60">{active.description}</p>
            )}
          </div>

          {active.items.length === 0 ? (
            <p className="text-ink/50">Nothing here yet — check back soon.</p>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {active.items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
