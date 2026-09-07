import { asc, eq } from "drizzle-orm";
import { getDb } from "./client";
import { categories, items, itemVariants, itemModifiers } from "./schema";

export type MenuVariant = typeof itemVariants.$inferSelect;
export type MenuModifier = typeof itemModifiers.$inferSelect;
export type MenuItem = typeof items.$inferSelect & {
  variants: MenuVariant[];
  modifiers: MenuModifier[];
};
export type MenuCategory = typeof categories.$inferSelect & {
  items: MenuItem[];
};

/** Full active menu, grouped by category, for the customer-facing site. */
export async function getActiveMenu(): Promise<MenuCategory[]> {
  const db = await getDb();

  const [cats, allItems, allVariants, allModifiers] = await Promise.all([
    db
      .select()
      .from(categories)
      .where(eq(categories.active, true))
      .orderBy(asc(categories.sortOrder)),
    db
      .select()
      .from(items)
      .where(eq(items.active, true))
      .orderBy(asc(items.sortOrder)),
    db.select().from(itemVariants).orderBy(asc(itemVariants.sortOrder)),
    db.select().from(itemModifiers).orderBy(asc(itemModifiers.sortOrder)),
  ]);

  const variantsByItem = new Map<string, MenuVariant[]>();
  for (const v of allVariants) {
    if (!variantsByItem.has(v.itemId)) variantsByItem.set(v.itemId, []);
    variantsByItem.get(v.itemId)!.push(v);
  }
  const modifiersByItem = new Map<string, MenuModifier[]>();
  for (const m of allModifiers) {
    if (!modifiersByItem.has(m.itemId)) modifiersByItem.set(m.itemId, []);
    modifiersByItem.get(m.itemId)!.push(m);
  }

  const itemsByCategory = new Map<string, MenuItem[]>();
  for (const item of allItems) {
    const full: MenuItem = {
      ...item,
      variants: variantsByItem.get(item.id) ?? [],
      modifiers: modifiersByItem.get(item.id) ?? [],
    };
    if (!itemsByCategory.has(item.categoryId)) itemsByCategory.set(item.categoryId, []);
    itemsByCategory.get(item.categoryId)!.push(full);
  }

  return cats.map((cat) => ({ ...cat, items: itemsByCategory.get(cat.id) ?? [] }));
}

export async function getItemById(itemId: string): Promise<MenuItem | null> {
  const db = await getDb();
  const [item] = await db.select().from(items).where(eq(items.id, itemId)).limit(1);
  if (!item) return null;
  const [variants, modifiers] = await Promise.all([
    db
      .select()
      .from(itemVariants)
      .where(eq(itemVariants.itemId, itemId))
      .orderBy(asc(itemVariants.sortOrder)),
    db
      .select()
      .from(itemModifiers)
      .where(eq(itemModifiers.itemId, itemId))
      .orderBy(asc(itemModifiers.sortOrder)),
  ]);
  return { ...item, variants, modifiers };
}

/** Admin view — includes inactive categories/items too. */
export async function getFullMenuForAdmin(): Promise<MenuCategory[]> {
  const db = await getDb();
  const [cats, allItems, allVariants, allModifiers] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder)),
    db.select().from(items).orderBy(asc(items.sortOrder)),
    db.select().from(itemVariants).orderBy(asc(itemVariants.sortOrder)),
    db.select().from(itemModifiers).orderBy(asc(itemModifiers.sortOrder)),
  ]);

  const variantsByItem = new Map<string, MenuVariant[]>();
  for (const v of allVariants) {
    if (!variantsByItem.has(v.itemId)) variantsByItem.set(v.itemId, []);
    variantsByItem.get(v.itemId)!.push(v);
  }
  const modifiersByItem = new Map<string, MenuModifier[]>();
  for (const m of allModifiers) {
    if (!modifiersByItem.has(m.itemId)) modifiersByItem.set(m.itemId, []);
    modifiersByItem.get(m.itemId)!.push(m);
  }

  const itemsByCategory = new Map<string, MenuItem[]>();
  for (const item of allItems) {
    const full: MenuItem = {
      ...item,
      variants: variantsByItem.get(item.id) ?? [],
      modifiers: modifiersByItem.get(item.id) ?? [],
    };
    if (!itemsByCategory.has(item.categoryId)) itemsByCategory.set(item.categoryId, []);
    itemsByCategory.get(item.categoryId)!.push(full);
  }

  return cats.map((cat) => ({ ...cat, items: itemsByCategory.get(cat.id) ?? [] }));
}
