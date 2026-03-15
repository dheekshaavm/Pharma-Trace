# PharmaSync — Pharmacy Management System

## Overview
A complete, full-stack pharmacy management system with role-based authentication, inventory management, billing/POS, supply chain tracking, and analytics.

## Tech Stack
- **Frontend**: React + TypeScript + Vite, TanStack Query, shadcn/ui, Recharts, Wouter
- **Backend**: Express.js + TypeScript, Drizzle ORM, express-session, bcryptjs
- **Database**: PostgreSQL
- **Auth**: Session-based with bcryptjs password hashing

## Architecture
- `shared/schema.ts` — Drizzle ORM schema + Zod types for all tables
- `server/routes.ts` — Express API routes, session setup, seed data
- `server/storage.ts` — Database CRUD interface via Drizzle
- `client/src/` — React frontend

## Demo Credentials
| Role | Username | Password |
|------|----------|----------|
| Admin | admin | admin123 |
| Pharmacist | pharmacist | pharm123 |
| Staff | staff | staff123 |

## Key Features
- **Auth**: Login/logout, role-based access (admin/pharmacist/staff), session cookies
- **Dashboard**: KPI cards, recharts (bar/pie/line), reorder suggestions, expiry alerts, alert banners
- **Inventory**: Drug CRUD, batch tracking, QR code generation per drug, stock filtering, expiry tracking
- **Billing/POS**: Drug search → cart → checkout → invoice with print support, invoice history
- **Supply Chain**: Purchase orders with status tracking (pending/processing/shipped/delivered/cancelled)
- **Suppliers**: Supplier management + performance analytics tab with delivery rate bars
- **Reports**: Inventory/Sales/Expiry/Supplier tabs with Excel export via xlsx
- **Notifications**: Low stock, expiring, order alerts with mark read/mark all read
- **Users**: Admin-only user management (create/edit, role assignment, active toggle)

## Database Tables
- `users` — system users (admin/pharmacist/staff)
- `drugs` — drug catalog with stock levels
- `drug_batches` — batch tracking per drug with expiry
- `suppliers` — supplier directory with performance metrics
- `orders` — purchase orders with status lifecycle
- `customers` — customer directory
- `invoices` + `invoice_items` — billing records
- `notifications` — system alerts

## Running
The workflow `Start application` runs `npm run dev` which starts:
- Express API server (port 5000)
- Vite dev server proxied through Express

## Commands
- `npm run dev` — start dev server
- `npm run db:push` — sync schema changes to PostgreSQL
- `npm run db:studio` — open Drizzle Studio (DB browser)
