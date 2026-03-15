import { pgTable, text, serial, integer, timestamp, numeric, date, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ===== USERS =====
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("staff"),
  fullName: text("full_name").notNull(),
  email: text("email"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// ===== DRUGS =====
export const drugs = pgTable("drugs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sku: text("sku").notNull().unique(),
  category: text("category").notNull(),
  description: text("description"),
  currentStock: integer("current_stock").notNull().default(0),
  minimumStock: integer("minimum_stock").notNull().default(10),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  manufacturer: text("manufacturer").notNull(),
  expiryDate: date("expiry_date"),
  reorderQuantity: integer("reorder_quantity").default(50),
});

// ===== DRUG BATCHES =====
export const drugBatches = pgTable("drug_batches", {
  id: serial("id").primaryKey(),
  drugId: integer("drug_id").notNull(),
  batchNumber: text("batch_number").notNull(),
  quantity: integer("quantity").notNull(),
  remainingQuantity: integer("remaining_quantity").notNull(),
  manufacturingDate: date("manufacturing_date"),
  expiryDate: date("expiry_date").notNull(),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  supplierId: integer("supplier_id"),
  receivedAt: timestamp("received_at").defaultNow(),
});

// ===== SUPPLIERS =====
export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  contactPerson: text("contact_person"),
  email: text("email").notNull(),
  phone: text("phone"),
  address: text("address"),
  rating: numeric("rating", { precision: 3, scale: 1 }).default("5.0"),
  totalOrders: integer("total_orders").default(0),
  deliveredOrders: integer("delivered_orders").default(0),
  leadTimeDays: integer("lead_time_days"),
  notes: text("notes"),
});

// ===== ORDERS =====
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  drugId: integer("drug_id").notNull(),
  supplierId: integer("supplier_id").notNull(),
  quantity: integer("quantity").notNull(),
  unitCost: numeric("unit_cost", { precision: 10, scale: 2 }),
  status: text("status").notNull().default("pending"),
  orderDate: timestamp("order_date").defaultNow(),
  expectedDeliveryDate: date("expected_delivery_date"),
  deliveredDate: date("delivered_date"),
  notes: text("notes"),
});

// ===== CUSTOMERS =====
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ===== INVOICES =====
export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  customerId: integer("customer_id"),
  subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
  taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).default("0"),
  taxAmount: numeric("tax_amount", { precision: 10, scale: 2 }).notNull(),
  grandTotal: numeric("grand_total", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default("paid"),
  notes: text("notes"),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ===== INVOICE ITEMS =====
export const invoiceItems = pgTable("invoice_items", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id").notNull(),
  drugId: integer("drug_id").notNull(),
  drugName: text("drug_name").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  totalPrice: numeric("total_price", { precision: 10, scale: 2 }).notNull(),
});

// ===== NOTIFICATIONS =====
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false),
  relatedId: integer("related_id"),
  relatedType: text("related_type"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ===== RELATIONS =====
export const ordersRelations = relations(orders, ({ one }) => ({
  drug: one(drugs, { fields: [orders.drugId], references: [drugs.id] }),
  supplier: one(suppliers, { fields: [orders.supplierId], references: [suppliers.id] }),
}));

export const drugsRelations = relations(drugs, ({ many }) => ({
  orders: many(orders),
  batches: many(drugBatches),
  invoiceItems: many(invoiceItems),
}));

export const suppliersRelations = relations(suppliers, ({ many }) => ({
  orders: many(orders),
  batches: many(drugBatches),
}));

export const drugBatchesRelations = relations(drugBatches, ({ one }) => ({
  drug: one(drugs, { fields: [drugBatches.drugId], references: [drugs.id] }),
  supplier: one(suppliers, { fields: [drugBatches.supplierId], references: [suppliers.id] }),
}));

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  customer: one(customers, { fields: [invoices.customerId], references: [customers.id] }),
  items: many(invoiceItems),
}));

export const invoiceItemsRelations = relations(invoiceItems, ({ one }) => ({
  invoice: one(invoices, { fields: [invoiceItems.invoiceId], references: [invoices.id] }),
  drug: one(drugs, { fields: [invoiceItems.drugId], references: [drugs.id] }),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  invoices: many(invoices),
}));

// ===== INSERT SCHEMAS =====
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertDrugSchema = createInsertSchema(drugs).omit({ id: true });
export const insertDrugBatchSchema = createInsertSchema(drugBatches).omit({ id: true, receivedAt: true });
export const insertSupplierSchema = createInsertSchema(suppliers).omit({ id: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, orderDate: true });
export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true, createdAt: true });
export const insertInvoiceSchema = createInsertSchema(invoices).omit({ id: true, createdAt: true });
export const insertInvoiceItemSchema = createInsertSchema(invoiceItems).omit({ id: true });
export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true, createdAt: true });

// ===== TYPES =====
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Drug = typeof drugs.$inferSelect;
export type InsertDrug = z.infer<typeof insertDrugSchema>;
export type UpdateDrugRequest = Partial<InsertDrug>;

export type DrugBatch = typeof drugBatches.$inferSelect;
export type InsertDrugBatch = z.infer<typeof insertDrugBatchSchema>;

export type Supplier = typeof suppliers.$inferSelect;
export type InsertSupplier = z.infer<typeof insertSupplierSchema>;
export type UpdateSupplierRequest = Partial<InsertSupplier>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type UpdateOrderRequest = Partial<InsertOrder>;
export type OrderWithDetails = Order & { drug?: Drug; supplier?: Supplier };

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;

export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type InvoiceItem = typeof invoiceItems.$inferSelect;
export type InsertInvoiceItem = z.infer<typeof insertInvoiceItemSchema>;
export type InvoiceWithDetails = Invoice & { customer?: Customer | null; items?: InvoiceItem[] };

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

export type DrugBatchWithDrug = DrugBatch & { drug?: Drug; supplier?: Supplier | null };
