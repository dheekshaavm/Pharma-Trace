import { pgTable, text, serial, integer, timestamp, numeric, date } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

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
});

export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  contactPerson: text("contact_person"),
  email: text("email").notNull(),
  phone: text("phone"),
  address: text("address"),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  drugId: integer("drug_id").notNull(),
  supplierId: integer("supplier_id").notNull(),
  quantity: integer("quantity").notNull(),
  status: text("status").notNull().default("pending"),
  orderDate: timestamp("order_date").defaultNow(),
  expectedDeliveryDate: date("expected_delivery_date"),
});

export const ordersRelations = relations(orders, ({ one }) => ({
  drug: one(drugs, {
    fields: [orders.drugId],
    references: [drugs.id],
  }),
  supplier: one(suppliers, {
    fields: [orders.supplierId],
    references: [suppliers.id],
  }),
}));

export const drugsRelations = relations(drugs, ({ many }) => ({
  orders: many(orders),
}));

export const suppliersRelations = relations(suppliers, ({ many }) => ({
  orders: many(orders),
}));

export const insertDrugSchema = createInsertSchema(drugs).omit({ id: true });
export const insertSupplierSchema = createInsertSchema(suppliers).omit({ id: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, orderDate: true });

export type Drug = typeof drugs.$inferSelect;
export type InsertDrug = z.infer<typeof insertDrugSchema>;
export type UpdateDrugRequest = Partial<InsertDrug>;

export type Supplier = typeof suppliers.$inferSelect;
export type InsertSupplier = z.infer<typeof insertSupplierSchema>;
export type UpdateSupplierRequest = Partial<InsertSupplier>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type UpdateOrderRequest = Partial<InsertOrder>;

export type OrderWithDetails = Order & {
  drug?: Drug;
  supplier?: Supplier;
};