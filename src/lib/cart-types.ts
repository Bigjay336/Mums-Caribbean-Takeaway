export type PickupLocation = "Harlesden" | "Harrow Road";

export const PICKUP_LOCATIONS: { value: PickupLocation; address: string }[] = [
  { value: "Harlesden", address: "Harlesden, NW10" },
  { value: "Harrow Road", address: "Harrow Road, NW10" },
];

export type CartModifier = {
  id: string; // item_modifiers.id — sent back to the server to reprice
  group: string;
  label: string;
  priceDelta: number; // pence
};

export type CartLine = {
  /** Stable key so identical item+variant+modifier combos merge quantities. */
  key: string;
  itemId: string;
  itemName: string;
  photoUrl: string | null;
  variantId: string | null;
  variantLabel: string | null;
  unitPrice: number; // pence, base variant/base price + modifier deltas (display only)
  modifiers: CartModifier[];
  quantity: number;
};

export function buildCartKey(
  itemId: string,
  variantId: string | null,
  modifiers: CartModifier[]
) {
  const modKey = modifiers
    .map((m) => m.id)
    .sort()
    .join("|");
  return `${itemId}::${variantId ?? "flat"}::${modKey}`;
}
