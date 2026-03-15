import type { Express, Request, Response, NextFunction } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import bcrypt from "bcryptjs";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";

declare module "express-session" {
  interface SessionData {
    userId: number;
    role: string;
  }
}

const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  if (!req.session.userId) return res.status(401).json({ message: "Unauthorized" });
  next();
};

const requireRole = (...roles: string[]) => (req: Request, res: Response, next: NextFunction) => {
  if (!req.session.userId) return res.status(401).json({ message: "Unauthorized" });
  if (!roles.includes(req.session.role ?? "")) return res.status(403).json({ message: "Forbidden" });
  next();
};

async function generateInvoiceNumber(): Promise<string> {
  const now = new Date();
  const prefix = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const count = Math.floor(Math.random() * 90000) + 10000;
  return `${prefix}-${count}`;
}

async function seedDatabase() {
  const existingDrugs = await storage.getDrugs();
  if (existingDrugs.length > 0) return;

  // Create default admin user
  const hashed = await bcrypt.hash("admin123", 10);
  await storage.createUser({ username: "admin", password: hashed, role: "admin", fullName: "Admin User", email: "admin@pharmacy.com", isActive: true });
  await storage.createUser({ username: "pharmacist", password: await bcrypt.hash("pharm123", 10), role: "pharmacist", fullName: "Dr. Sarah Wilson", email: "sarah@pharmacy.com", isActive: true });
  await storage.createUser({ username: "staff", password: await bcrypt.hash("staff123", 10), role: "staff", fullName: "John Clerk", email: "john@pharmacy.com", isActive: true });

  const s1 = await storage.createSupplier({ name: "PharmaCorp Industries", contactPerson: "Jane Doe", email: "orders@pharmacorp.com", phone: "+1-555-0198", address: "123 Health Ave, Medical City", rating: "4.8", totalOrders: 12, deliveredOrders: 11 });
  const s2 = await storage.createSupplier({ name: "MedLife Supplies", contactPerson: "John Smith", email: "sales@medlife.com", phone: "+1-555-0245", address: "456 Wellness Blvd, Care Town", rating: "4.5", totalOrders: 8, deliveredOrders: 7 });
  const s3 = await storage.createSupplier({ name: "GlobalMed Co.", contactPerson: "Alice Brown", email: "procurement@globalmed.com", phone: "+1-555-0377", address: "789 Pharma St, HealthVille", rating: "4.2", totalOrders: 5, deliveredOrders: 4 });

  const drugs = [
    { name: "Amoxicillin 500mg", sku: "AMOX-500", category: "Antibiotics", description: "Broad-spectrum antibiotic", currentStock: 150, minimumStock: 50, unitPrice: "12.50", manufacturer: "PharmaCorp", expiryDate: new Date("2027-06-30"), reorderQuantity: 100 },
    { name: "Ibuprofen 400mg", sku: "IBUP-400", category: "Pain Relief", description: "Anti-inflammatory analgesic", currentStock: 20, minimumStock: 100, unitPrice: "5.00", manufacturer: "MedLife", expiryDate: new Date("2026-03-15"), reorderQuantity: 200 },
    { name: "Metformin 850mg", sku: "MET-850", category: "Diabetes", description: "Oral diabetes medication", currentStock: 80, minimumStock: 60, unitPrice: "8.75", manufacturer: "GlobalMed", expiryDate: new Date("2027-12-31"), reorderQuantity: 150 },
    { name: "Atorvastatin 20mg", sku: "ATOR-20", category: "Cardiovascular", description: "Cholesterol-lowering medication", currentStock: 5, minimumStock: 40, unitPrice: "15.00", manufacturer: "PharmaCorp", expiryDate: new Date("2026-02-28"), reorderQuantity: 80 },
    { name: "Paracetamol 500mg", sku: "PARA-500", category: "Pain Relief", description: "Fever and pain relief", currentStock: 300, minimumStock: 100, unitPrice: "3.25", manufacturer: "MedLife", expiryDate: new Date("2027-08-31"), reorderQuantity: 250 },
    { name: "Omeprazole 20mg", sku: "OMEP-20", category: "Gastro", description: "Proton pump inhibitor", currentStock: 45, minimumStock: 50, unitPrice: "9.50", manufacturer: "GlobalMed", expiryDate: new Date("2026-05-31"), reorderQuantity: 100 },
    { name: "Cetirizine 10mg", sku: "CET-10", category: "Allergy", description: "Antihistamine", currentStock: 120, minimumStock: 60, unitPrice: "6.00", manufacturer: "PharmaCorp", expiryDate: new Date("2027-09-30"), reorderQuantity: 120 },
    { name: "Losartan 50mg", sku: "LOS-50", category: "Cardiovascular", description: "Blood pressure medication", currentStock: 35, minimumStock: 50, unitPrice: "11.00", manufacturer: "GlobalMed", expiryDate: new Date("2027-04-30"), reorderQuantity: 100 },
  ];

  const createdDrugs: any[] = [];
  for (const d of drugs) {
    const drug = await storage.createDrug({ ...d, expiryDate: d.expiryDate.toISOString().split('T')[0] } as any);
    createdDrugs.push(drug);
  }

  // Batches
  await storage.createDrugBatch({ drugId: createdDrugs[0].id, batchNumber: "BATCH-2024-001", quantity: 150, remainingQuantity: 150, manufacturingDate: "2024-01-15", expiryDate: "2027-06-30", unitPrice: "10.00", supplierId: s1.id });
  await storage.createDrugBatch({ drugId: createdDrugs[1].id, batchNumber: "BATCH-2024-002", quantity: 200, remainingQuantity: 20, manufacturingDate: "2023-09-10", expiryDate: "2026-03-15", unitPrice: "4.00", supplierId: s2.id });
  await storage.createDrugBatch({ drugId: createdDrugs[2].id, batchNumber: "BATCH-2024-003", quantity: 100, remainingQuantity: 80, manufacturingDate: "2024-03-01", expiryDate: "2027-12-31", unitPrice: "7.50", supplierId: s3.id });

  // Orders
  await storage.createOrder({ drugId: createdDrugs[1].id, supplierId: s2.id, quantity: 200, status: "pending", expectedDeliveryDate: "2026-04-01" });
  await storage.createOrder({ drugId: createdDrugs[3].id, supplierId: s1.id, quantity: 80, status: "processing", expectedDeliveryDate: "2026-03-25" });
  await storage.createOrder({ drugId: createdDrugs[5].id, supplierId: s3.id, quantity: 100, status: "delivered", expectedDeliveryDate: "2026-03-10", deliveredDate: "2026-03-09" });

  // Customers
  const c1 = await storage.createCustomer({ name: "Emily Carter", phone: "+1-555-1001", email: "emily@mail.com", address: "12 Oak Street" });
  const c2 = await storage.createCustomer({ name: "Robert Hughes", phone: "+1-555-1002", email: "robert@mail.com", address: "45 Pine Ave" });

  // Sample Invoices
  const inv1 = await storage.createInvoice(
    { invoiceNumber: "INV-202603-10001", customerId: c1.id, subtotal: "25.00", taxRate: "10", taxAmount: "2.50", grandTotal: "27.50", status: "paid", notes: "Walk-in customer", createdBy: 1 },
    [
      { invoiceId: 0, drugId: createdDrugs[0].id, drugName: createdDrugs[0].name, quantity: 2, unitPrice: "12.50", totalPrice: "25.00" }
    ]
  );
  await storage.createInvoice(
    { invoiceNumber: "INV-202603-10002", customerId: c2.id, subtotal: "16.25", taxRate: "10", taxAmount: "1.63", grandTotal: "17.88", status: "paid", notes: "", createdBy: 2 },
    [
      { invoiceId: 0, drugId: createdDrugs[4].id, drugName: createdDrugs[4].name, quantity: 5, unitPrice: "3.25", totalPrice: "16.25" }
    ]
  );

  // Seed notifications
  await storage.createNotification({ type: "low_stock", title: "Low Stock Alert", message: "Ibuprofen 400mg is below minimum stock level", isRead: false, relatedId: createdDrugs[1].id, relatedType: "drug" });
  await storage.createNotification({ type: "low_stock", title: "Low Stock Alert", message: "Atorvastatin 20mg is critically low (5 units)", isRead: false, relatedId: createdDrugs[3].id, relatedType: "drug" });
  await storage.createNotification({ type: "expiring", title: "Expiring Soon", message: "Ibuprofen Batch BATCH-2024-002 expires on 2026-03-15", isRead: false, relatedId: createdDrugs[1].id, relatedType: "batch" });
  await storage.createNotification({ type: "order_update", title: "Order Delivered", message: "Order for Omeprazole 20mg has been delivered", isRead: true, relatedId: null, relatedType: "order" });
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  const PgSession = connectPgSimple(session);

  app.use(session({
    store: new PgSession({ pool, tableName: "user_sessions", createTableIfMissing: true }),
    secret: process.env.SESSION_SECRET || "pharmacy-secret-key-2024",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 },
  }));

  seedDatabase().catch(console.error);

  // ===== AUTH =====
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await storage.getUserByUsername(username);
      if (!user || !user.isActive) return res.status(401).json({ message: "Invalid credentials" });
      const valid = await bcrypt.compare(password, user.password);
      if (!valid) return res.status(401).json({ message: "Invalid credentials" });
      req.session.userId = user.id;
      req.session.role = user.role;
      res.json({ id: user.id, username: user.username, role: user.role, fullName: user.fullName, email: user.email });
    } catch (e) {
      res.status(500).json({ message: "Login error" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => res.json({ message: "Logged out" }));
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) return res.json(null);
    const user = await storage.getUser(req.session.userId);
    if (!user) return res.json(null);
    res.json({ id: user.id, username: user.username, role: user.role, fullName: user.fullName, email: user.email });
  });

  // ===== USERS (admin only) =====
  app.get("/api/users", requireAuth, requireRole("admin"), async (req, res) => {
    const allUsers = await storage.getUsers();
    res.json(allUsers.map(u => ({ ...u, password: undefined })));
  });

  app.post("/api/users", requireAuth, requireRole("admin"), async (req, res) => {
    try {
      const { username, password, role, fullName, email } = req.body;
      const hashed = await bcrypt.hash(password, 10);
      const user = await storage.createUser({ username, password: hashed, role, fullName, email, isActive: true });
      res.status(201).json({ ...user, password: undefined });
    } catch (e) {
      res.status(400).json({ message: "Failed to create user" });
    }
  });

  app.put("/api/users/:id", requireAuth, requireRole("admin"), async (req, res) => {
    try {
      const updates: any = { ...req.body };
      if (updates.password) updates.password = await bcrypt.hash(updates.password, 10);
      const user = await storage.updateUser(Number(req.params.id), updates);
      res.json({ ...user, password: undefined });
    } catch (e) {
      res.status(400).json({ message: "Failed to update user" });
    }
  });

  // ===== DRUGS =====
  app.get("/api/drugs", requireAuth, async (req, res) => {
    res.json(await storage.getDrugs());
  });

  app.get("/api/drugs/:id", requireAuth, async (req, res) => {
    const item = await storage.getDrug(Number(req.params.id));
    if (!item) return res.status(404).json({ message: "Drug not found" });
    res.json(item);
  });

  app.post("/api/drugs", requireAuth, requireRole("admin", "pharmacist"), async (req, res) => {
    try {
      const body = { ...req.body, currentStock: Number(req.body.currentStock || 0), minimumStock: Number(req.body.minimumStock || 10), unitPrice: String(req.body.unitPrice), reorderQuantity: Number(req.body.reorderQuantity || 50) };
      res.status(201).json(await storage.createDrug(body));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.put("/api/drugs/:id", requireAuth, requireRole("admin", "pharmacist"), async (req, res) => {
    try {
      const body = { ...req.body };
      if (body.currentStock !== undefined) body.currentStock = Number(body.currentStock);
      if (body.minimumStock !== undefined) body.minimumStock = Number(body.minimumStock);
      if (body.unitPrice !== undefined) body.unitPrice = String(body.unitPrice);
      if (body.reorderQuantity !== undefined) body.reorderQuantity = Number(body.reorderQuantity);
      res.json(await storage.updateDrug(Number(req.params.id), body));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.delete("/api/drugs/:id", requireAuth, requireRole("admin"), async (req, res) => {
    await storage.deleteDrug(Number(req.params.id));
    res.status(204).end();
  });

  // ===== DRUG BATCHES =====
  app.get("/api/batches", requireAuth, async (req, res) => {
    res.json(await storage.getDrugBatches());
  });

  app.get("/api/batches/expiring", requireAuth, async (req, res) => {
    const days = Number(req.query.days || 90);
    res.json(await storage.getExpiringBatches(days));
  });

  app.get("/api/batches/by-drug/:drugId", requireAuth, async (req, res) => {
    res.json(await storage.getDrugBatchesByDrug(Number(req.params.drugId)));
  });

  app.post("/api/batches", requireAuth, requireRole("admin", "pharmacist"), async (req, res) => {
    try {
      const body = { ...req.body, drugId: Number(req.body.drugId), quantity: Number(req.body.quantity), remainingQuantity: Number(req.body.remainingQuantity || req.body.quantity), unitPrice: String(req.body.unitPrice), supplierId: req.body.supplierId ? Number(req.body.supplierId) : null };
      res.status(201).json(await storage.createDrugBatch(body));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.put("/api/batches/:id", requireAuth, requireRole("admin", "pharmacist"), async (req, res) => {
    try {
      const body = { ...req.body };
      if (body.quantity !== undefined) body.quantity = Number(body.quantity);
      if (body.remainingQuantity !== undefined) body.remainingQuantity = Number(body.remainingQuantity);
      if (body.unitPrice !== undefined) body.unitPrice = String(body.unitPrice);
      res.json(await storage.updateDrugBatch(Number(req.params.id), body));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.delete("/api/batches/:id", requireAuth, requireRole("admin", "pharmacist"), async (req, res) => {
    await storage.deleteDrugBatch(Number(req.params.id));
    res.status(204).end();
  });

  // ===== SUPPLIERS =====
  app.get("/api/suppliers", requireAuth, async (req, res) => {
    res.json(await storage.getSuppliers());
  });

  app.post("/api/suppliers", requireAuth, requireRole("admin", "pharmacist"), async (req, res) => {
    try { res.status(201).json(await storage.createSupplier(req.body)); }
    catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.put("/api/suppliers/:id", requireAuth, requireRole("admin", "pharmacist"), async (req, res) => {
    try { res.json(await storage.updateSupplier(Number(req.params.id), req.body)); }
    catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.delete("/api/suppliers/:id", requireAuth, requireRole("admin"), async (req, res) => {
    await storage.deleteSupplier(Number(req.params.id));
    res.status(204).end();
  });

  // ===== ORDERS =====
  app.get("/api/orders", requireAuth, async (req, res) => {
    res.json(await storage.getOrders());
  });

  app.post("/api/orders", requireAuth, requireRole("admin", "pharmacist"), async (req, res) => {
    try {
      const body = { ...req.body, drugId: Number(req.body.drugId), supplierId: Number(req.body.supplierId), quantity: Number(req.body.quantity) };
      res.status(201).json(await storage.createOrder(body));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.put("/api/orders/:id", requireAuth, requireRole("admin", "pharmacist"), async (req, res) => {
    try {
      const body = { ...req.body };
      if (body.drugId) body.drugId = Number(body.drugId);
      if (body.supplierId) body.supplierId = Number(body.supplierId);
      if (body.quantity) body.quantity = Number(body.quantity);
      res.json(await storage.updateOrder(Number(req.params.id), body));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.delete("/api/orders/:id", requireAuth, requireRole("admin"), async (req, res) => {
    await storage.deleteOrder(Number(req.params.id));
    res.status(204).end();
  });

  // ===== CUSTOMERS =====
  app.get("/api/customers", requireAuth, async (req, res) => {
    res.json(await storage.getCustomers());
  });

  app.post("/api/customers", requireAuth, async (req, res) => {
    try { res.status(201).json(await storage.createCustomer(req.body)); }
    catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.put("/api/customers/:id", requireAuth, async (req, res) => {
    try { res.json(await storage.updateCustomer(Number(req.params.id), req.body)); }
    catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  // ===== INVOICES (Billing) =====
  app.get("/api/invoices", requireAuth, async (req, res) => {
    res.json(await storage.getInvoices());
  });

  app.get("/api/invoices/:id", requireAuth, async (req, res) => {
    const inv = await storage.getInvoice(Number(req.params.id));
    if (!inv) return res.status(404).json({ message: "Invoice not found" });
    res.json(inv);
  });

  app.post("/api/invoices", requireAuth, async (req, res) => {
    try {
      const { items, customerId, taxRate = 10, notes } = req.body;
      const subtotal = items.reduce((a: number, i: any) => a + Number(i.unitPrice) * Number(i.quantity), 0);
      const taxAmount = (subtotal * Number(taxRate)) / 100;
      const grandTotal = subtotal + taxAmount;
      const invoiceNumber = await generateInvoiceNumber();
      const inv = await storage.createInvoice(
        { invoiceNumber, customerId: customerId ? Number(customerId) : null, subtotal: String(subtotal.toFixed(2)), taxRate: String(taxRate), taxAmount: String(taxAmount.toFixed(2)), grandTotal: String(grandTotal.toFixed(2)), status: "paid", notes: notes || "", createdBy: req.session.userId },
        items.map((i: any) => ({ invoiceId: 0, drugId: Number(i.drugId), drugName: i.drugName, quantity: Number(i.quantity), unitPrice: String(Number(i.unitPrice).toFixed(2)), totalPrice: String((Number(i.unitPrice) * Number(i.quantity)).toFixed(2)) }))
      );
      res.status(201).json(inv);
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.put("/api/invoices/:id/status", requireAuth, requireRole("admin"), async (req, res) => {
    try { res.json(await storage.updateInvoiceStatus(Number(req.params.id), req.body.status)); }
    catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  // ===== NOTIFICATIONS =====
  app.get("/api/notifications", requireAuth, async (req, res) => {
    res.json(await storage.getNotifications());
  });

  app.put("/api/notifications/:id/read", requireAuth, async (req, res) => {
    await storage.markNotificationRead(Number(req.params.id));
    res.json({ success: true });
  });

  app.put("/api/notifications/read-all", requireAuth, async (req, res) => {
    await storage.markAllNotificationsRead();
    res.json({ success: true });
  });

  // ===== ANALYTICS =====
  app.get("/api/analytics/low-stock", requireAuth, async (req, res) => {
    res.json(await storage.getLowStockDrugs());
  });

  app.get("/api/analytics/reorder-suggestions", requireAuth, async (req, res) => {
    res.json(await storage.getReorderSuggestions());
  });

  app.get("/api/analytics/sales-summary", requireAuth, async (req, res) => {
    res.json(await storage.getSalesSummary());
  });

  return httpServer;
}
