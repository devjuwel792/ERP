# Enterprise ERP - High-Performance Multi-Tenant System

![Architecture](https://img.shields.io/badge/Architecture-Clean%20Architecture-blue)
![Backend](https://img.shields.io/badge/.NET-11.0%20Core-512BD4)
![ORM](https://img.shields.io/badge/ORM-Dapper%20Raw%20SQL-yellow)
![Database](https://img.shields.io/badge/Database-PostgreSQL%2017-336791)
![Cache](https://img.shields.io/badge/Cache-Redis-DC382D)
![Frontend](https://img.shields.io/badge/Frontend-React%2019%20%2B%20TypeScript-61DAFB)
![Sync](https://img.shields.io/badge/Local--First-PowerSync%20SQLite%20WASM-0052CC)
![Styling](https://img.shields.io/badge/Styling-Tailwind%20CSS%20v4-38B2AC)

A modular, enterprise-grade Enterprise Resource Planning (ERP) platform built with **ASP.NET Core (.NET 11)**, **Dapper ORM**, **PostgreSQL 17**, and **React 19** featuring a **Local-First SQLite** architecture via PowerSync. Designed for zero-downtime scalability, multi-tenancy, multi-branch operations, real-time collaboration, and strict financial compliance.

---

## 🏛 System Architecture

The solution adheres strictly to **Clean Architecture** and **CQRS** principles:

```
├── backend/
│   ├── src/
│   │   ├── ERP.Domain/             # Pure Enterprise Entities, Enums, Value Objects
│   │   ├── ERP.Application/        # MediatR Commands, Queries, Validators, Business Rules
│   │   ├── ERP.Infrastructure/     # Dapper Connection, UnitOfWork, JWT, Redis, PDF/Excel
│   │   ├── ERP.Shared/             # Result<T>, ApiResponse<T>, Common DTOs
│   │   └── ERP.Api/                # Minimal & Controller Endpoints, SignalR, Middleware
├── frontend/
│   ├── src/
│   │   ├── components/             # Reusable UI Components, Tables, Modals, Palettes
│   │   ├── db/                     # PowerSync Schema, SQLite WASM / OPFS connector
│   │   ├── features/               # Domain-specific UI slices (Auth, Finance, Organization)
│   │   ├── hooks/                  # Typed Redux and System Event hooks
│   │   ├── i18n/                   # Multi-language dictionary (English / Bengali)
│   │   ├── layouts/                # Dashboard, Sidebar, Top Navigation layouts
│   │   └── store/                  # Redux Toolkit with RTK Query API & Token Mutex
├── infrastructure/
│   └── database/
│       └── schema.sql              # PostgreSQL 17 DDL Schema & Demo Seed Data
├── docker-compose.yml              # Local PostgreSQL 17 & Redis containers
├── HowToSetup.md                   # Clean-machine setup instructions
├── CHANGELOG.md                    # Release history and feature milestones
├── AGENTS.md                       # Instructions and guidelines for AI Agents
└── .env.example                    # Template environment variables
```

---

## 🚀 Key Features

### 1. Multi-Tenant & Multi-Branch Architecture
- Strict data isolation by `TenantId` across all relational tables.
- Hierarchical branch support with independent cost centers and branch-specific sequence counters.

### 2. High-Performance Persistence (Dapper + Npgsql)
- Optimized raw SQL execution using **Dapper** with parameterized queries, eliminating ORM overhead while preventing SQL injection.
- Dynamic query builder for generic CRUD, pagination, and multi-tenant filtering.
- Generic Unit of Work (`IUnitOfWork`) pattern supporting cross-repository database transactions.

### 3. Local-First Offline-Ready Web Client
- Built on **React 19**, **Vite**, and **TypeScript**.
- Integrates **PowerSync** with WebAssembly SQLite (`wa-sqlite`) and OPFS (Origin Private File System) for instant, local query execution.
- Automatic background replication and conflict resolution when reconnected to the network.

### 4. Financial Accounting & General Ledger
- Complete Chart of Accounts hierarchy (Assets, Liabilities, Equity, Income, Expenses).
- Double-entry Journal Entry validation ensuring debit and credit balance equality ($\sum \text{Debit} = \sum \text{Credit}$).
- Sequence number generation with customizable prefix, suffix, and annual reset logic.

### 5. Role-Based Access Control & Security
- Mandatory authentication and role verification (`[Authorize(Roles = "...")]`) on all mutating endpoints.
- BCrypt work-factor 11 password hashing.
- Cryptographically secure JWT tokens with automated refresh token rotation.
- Full immutable audit logging (`AuditLog`) capturing user, timestamp, before/after JSON states, and client IP.

### 6. Modern Enterprise UX
- **Command Palette (`Ctrl + K`):** Instant search and keyboard navigation.
- **TanStack Table v8:** High-volume data grid with sorting, pagination, and filtering.
- **Multilingual Support:** Dynamic runtime switching between English (`EN`) and Bengali (`বাংলা`).
- **Real-Time Notifications:** Push notifications powered by ASP.NET Core SignalR.
- **Reporting & Exporting:** Excel spreadsheets via ClosedXML and PDF reports via QuestPDF.

### 7. Pluggable Modules & Dynamic Add-on Marketplace
- **Required Core Modules:** `Core.Organization`, `Core.Security`, `Core.Finance`, and `Core.MasterData` form the foundational layer and are permanently locked.
- **Feature Modules:** Standard operations (`Inventory`, `Purchasing`, `Sales`, `HRM`, `CRM`, `POS`, `Budgeting`, `Ecommerce`) can be toggled on/off dynamically per tenant.
- **Uploadable Industry Add-ons:** Dedicated vertical extensions packaged as `.zip` or `.erp-addon` archives:
  - 🍽️ **Restaurant, Cafe & Hospitality Pack:** Table visualizer, Kitchen Order Tickets (KOT), KDS, and ingredient costing.
  - 🎓 **School & Education Management Pack:** Student admissions (SIS), class routines, gate attendance SMS, and tuition fee billing.
  - 🏥 **Hospital & Healthcare Pack:** OPD/IPD, EMR, and diagnostic lab.
  - 🧵 **RMG Garments & Apparel Pack:** Tech packs, cutting room, and export LCs.
  - 🏗️ **Real Estate & Construction Pack:** Civil BOQ, site stores, and installment schedules.
- **Package Upload & Runtime Activation:** Upload add-ons via `POST /api/v1/modules/upload` or the frontend Add-ons Marketplace tab.

---

## 🛠 Quick Start

For detailed step-by-step setup instructions on a clean machine, consult [HowToSetup.md](file:///H:/ERP/HowToSetup.md).

### 1. Start Infrastructure
```bash
docker compose up -d
docker exec -i erp_postgres psql -U postgres -d erp_core < infrastructure/database/schema.sql
```

### 2. Run Backend API
```bash
cd backend
dotnet restore
dotnet run --project src/ERP.Api/ERP.Api.csproj --urls "http://localhost:5000"
```

### 3. Run Frontend App
```bash
cd frontend
npm ci
npm run dev -- --port 5173
```

Open your browser at `http://localhost:5173`.

---

## 🔑 Demo Credentials

| Role | Email | Password | Organization |
|---|---|---|---|
| **SuperAdmin** | `admin@erp.com` | `Admin@123456` | Dhaka Enterprise Group Ltd |

---

## 📜 Quality & Compliance Checklist

- [x] **Complete Source Included:** All Web, API, and Frontend code included as clean TypeScript and C# source.
- [x] **Zero Live Secrets:** Configured using `.env.example` with placeholders; no live production keys present.
- [x] **Clean Machine Build:** Automated setup verified using .NET 11 and Node.js 20+.
- [x] **Database Schema & Seed Script:** Provided in `infrastructure/database/schema.sql`.
- [x] **Strict Endpoint Authorization:** Every mutating route enforces role-based access control.
- [x] **Pinned Dependencies:** Tracked via `package-lock.json` and explicit `.csproj` versions.
- [x] **Complete Documentation:** `README.md`, `HowToSetup.md`, `CHANGELOG.md`, and `AGENTS.md`.

---

## 📄 License
Enterprise Commercial License. All rights reserved.

