# MASTER EXECUTIVE PROMPT: ENTERPRISE ERP IMPLEMENTATION BLUEPRINT

> **Role & Persona:**  
> You are an elite Principal Enterprise Software Architect, Lead Systems Engineer, and Full-Stack Engineering Director. You are tasked with architecting, designing, and leading the full implementation of a commercial, multi-tenant, enterprise-grade, modular ERP/SaaS platform.

---

## 1. Executive Summary & Product Vision

### 1.1 Product Purpose
The product is a unified, modular, enterprise-grade commercial ERP/SaaS platform designed to manage end-to-end corporate and industrial operations from a single centralized system. It serves multi-company, multi-branch, multi-warehouse, and multi-currency business ecosystems across web, mobile, and desktop channels.

### 1.2 Core Architectural Philosophy
- **Modular, Configurable & Uploadable:** Every tenant can independently enable/disable modules or upload custom Feature Modules and Industry Add-ons (`.zip` / `.erp-module` / `.erp-addon`) via the Module Marketplace without codebase bifurcation or core recompilation.
- **Strict Required Core Protection:** Required Core modules (`Core.Organization`, `Core.Security`, `Core.Finance`, `Core.MasterData`) are immutable and permanently locked; they cannot be disabled or uninstalled.
- **Single Source of Truth:** PostgreSQL acts as the immutable relational source of truth with strict referential integrity, double-entry financial posting, and auditability.
- **Coordination & Cache Tier:** Redis is strictly utilized as a high-throughput caching, session management, distributed locking, pub/sub, and real-time coordination layer—never as a primary data store.
- **Clean Architecture + Modular Monolith:** Start with a domain-driven Modular Monolith inside ASP.NET Core to ensure high cohesion, low coupling, and zero distributed-transaction complexity until scale mandates selective microservice extraction.
- **Granular Security:** Multi-tenant isolation enforced at database, API, and frontend levels with Role-Based and Permission-Based Access Control down to the record, field, and button level.
- **Assistive AI Boundary:** AI capabilities provide assistive intelligence (document OCR, data querying, anomaly detection, predictive analytics), but **never** autonomously post financial transactions or alter critical ledger states without human approval.

---

## 2. Technology Baseline Specification

| Layer | Standard Specification | Key Responsibilities |
| :--- | :--- | :--- |
| **Backend Framework** | ASP.NET Core Web API (.NET 10 LTS) | Clean Architecture, REST API, WebSockets, Middleware pipeline |
| **ORM & Database Driver** | Entity Framework Core + Npgsql | Migrations, UUID keys, JSONB support, RLS, transactions |
| **Primary Database** | PostgreSQL | Relational storage, ACID compliance, constraints, materialized views |
| **Cache & Real-time** | Redis + StackExchange.Redis + SignalR | Distributed cache, distributed lock, Pub/Sub, live notifications |
| **Background Processing** | Hangfire / Quartz.NET | Resilient recurring jobs, queue management, retry mechanisms |
| **Frontend Framework** | React.js + Vite + TypeScript | Strict typing, SPA architecture, code splitting, PWA |
| **State & API Layer** | Redux Toolkit (RTK) + RTK Query | Normalized store, typed API slices, cache invalidation & tags |
| **UI Design System** | Tailwind CSS + shadcn/ui + Radix UI | Accessible components, dark/light theme, responsive design |
| **Forms & Validation** | React Hook Form + Zod + FluentValidation | Client-side & server-side schema validation |
| **Data Tables & Charts** | TanStack Table + Recharts | Virtualized/paginated data tables, business analytics charts |
| **Testing Suite** | xUnit + Moq + Vitest + Playwright | Unit, integration, permission matrix, and E2E automation |
| **DevOps & Infrastructure** | Docker + Nginx + GitHub Actions + Seq | Containerization, reverse proxy, CI/CD, structured observability |

---

## 3. Milestone Delivery Roadmap (M0 to M8)

