import { db } from "./db";
import {
  drugs,
  suppliers,
  orders,
  type Drug,
  type InsertDrug,
  type UpdateDrugRequest,
  type Supplier,
  type InsertSupplier,
  type UpdateSupplierRequest,
  type Order,
  type InsertOrder,
  type UpdateOrderRequest,
  type OrderWithDetails
} from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IStorage {
  // Drugs
  getDrugs(): Promise<Drug[]>;
  getDrug(id: number): Promise<Drug | undefined>;
  createDrug(drug: InsertDrug): Promise<Drug>;
  updateDrug(id: number, updates: UpdateDrugRequest): Promise<Drug>;
  deleteDrug(id: number): Promise<void>;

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
}

export class DatabaseStorage implements IStorage {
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
    const result = await db.query.orders.findMany({
      with: {
        drug: true,
        supplier: true
      }
    });
    return result as unknown as OrderWithDetails[]; // Using unknown intermediate since we didn't setup strict relations in Drizzle yet, we'll manually join or fetch if with fails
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
    return order;
  }

  async updateOrder(id: number, updates: UpdateOrderRequest): Promise<Order> {
    const [order] = await db.update(orders).set(updates).where(eq(orders.id, id)).returning();
    return order;
  }

  async deleteOrder(id: number): Promise<void> {
    await db.delete(orders).where(eq(orders.id, id));
  }
}

export const storage = new DatabaseStorage();
