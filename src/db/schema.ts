import { sql } from "drizzle-orm";
import {
  sqliteTable,
  text,
  integer,
  real,
  uniqueIndex,
  index,
} from "drizzle-orm/sqlite-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const timestamps = {
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
};

// ---------------------------------------------------------------------------
// Menu builder
// ---------------------------------------------------------------------------

export const categories = sqliteTable("categories", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  ...timestamps,
});

export const items = sqliteTable(
  "items",
  {
    id: id(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    // Base/flat price in pence. Used when an item has no S/M/L variants.
    basePrice: integer("base_price").notNull().default(0),
    hasVariants: integer("has_variants", { mode: "boolean" })
      .notNull()
      .default(false),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    photoUrl: text("photo_url"),
    // JSON string array, e.g. ["gluten","dairy"]
    allergenTags: text("allergen_tags").notNull().default("[]"),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("items_category_slug_idx").on(table.categoryId, table.slug),
    index("items_category_id_idx").on(table.categoryId),
  ]
);

// Small / Medium / Large pricing per item — the core "size tiering" gap.
export const itemVariants = sqliteTable(
  "item_variants",
  {
    id: id(),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    sizeLabel: text("size_label").notNull(), // "Small" | "Medium" | "Large"
    price: integer("price").notNull(), // pence
    isDefault: integer("is_default", { mode: "boolean" })
      .notNull()
      .default(false),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("item_variants_item_id_idx").on(table.itemId)]
);

// Rice choice / spice level / extra gravy etc.
export const itemModifiers = sqliteTable(
  "item_modifiers",
  {
    id: id(),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    modifierGroup: text("modifier_group").notNull(), // "Rice choice", "Spice level", ...
    optionLabel: text("option_label").notNull(),
    priceDelta: integer("price_delta").notNull().default(0), // pence, can be 0
    required: integer("required", { mode: "boolean" }).notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("item_modifiers_item_id_idx").on(table.itemId)]
);

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const customers = sqliteTable("customers", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  passwordHash: text("password_hash").notNull(),
  pointsBalance: integer("points_balance").notNull().default(0),
  ...timestamps,
});

export const adminUsers = sqliteTable("admin_users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  ...timestamps,
});

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(), // random session token
    userId: text("user_id").notNull(),
    userType: text("user_type").notNull(), // "customer" | "admin"
    expiresAt: integer("expires_at").notNull(), // epoch ms
    ...timestamps,
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)]
);

// ---------------------------------------------------------------------------
// Orders + loyalty
// ---------------------------------------------------------------------------

export const orders = sqliteTable(
  "orders",
  {
    id: id(),
    customerId: text("customer_id").references(() => customers.id, {
      onDelete: "set null",
    }),
    guestName: text("guest_name"),
    guestEmail: text("guest_email"),
    guestPhone: text("guest_phone"),
    subtotal: integer("subtotal").notNull(), // pence, before discount
    discountAmount: integer("discount_amount").notNull().default(0),
    total: integer("total").notNull(), // pence, after discount
    status: text("status").notNull().default("pending"),
    // pending | preparing | ready | collected | cancelled
    pickupLocation: text("pickup_location").notNull(), // "Harlesden" | "Harrow Road"
    pointsEarned: integer("points_earned").notNull().default(0),
    pointsRedeemed: integer("points_redeemed").notNull().default(0),
    stripeSessionId: text("stripe_session_id"),
    stripePaymentIntent: text("stripe_payment_intent"),
    notes: text("notes"),
    ...timestamps,
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(current_timestamp)`),
  },
  (table) => [
    index("orders_customer_id_idx").on(table.customerId),
    index("orders_status_idx").on(table.status),
    index("orders_stripe_session_idx").on(table.stripeSessionId),
  ]
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: id(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    itemId: text("item_id").references(() => items.id, {
      onDelete: "set null",
    }),
    itemName: text("item_name").notNull(), // snapshot, survives menu edits
    variantId: text("variant_id"),
    variantLabel: text("variant_label"), // "Medium" snapshot
    // JSON array snapshot: [{group,label,priceDelta}]
    modifiersJson: text("modifiers_json").notNull().default("[]"),
    quantity: integer("quantity").notNull().default(1),
    linePrice: integer("line_price").notNull(), // pence, quantity included
  },
  (table) => [index("order_items_order_id_idx").on(table.orderId)]
);

export const loyaltyTransactions = sqliteTable(
  "loyalty_transactions",
  {
    id: id(),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    orderId: text("order_id").references(() => orders.id, {
      onDelete: "set null",
    }),
    pointsChange: integer("points_change").notNull(), // + earn, - redeem
    reason: text("reason").notNull(), // "earn" | "redeem" | "adjust"
    ...timestamps,
  },
  (table) => [index("loyalty_customer_id_idx").on(table.customerId)]
);

// ---------------------------------------------------------------------------
// Staff area: pick-up list + stock tracking (managers and delivery drivers)
// ---------------------------------------------------------------------------

export const staffUsers = sqliteTable("staff_users", {
  id: id(),
  name: text("name").notNull(),
  nameKey: text("name_key").notNull().unique(), // lowercased name, used to sign in
  role: text("role").notNull().default("driver"), // "manager" | "driver"
  pinHash: text("pin_hash").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: integer("locked_until").notNull().default(0), // epoch ms
  ...timestamps,
});

export const stockItems = sqliteTable("stock_items", {
  id: id(),
  name: text("name").notNull(),
  detail: text("detail").notNull().default(""), // pack size, product code
  location: text("location").notNull().default(""), // shop to collect from
  address: text("address").notNull().default(""),
  aisle: text("aisle").notNull().default(""),
  unit: text("unit").notNull().default(""),
  stock: real("stock").notNull().default(0),
  lowAt: real("low_at").notNull().default(1),
  reorderQty: real("reorder_qty").notNull().default(1),
  status: text("status").notNull().default("ok"), // "ok" | "low" | "out"
  qtyNeeded: real("qty_needed").notNull().default(0),
  note: text("note").notNull().default(""),
  updatedAt: integer("updated_at").notNull(), // epoch ms
  updatedBy: text("updated_by").notNull().default(""),
  ...timestamps,
});

export const stockActivity = sqliteTable(
  "stock_activity",
  {
    id: id(),
    type: text("type").notNull(), // out | low | restocked | blocked | added
    itemId: text("item_id").notNull(),
    itemName: text("item_name").notNull(),
    text: text("text").notNull(),
    byName: text("by_name").notNull(),
    at: integer("at").notNull(), // epoch ms
  },
  (table) => [index("stock_activity_at_idx").on(table.at)]
);