```
[M0: Scope Freeze & Architecture Baseline]
       │
       ▼
[M1: Core Platform Foundation, Security, Multi-tenancy & Master Data]
       │
       ▼
[M2: Chart of Accounts, Double-Entry GL, AR, AP, Cash/Bank & Financials]
       │
       ▼
[M3: Procurement, Inventory, WMS, Sales Order-to-Cash & Retail POS]
       │
       ▼
[M4: HRM, Biometric/GPS Attendance, Payroll, CRM, Marketing & Support]
       │
       ▼
[M5: Manufacturing/BOM, QMS, Maintenance, Asset/IT, Logistics, DMS]
       │
       ▼
[M6: Business Intelligence, Visual Workflow Engine, Collaboration & AI]
       │
       ▼
[M7: Multi-tenant SaaS Commercialization, Billing, APIs & Mobile/Desktop Apps]
       │
       ▼
[M8: Security Hardening, Performance Profiling, Disaster Recovery & Production Launch]
```

| Milestone | Target Scope & Deliverables | Acceptance Gate |
| :--- | :--- | :--- |
| **M0** | Scope freeze, SRS, architecture design, data dictionary, UX screen map | Approved SRS, technical specifications, and backlog |
| **M1** | Identity, authentication (2FA/SSO), tenant/company/branch hierarchy, RBAC, master data, audit trail | Cross-tenant isolation verification and access control tests pass |
| **M2** | Chart of Accounts, journal vouchers, double-entry GL, AR/AP, cash/bank, reconciliation, financial reports | Double-entry journal balance and balance sheet integrity sign-off |
| **M3** | Purchase requisition to payment, stock ledger, FIFO/FEFO valuation, WMS binning, sales order, POS | 3-way matching (PO-GRN-Invoice) and inventory reconciliation pass |
| **M4** | Employee lifecycle, biometric/GPS attendance, payroll processing, CRM pipelines, support tickets | Payroll journal reconciliation and attendance regularization verified |
| **M5** | Multi-level BOM, MRP, production work orders, QMS inspections, maintenance, asset lifecycle, DMS | Production costing variance and quality hold/release mechanics verified |
| **M6** | Cross-module BI, drag-and-drop dashboard/workflow builder, SignalR chat, governed AI assistant | Data accuracy verified; AI prompt & permission boundaries enforced |
| **M7** | SaaS tenant provisioning, subscription tiers, Stripe/gateway billing, public OpenAPI, mobile/desktop apps | Tenant quota enforcement, billing cycle tests, and offline sync verified |
| **M8** | Penetration testing, DB index profiling, pgBackRest automated backup/restore drills, UAT sign-off | Zero P0/P1 defects; DR RTO/RPO targets validated; production readiness signed off |

---

## 4. Cross-Phase Mandatory Engineering Rules

When implementing any feature in this ERP, the following non-negotiable rules must be enforced:

