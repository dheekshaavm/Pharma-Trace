import { db } from "./db";
import {
  drugs, drugBatches, suppliers, orders, customers, invoices, invoiceItems, notifications, users,
  type Drug, type InsertDrug, type UpdateDrugRequest,
  type DrugBatch, type InsertDrugBatch, type DrugBatchWithDrug,
  type Supplier, type InsertSupplier, type UpdateSupplierRequest,
  type Order, type InsertOrder, type UpdateOrderRequest, type OrderWithDetails,
  type Customer, type InsertCustomer,
  type Invoice, type InsertInvoice, type InvoiceItem, type InsertInvoiceItem, type InvoiceWithDetails,
  type Notification, type InsertNotification,
  type User, type InsertUser,
} from "@shared/schema";
import { eq, lt, lte, and, gte } from "drizzle-orm";

export interface IStorage {
  // Users
  getUsers(): Promise<User[]>;
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<InsertUser>): Promise<User>;

  // Drugs
  getDrugs(): Promise<Drug[]>;
  getDrug(id: number): Promise<Drug | undefined>;
  createDrug(drug: InsertDrug): Promise<Drug>;
  updateDrug(id: number, updates: UpdateDrugRequest): Promise<Drug>;
  deleteDrug(id: number): Promise<void>;
  adjustStock(id: number, delta: number): Promise<Drug>;

  // Drug Batches
  getDrugBatches(): Promise<DrugBatchWithDrug[]>;
  getDrugBatchesByDrug(drugId: number): Promise<DrugBatch[]>;
  createDrugBatch(batch: InsertDrugBatch): Promise<DrugBatch>;
  updateDrugBatch(id: number, updates: Partial<InsertDrugBatch>): Promise<DrugBatch>;
  deleteDrugBatch(id: number): Promise<void>;
  getExpiringBatches(daysAhead: number): Promise<DrugBatchWithDrug[]>;

  // Suppliers
  getSuppliers(): Promise<Supplier[]>;
  getSupplier(id: number): Promise<Supplier | undefined>;
  createSupplier(supplier: InsertSupplier): Promise<Supplier>;
  updateSupplier(id: number, updates: UpdateSupplierRequest): Promise<Supplier>;
  deleteSupplier(id: number): Promise<void>;

  // Orders
  getOrders(): Promise<OrderWithDetails[]>;
  getOrder(id: number): Promise<OrderWithDetails | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: number, updates: UpdateOrderRequest): Promise<Order>;
  deleteOrder(id: number): Promise<void>;

  // Customers
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: number): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: number, updates: Partial<InsertCustomer>): Promise<Customer>;

  // Invoices
  getInvoices(): Promise<InvoiceWithDetails[]>;
  getInvoice(id: number): Promise<InvoiceWithDetails | undefined>;
  createInvoice(invoice: InsertInvoice, items: InsertInvoiceItem[]): Promise<InvoiceWithDetails>;
  updateInvoiceStatus(id: number, status: string): Promise<Invoice>;

  // Notifications
  getNotifications(): Promise<Notification[]>;
  createNotification(notif: InsertNotification): Promise<Notification>;
  markNotificationRead(id: number): Promise<void>;
  markAllNotificationsRead(): Promise<void>;

  // Analytics
  getLowStockDrugs(): Promise<Drug[]>;
  getReorderSuggestions(): Promise<Array<Drug & { suggestedQty: number }>>;
  getSalesSummary(): Promise<{ totalSales: number; totalInvoices: number; totalTax: number }>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: number, updates: Partial<InsertUser>): Promise<User> {
    const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return user;
  }

  // Drugs
  async getDrugs(): Promise<Drug[]> {
    return await db.select().from(drugs);
  }

  async getDrug(id: number): Promise<Drug | undefined> {
    const [drug] = await db.select().from(drugs).where(eq(drugs.id, id));
    return drug;
  }

  async createDrug(insertDrug: InsertDrug): Promise<Drug> {
    const [drug] = await db.insert(drugs).values(insertDrug).returning();
    return drug;
  }

  async updateDrug(id: number, updates: UpdateDrugRequest): Promise<Drug> {
    const [drug] = await db.update(drugs).set(updates).where(eq(drugs.id, id)).returning();
    return drug;
  }

  async deleteDrug(id: number): Promise<void> {
    await db.delete(drugs).where(eq(drugs.id, id));
  }

  async adjustStock(id: number, delta: number): Promise<Drug> {
    const drug = await this.getDrug(id);
    if (!drug) throw new Error("Drug not found");
    const newStock = drug.currentStock + delta;
    return this.updateDrug(id, { currentStock: Math.max(0, newStock) });
  }

  // Drug Batches
  async getDrugBatches(): Promise<DrugBatchWithDrug[]> {
    const batches = await db.select().from(drugBatches);
    const result: DrugBatchWithDrug[] = [];
    for (const batch of batches) {
      const [drug] = await db.select().from(drugs).where(eq(drugs.id, batch.drugId));
      const supplier = batch.supplierId
        ? (await db.select().from(suppliers).where(eq(suppliers.id, batch.supplierId)))[0]
        : null;
      result.push({ ...batch, drug, supplier });
    }
    return result;
  }

  async getDrugBatchesByDrug(drugId: number): Promise<DrugBatch[]> {
    return await db.select().from(drugBatches).where(eq(drugBatches.drugId, drugId));
  }

  async createDrugBatch(batch: InsertDrugBatch): Promise<DrugBatch> {
    const [created] = await db.insert(drugBatches).values(batch).returning();
    // Update drug stock
    await this.adjustStock(batch.drugId, batch.quantity);
    return created;
  }

  async updateDrugBatch(id: number, updates: Partial<InsertDrugBatch>): Promise<DrugBatch> {
    const [updated] = await db.update(drugBatches).set(updates).where(eq(drugBatches.id, id)).returning();
    return updated;
  }

  async deleteDrugBatch(id: number): Promise<void> {
    const [batch] = await db.select().from(drugBatches).where(eq(drugBatches.id, id));
    if (batch) {
      await this.adjustStock(batch.drugId, -batch.remainingQuantity);
    }
    await db.delete(drugBatches).where(eq(drugBatches.id, id));
  }

  async getExpiringBatches(daysAhead: number): Promise<DrugBatchWithDrug[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() + daysAhead);
    const cutoff = cutoffDate.toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];
    
    const batches = await db.select().from(drugBatches).where(
      and(lte(drugBatches.expiryDate, cutoff), gte(drugBatches.expiryDate, today))
    );
    const result: DrugBatchWithDrug[] = [];
    for (const batch of batches) {
      const [drug] = await db.select().from(drugs).where(eq(drugs.id, batch.drugId));
      const supplier = batch.supplierId
        ? (await db.select().from(suppliers).where(eq(suppliers.id, batch.supplierId)))[0]
        : null;
      result.push({ ...batch, drug, supplier });
    }
    return result;
  }

  // Suppliers
  async getSuppliers(): Promise<Supplier[]> {
    return await db.select().from(suppliers);
  }

  async getSupplier(id: number): Promise<Supplier | undefined> {
    const [supplier] = await db.select().from(suppliers).where(eq(suppliers.id, id));
    return supplier;
  }

  async createSupplier(insertSupplier: InsertSupplier): Promise<Supplier> {
    const [supplier] = await db.insert(suppliers).values(insertSupplier).returning();
    return supplier;
  }

  async updateSupplier(id: number, updates: UpdateSupplierRequest): Promise<Supplier> {
    const [supplier] = await db.update(suppliers).set(updates).where(eq(suppliers.id, id)).returning();
    return supplier;
  }

  async deleteSupplier(id: number): Promise<void> {
    await db.delete(suppliers).where(eq(suppliers.id, id));
  }

  // Orders
  async getOrders(): Promise<OrderWithDetails[]> {
    const allOrders = await db.select().from(orders);
    const result: OrderWithDetails[] = [];
    for (const order of allOrders) {
      const [drug] = await db.select().from(drugs).where(eq(drugs.id, order.drugId));
      const [supplier] = await db.select().from(suppliers).where(eq(suppliers.id, order.supplierId));
      result.push({ ...order, drug, supplier });
    }
    return result;
  }

  async getOrder(id: number): Promise<OrderWithDetails | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    if (!order) return undefined;
    const [drug] = await db.select().from(drugs).where(eq(drugs.id, order.drugId));
    const [supplier] = await db.select().from(suppliers).where(eq(suppliers.id, order.supplierId));
    return { ...order, drug, supplier };
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const [order] = await db.insert(orders).values(insertOrder).returning();
    // Update supplier stats
    await db.update(suppliers)
      .set({ totalOrders: (await this.getSupplier(insertOrder.supplierId))!.totalOrders! + 1 })
      .where(eq(suppliers.id, insertOrder.supplierId));
    return order;
  }

  async updateOrder(id: number, updates: UpdateOrderRequest): Promise<Order> {
    const existing = await this.getOrder(id);
    const [order] = await db.update(orders).set(updates).where(eq(orders.id, id)).returning();
    // If marking as delivered, update supplier delivered count and drug stock
    if (updates.status === 'delivered' && existing?.status !== 'delivered') {
      const sup = await this.getSupplier(order.supplierId);
      if (sup) {
        await db.update(suppliers)
          .set({ deliveredOrders: (sup.deliveredOrders ?? 0) + 1 })
          .where(eq(suppliers.id, order.supplierId));
      }
      await this.adjustStock(order.drugId, order.quantity);
    }
    return order;
  }

  async deleteOrder(id: number): Promise<void> {
    await db.delete(orders).where(eq(orders.id, id));
  }

  // Customers
  async getCustomers(): Promise<Customer[]> {
    return await db.select().from(customers);
  }

  async getCustomer(id: number): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer;
  }

  async createCustomer(insertCustomer: InsertCustomer): Promise<Customer> {
    const [customer] = await db.insert(customers).values(insertCustomer).returning();
    return customer;
  }

  async updateCustomer(id: number, updates: Partial<InsertCustomer>): Promise<Customer> {
    const [customer] = await db.update(customers).set(updates).where(eq(customers.id, id)).returning();
    return customer;
  }

  // Invoices
  async getInvoices(): Promise<InvoiceWithDetails[]> {
    const allInvoices = await db.select().from(invoices);
    const result: InvoiceWithDetails[] = [];
    for (const inv of allInvoices) {
      const customer = inv.customerId
        ? (await db.select().from(customers).where(eq(customers.id, inv.customerId)))[0]
        : null;
      const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, inv.id));
      result.push({ ...inv, customer, items });
    }
    return result;
  }

  async getInvoice(id: number): Promise<InvoiceWithDetails | undefined> {
    const [inv] = await db.select().from(invoices).where(eq(invoices.id, id));
    if (!inv) return undefined;
    const customer = inv.customerId
      ? (await db.select().from(customers).where(eq(customers.id, inv.customerId)))[0]
      : null;
    const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, inv.id));
    return { ...inv, customer, items };
  }

  async createInvoice(invoice: InsertInvoice, items: InsertInvoiceItem[]): Promise<InvoiceWithDetails> {
    const [inv] = await db.insert(invoices).values(invoice).returning();
    const createdItems: InvoiceItem[] = [];
    for (const item of items) {
      const [created] = await db.insert(invoiceItems).values({ ...item, invoiceId: inv.id }).returning();
      createdItems.push(created);
      // Deduct stock
      await this.adjustStock(item.drugId, -item.quantity);
    }
    // Create low stock notifications if needed
    for (const item of items) {
      const drug = await this.getDrug(item.drugId);
      if (drug && drug.currentStock < drug.minimumStock) {
        await this.createNotification({
          type: "low_stock",
          title: "Low Stock Alert",
          message: `${drug.name} stock is low: ${drug.currentStock} units remaining (minimum: ${drug.minimumStock})`,
          isRead: false,
          relatedId: drug.id,
          relatedType: "drug",
        });
      }
    }
    const customer = inv.customerId
      ? (await db.select().from(customers).where(eq(customers.id, inv.customerId)))[0]
      : null;
    return { ...inv, customer, items: createdItems };
  }

  async updateInvoiceStatus(id: number, status: string): Promise<Invoice> {
    const [inv] = await db.update(invoices).set({ status }).where(eq(invoices.id, id)).returning();
    return inv;
  }

  // Notifications
  async getNotifications(): Promise<Notification[]> {
    return await db.select().from(notifications);
  }

  async createNotification(notif: InsertNotification): Promise<Notification> {
    const [created] = await db.insert(notifications).values(notif).returning();
    return created;
  }

  async markNotificationRead(id: number): Promise<void> {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
  }

  async markAllNotificationsRead(): Promise<void> {
    await db.update(notifications).set({ isRead: true });
  }

  // Analytics
  async getLowStockDrugs(): Promise<Drug[]> {
    const allDrugs = await db.select().from(drugs);
    return allDrugs.filter(d => d.currentStock < d.minimumStock);
  }

  async getReorderSuggestions(): Promise<Array<Drug & { suggestedQty: number }>> {
    const lowStock = await this.getLowStockDrugs();
    return lowStock.map(d => ({
      ...d,
      suggestedQty: Math.max(d.reorderQuantity ?? 50, d.minimumStock * 2 - d.currentStock),
    }));
  }

  async getSalesSummary(): Promise<{ totalSales: number; totalInvoices: number; totalTax: number }> {
    const allInvoices = await db.select().from(invoices);
    return {
      totalSales: allInvoices.reduce((a, i) => a + Number(i.grandTotal), 0),
      totalInvoices: allInvoices.length,
      totalTax: allInvoices.reduce((a, i) => a + Number(i.taxAmount), 0),
    };
  }
}

export const storage = new DatabaseStorage();
