import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { PRODUCT_STATUSES, type ProductImage, type Size } from "@/data/products";

export const orderStatus = pgEnum("order_status", [
  "pending_payment",
  "paid",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
]);

export const deliveryMethod = pgEnum("delivery_method", ["ship", "pickup"]);

export const reservationStatus = pgEnum("reservation_status", ["held", "committed", "released"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

/**
 * Physical stock per SKU (product + size). Availability is
 * `on_hand - sum(active held reservations)`, computed under a row lock.
 * `on_hand` may go negative only when a payment lands after its hold expired
 * and the stock was taken meanwhile; such orders are flagged `stock_issue`.
 */
export const inventory = pgTable("inventory", {
  sku: text("sku").primaryKey(),
  productId: text("product_id").notNull(),
  size: text("size").notNull(),
  onHand: integer("on_hand").notNull().default(0),
  ...timestamps,
});

const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => "bytea",
});

export const productStatus = pgEnum("product_status", PRODUCT_STATUSES);

/** The catalog, edited in /admin/products. Prices are integer paise. */
export const products = pgTable(
  "products",
  {
    id: text("id").primaryKey(), // "cw-001"; also the prefix of its SKUs
    code: text("code").notNull(), // "CW-001"
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    nameNative: text("name_native"),
    collection: text("collection").notNull().default("launch-drop"),
    pricePaise: integer("price_paise").notNull(),
    compareAtPaise: integer("compare_at_paise"),
    status: productStatus("status").notNull().default("hidden"),
    shipsBy: text("ships_by"),
    sizes: jsonb("sizes").$type<Size[]>().notNull(),
    images: jsonb("images").$type<ProductImage[]>().notNull().default(sql`'[]'::jsonb`),
    story: text("story").notNull().default(""),
    fabric: text("fabric").notNull().default(""),
    position: integer("position").notNull().default(0),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("products_slug_uq").on(t.slug),
    uniqueIndex("products_code_uq").on(t.code),
    check("products_price_ck", sql`${t.pricePaise} >= 0 and (${t.compareAtPaise} is null or ${t.compareAtPaise} >= 0)`),
  ],
);

/** Product photos uploaded in the admin, served at /img/<id>. Ids are random, so a URL never changes meaning. */
export const images = pgTable(
  "images",
  {
    id: text("id").primaryKey(),
    contentType: text("content_type").notNull(),
    bytes: integer("bytes").notNull(),
    data: bytea("data").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("images_type_ck", sql`${t.contentType} in ('image/jpeg', 'image/png', 'image/webp')`)],
);

export type Address = {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
};

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    publicId: text("public_id").notNull(),
    number: text("number").notNull(),
    status: orderStatus("status").notNull().default("pending_payment"),
    customerName: text("customer_name").notNull(),
    phone: text("phone").notNull(),
    email: text("email").notNull(),
    address: jsonb("address").$type<Address | null>(),
    deliveryMethod: deliveryMethod("delivery_method").notNull(),
    note: text("note"),
    subtotalPaise: integer("subtotal_paise").notNull(),
    shippingPaise: integer("shipping_paise").notNull(),
    totalPaise: integer("total_paise").notNull(),
    razorpayOrderId: text("razorpay_order_id"),
    razorpayPaymentId: text("razorpay_payment_id"),
    trackingUrl: text("tracking_url"),
    stockIssue: boolean("stock_issue").notNull().default(false),
    // HMAC of the client IP, used only for abuse limits. Never the raw IP.
    ipHash: text("ip_hash"),
    holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    packedAt: timestamp("packed_at", { withTimezone: true }),
    shippedAt: timestamp("shipped_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    refundedAt: timestamp("refunded_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("orders_public_id_uq").on(t.publicId),
    uniqueIndex("orders_number_uq").on(t.number),
    uniqueIndex("orders_razorpay_order_id_uq").on(t.razorpayOrderId),
    uniqueIndex("orders_razorpay_payment_id_uq").on(t.razorpayPaymentId),
    index("orders_status_idx").on(t.status, t.createdAt),
    index("orders_ip_hash_idx").on(t.ipHash, t.createdAt),
    check("orders_amounts_ck", sql`${t.subtotalPaise} >= 0 and ${t.shippingPaise} >= 0 and ${t.totalPaise} = ${t.subtotalPaise} + ${t.shippingPaise}`),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    sku: text("sku")
      .notNull()
      .references(() => inventory.sku),
    productId: text("product_id").notNull(),
    productCode: text("product_code").notNull(),
    productName: text("product_name").notNull(),
    size: text("size").notNull(),
    qty: integer("qty").notNull(),
    unitPaise: integer("unit_paise").notNull(),
  },
  (t) => [
    index("order_items_order_idx").on(t.orderId),
    check("order_items_qty_ck", sql`${t.qty} > 0`),
    check("order_items_unit_ck", sql`${t.unitPaise} >= 0`),
  ],
);

export const reservations = pgTable(
  "reservations",
  {
    id: serial("id").primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    sku: text("sku")
      .notNull()
      .references(() => inventory.sku),
    qty: integer("qty").notNull(),
    status: reservationStatus("status").notNull().default("held"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (t) => [
    index("reservations_sku_active_idx").on(t.sku, t.status, t.expiresAt),
    index("reservations_order_idx").on(t.orderId),
    check("reservations_qty_ck", sql`${t.qty} > 0`),
  ],
);

export const waitlist = pgTable(
  "waitlist",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    phone: text("phone"),
    productInterest: text("product_interest"),
    ipHash: text("ip_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("waitlist_email_uq").on(t.email), index("waitlist_ip_idx").on(t.ipHash, t.createdAt)],
);

export const webhookEvents = pgTable("webhook_events", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: serial("id").primaryKey(),
    ipHash: text("ip_hash").notNull(),
    success: boolean("success").notNull(),
    attemptedAt: timestamp("attempted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("login_attempts_ip_idx").on(t.ipHash, t.attemptedAt)],
);

export type ProductRow = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type OrderStatus = (typeof orderStatus.enumValues)[number];
