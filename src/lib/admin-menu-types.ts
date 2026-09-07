export type AdminVariant = {
  id: string;
  itemId: string;
  sizeLabel: string;
  price: number;
  isDefault: boolean;
  sortOrder: number;
};

export type AdminModifier = {
  id: string;
  itemId: string;
  modifierGroup: string;
  optionLabel: string;
  priceDelta: number;
  required: boolean;
  sortOrder: number;
};

export type AdminItem = {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string | null;
  basePrice: number;
  hasVariants: boolean;
  active: boolean;
  photoUrl: string | null;
  allergenTags: string;
  sortOrder: number;
  variants: AdminVariant[];
  modifiers: AdminModifier[];
};

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  active: boolean;
  items: AdminItem[];
};

export function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}
