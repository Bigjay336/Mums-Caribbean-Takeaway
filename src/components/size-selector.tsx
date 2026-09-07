"use client";

import { formatPence } from "@/lib/money";

export type SizeOption = {
  id: string;
  label: string;
  price: number;
};

export function SizeSelector({
  options,
  selectedId,
  onChange,
}: {
  options: SizeOption[];
  selectedId: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="inline-flex rounded-full border-2 border-ink/10 bg-white p-1">
      {options.map((opt) => {
        const active = opt.id === selectedId;
        const isLarge = opt.label.toLowerCase() === "large";
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`relative rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wide transition ${
              active
                ? "bg-jerk-red text-cream shadow-sm"
                : "text-ink/60 hover:text-ink"
            }`}
          >
            {opt.label}
            {isLarge && (
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-gold px-1.5 py-0.5 text-[9px] font-extrabold text-ink shadow-sm">
                BEST VALUE
              </span>
            )}
            <span className="ml-1 font-normal opacity-80">
              {formatPence(opt.price)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