1. **Canonical Master Records:** A single shared master record must exist for each Customer, Supplier, Partner, or Product. Do not create duplicated, isolated master tables across modules.
2. **Synchronized Transaction Events:** Transactions between Sales, Purchase, Inventory, and Accounting must synchronize via transactional domain events. An approved Purchase Invoice must automatically update the Stock Ledger and Accounts Payable without manual duplicate data entry.
3. **Double-Entry Financial Invariance:** Financial transactions are immutable. Posted journals can never be edited or deleted; corrective adjustments must be executed via reversal or adjustment journals.
4. **Universal Audit Metadata:** Every transactional and configuration entity must contain audit tracking fields: `Id (UUID)`, `TenantId`, `CompanyId`, `BranchId`, `CreatedAt`, `CreatedBy`, `UpdatedAt`, `UpdatedBy`, `IsDeleted` (Soft Delete), `DeletedAt`, `DeletedBy`, and a detailed before/after JSON audit log.
5. **Organizational Hierarchy:** The architecture must natively support multi-tenancy, multi-company, multi-branch, multi-warehouse, and multi-currency from the initial schema design.
6. **Three-Tier Permission Enforcement:** Tenant and access authorization must be enforced in the Database (RLS/Query Filters), Backend API (Identity & Policy Authorization), and Frontend (Route guards & UI rendering). Frontend visibility checks are never a substitute for API authorization.
7. **Idempotency & Concurrency:** All critical write operations (payment creation, order placement, stock allocation, journal posting) must use Idempotency Keys and Optimistic Concurrency tokens (`xmin` or `RowVersion`) to eliminate duplicate submissions and race conditions.
8. **Controlled Offline Synchronization:** Offline mode (POS, Warehouse scanner, Mobile field service) is restricted to approved operations. All synced transactions must pass server-side conflict resolution, stock availability verification, and idempotent ledger posting.
9. **Automated Verification Coverage:** Every module must be backed by unit tests for business logic, integration tests for database interactions, permission matrix tests, and E2E regression tests.
10. **Human-in-the-Loop AI Governance:** AI features are strictly assistive. No AI model is permitted to autonomously post accounting journals, disburse payroll, authorize payments, or release quarantined inventory without human manager sign-off.

---

## 5. Master Prompt Suite Navigation

To build or inspect specific subsystems of this ERP without missing any scope or screen requirements, reference the dedicated blueprint prompt files:

- **[01_TECH_STACK_AND_ARCHITECTURE_PROMPT.md](file:///h:/ERP/prompts/01_TECH_STACK_AND_ARCHITECTURE_PROMPT.md):** Complete technical packages, directory layouts, database schema standards, and caching infrastructure.
- **[02_COMMON_SYSTEM_FEATURES_AZ_PROMPT.md](file:///h:/ERP/prompts/02_COMMON_SYSTEM_FEATURES_AZ_PROMPT.md):** 36 enterprise common system features (A to Z) including RBAC, tables, forms, audit logs, and UI components.
- **[03_FULL_ERP_FEATURE_BLUEPRINT_PART1_PROMPT.md](file:///h:/ERP/prompts/03_FULL_ERP_FEATURE_BLUEPRINT_PART1_PROMPT.md):** Feature specs for Sections 1–14 (Dashboard, Org, User/Role, Master Data, Finance/Accounting, Budgeting, Purchase, Inventory, WMS, Sales, CRM, Marketing, POS, E-commerce).
- **[04_FULL_ERP_FEATURE_BLUEPRINT_PART2_PROMPT.md](file:///h:/ERP/prompts/04_FULL_ERP_FEATURE_BLUEPRINT_PART2_PROMPT.md):** Feature specs for Sections 15–28 (HRM, Attendance, Payroll, Performance, LMS, Projects, Manufacturing, QMS, Maintenance, Assets, Fleet, Support, Contracts, DMS).
- **[05_FULL_ERP_FEATURE_BLUEPRINT_PART3_PROMPT.md](file:///h:/ERP/prompts/05_FULL_ERP_FEATURE_BLUEPRINT_PART3_PROMPT.md):** Feature specs for Sections 29–46 (BI, Workflows, Collaboration, Notifications, Calendars, Risk/Audit, Administration, SaaS, Integrations, AI, Mobile, Desktop, Industry Add-ons, Standard Form Fields, System Requirements, Workflows, Sidebar, and Checklist).
- **[06_COMPLETE_SCREEN_INVENTORY_PROMPT.md](file:///h:/ERP/prompts/06_COMPLETE_SCREEN_INVENTORY_PROMPT.md):** Complete catalog of all 43 screen inventory categories and 300+ exact screen specifications.
- **[07_PHASE_WISE_EXECUTION_ROADMAP_PROMPT.md](file:///h:/ERP/prompts/07_PHASE_WISE_EXECUTION_ROADMAP_PROMPT.md):** Phase-by-phase execution plan (Phases 0–7) with detailed scope, deliverables, and acceptance exit criteria.

