import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

async function seedDatabase() {
  const existingDrugs = await storage.getDrugs();
  if (existingDrugs.length === 0) {
    const s1 = await storage.createSupplier({
      name: "PharmaCorp Industries",
      contactPerson: "Jane Doe",
      email: "orders@pharmacorp.com",
      phone: "+1-555-0198",
      address: "123 Health Ave, Medical City",
    });
    const s2 = await storage.createSupplier({
      name: "MedLife Supplies",
      contactPerson: "John Smith",
      email: "sales@medlife.com",
      phone: "+1-555-0245",
      address: "456 Wellness Blvd, Care Town",
    });

    const d1 = await storage.createDrug({
      name: "Amoxicillin",
      sku: "AMOX-250",
      category: "Antibiotics",
      description: "Amoxicillin 250mg capsules",
      currentStock: 150,
      minimumStock: 50,
      unitPrice: "12.50",
      manufacturer: "PharmaCorp",
      expiryDate: new Date("2026-12-31"),
    });

    const d2 = await storage.createDrug({
      name: "Ibuprofen",
      sku: "IBUP-400",
      category: "Pain Relief",
      description: "Ibuprofen 400mg tablets",
      currentStock: 20,
      minimumStock: 100,
      unitPrice: "5.00",
      manufacturer: "MedLife",
      expiryDate: new Date("2025-08-15"),
    });
    
    await storage.createOrder({
      drugId: d2.id,
      supplierId: s2.id,
      quantity: 200,
      status: "pending",
      expectedDeliveryDate: new Date("2024-06-01"),
    });
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Seed DB on startup
  seedDatabase().catch(console.error);

  // Drugs
  app.get(api.drugs.list.path, async (req, res) => {
    const items = await storage.getDrugs();
    res.json(items);
  });

  app.get(api.drugs.get.path, async (req, res) => {
    const item = await storage.getDrug(Number(req.params.id));
    if (!item) {
      return res.status(404).json({ message: "Drug not found" });
    }
    res.json(item);
  });

  app.post(api.drugs.create.path, async (req, res) => {
    try {
      const input = api.drugs.create.input.parse({
        ...req.body,
        currentStock: req.body.currentStock ? Number(req.body.currentStock) : undefined,
        minimumStock: req.body.minimumStock ? Number(req.body.minimumStock) : undefined,
        unitPrice: req.body.unitPrice ? String(req.body.unitPrice) : undefined,
        expiryDate: req.body.expiryDate ? new Date(req.body.expiryDate) : undefined,
      });
      const item = await storage.createDrug(input);
      res.status(201).json(item);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.put(api.drugs.update.path, async (req, res) => {
    try {
      const parsedBody = { ...req.body };
      if (parsedBody.currentStock !== undefined) parsedBody.currentStock = Number(parsedBody.currentStock);
      if (parsedBody.minimumStock !== undefined) parsedBody.minimumStock = Number(parsedBody.minimumStock);
      if (parsedBody.unitPrice !== undefined) parsedBody.unitPrice = String(parsedBody.unitPrice);
      if (parsedBody.expiryDate !== undefined) parsedBody.expiryDate = new Date(parsedBody.expiryDate);

      const input = api.drugs.update.input.parse(parsedBody);
      const item = await storage.updateDrug(Number(req.params.id), input);
      res.json(item);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.delete(api.drugs.delete.path, async (req, res) => {
    await storage.deleteDrug(Number(req.params.id));
    res.status(204).end();
  });


  // Suppliers
  app.get(api.suppliers.list.path, async (req, res) => {
    const items = await storage.getSuppliers();
    res.json(items);
  });

  app.post(api.suppliers.create.path, async (req, res) => {
    try {
      const input = api.suppliers.create.input.parse(req.body);
      const item = await storage.createSupplier(input);
      res.status(201).json(item);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.put(api.suppliers.update.path, async (req, res) => {
    try {
      const input = api.suppliers.update.input.parse(req.body);
      const item = await storage.updateSupplier(Number(req.params.id), input);
      res.json(item);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.delete(api.suppliers.delete.path, async (req, res) => {
    await storage.deleteSupplier(Number(req.params.id));
    res.status(204).end();
  });


  // Orders
  app.get(api.orders.list.path, async (req, res) => {
    // For manual join instead of relational queries since we didn't setup strict relations:
    const orders = await storage.getOrders();
    // we need to inject drug and supplier details for list view
    const detailedOrders = [];
    for (const order of orders) {
       const o = await storage.getOrder(order.id);
       if (o) detailedOrders.push(o);
    }
    res.json(detailedOrders);
  });

  app.post(api.orders.create.path, async (req, res) => {
    try {
      const parsedBody = { ...req.body };
      if (parsedBody.drugId !== undefined) parsedBody.drugId = Number(parsedBody.drugId);
      if (parsedBody.supplierId !== undefined) parsedBody.supplierId = Number(parsedBody.supplierId);
      if (parsedBody.quantity !== undefined) parsedBody.quantity = Number(parsedBody.quantity);
      if (parsedBody.expectedDeliveryDate !== undefined && parsedBody.expectedDeliveryDate !== null) parsedBody.expectedDeliveryDate = new Date(parsedBody.expectedDeliveryDate);

      const input = api.orders.create.input.parse(parsedBody);
      const item = await storage.createOrder(input);
      res.status(201).json(item);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.put(api.orders.update.path, async (req, res) => {
    try {
      const parsedBody = { ...req.body };
      if (parsedBody.drugId !== undefined) parsedBody.drugId = Number(parsedBody.drugId);
      if (parsedBody.supplierId !== undefined) parsedBody.supplierId = Number(parsedBody.supplierId);
      if (parsedBody.quantity !== undefined) parsedBody.quantity = Number(parsedBody.quantity);
      if (parsedBody.expectedDeliveryDate !== undefined && parsedBody.expectedDeliveryDate !== null) parsedBody.expectedDeliveryDate = new Date(parsedBody.expectedDeliveryDate);

      const input = api.orders.update.input.parse(parsedBody);
      const item = await storage.updateOrder(Number(req.params.id), input);
      res.json(item);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.delete(api.orders.delete.path, async (req, res) => {
    await storage.deleteOrder(Number(req.params.id));
    res.status(204).end();
  });

  return httpServer;
}
