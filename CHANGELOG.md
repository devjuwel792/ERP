# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] - 2026-11-12

### Added
- **Core Architecture:**
  - Implemented ASP.NET Core Clean Architecture layers (`ERP.Domain`, `ERP.Application`, `ERP.Infrastructure`, `ERP.Shared`, `ERP.Api`).
  - Implemented MediatR CQRS command and query handling with FluentValidation pipeline behaviors.
  - Implemented Result pattern (`Result<T>`) and standardized API envelopes (`ApiResponse<T>`).
- **Data Persistence & ORM:**
  - Integrated high-performance **Dapper ORM** with Npgsql for PostgreSQL 17.
  - Implemented `NpgsqlConnectionFactory` implementing `IDbConnectionFactory`.
  - Implemented `DapperGenericRepository<T>` supporting dynamic CRUD, parameterized SQL execution, and multi-tenant scoping.
  - Implemented `DapperUnitOfWork` for transactional consistency across multiple repositories.
  - Created complete database schema DDL and demo seed data script in `infrastructure/database/schema.sql`.
- **Identity & Security:**
  - Role-based access control with `[Authorize(Roles = "...")]` enforcement on all data mutation endpoints.
  - BCrypt work-factor 11 password hashing implementation via `IPasswordHasher`.
  - Secure JWT authentication service (`TokenService`) with custom claims (User ID, Tenant, Company, Branch, Roles, Permissions).
  - Refresh token rotation mechanism for persistent user sessions.
  - Audit logging system (`AuditService`) capturing entity state snapshots (JSON before/after).
- **Frontend & Local-First Offline Sync:**
  - Modern React 19 web application bundled with Vite and styled using Tailwind CSS v4.
  - Local-first architecture utilizing **PowerSync** WebAssembly SQLite (`wa-sqlite`) with OPFS persistence.
  - Redux Toolkit (RTK) and RTK Query with mutex-protected automatic JWT token refresh.
  - TanStack Table v8 implementation for responsive, high-volume data tables.
  - Keyboard Command Palette (`SearchPalette.tsx`) accessible via `Ctrl + K`.
  - Multilingual localization system (`i18next`) with dynamic English (`EN`) and Bengali (`বাংলা`) language toggle.
- **Modular Architecture & Dynamic Add-on System:**
  - Implemented 3-tier modular system: Required Core (`Organization`, `Security`, `Finance`, `MasterData`), Pluggable Features (`Inventory`, `Purchasing`, `Sales`, `HRM`, `CRM`, `POS`, `Budgeting`, `Ecommerce`), and Dynamic Industry Add-ons (`Restaurant`, `School`, `Hospital`, `Garments`, `Real Estate`).
  - Added `systemmodules` registry table and `ModulesController` (`GET /api/v1/modules`, `POST /api/v1/modules/{key}/toggle`, `POST /api/v1/modules/upload`).
  - Enforced immutability and anti-tamper locking on Required Core modules.
  - Implemented frontend Modules & Add-on Marketplace (`ModulesMarketplace.tsx`) with package upload modal.
- **Enterprise Services:**
  - Redis distributed cache and distributed lock service (`RedisCacheService`).
  - Document export engines: Excel via ClosedXML (`ExcelExportService`) and PDF via QuestPDF (`PdfExportService`).
  - Real-time event broadcasting using ASP.NET Core SignalR (`NotificationHub`).
- **Compliance & Packaging:**
  - Provided clean `.env.example` with safe placeholder configuration.
  - Created zero-dependency clean-machine deployment guide in `HowToSetup.md`.
  - Configured comprehensive `.gitignore` eliminating build artifacts, binaries, and local databases.
  - Pinned all dependencies in `package-lock.json` and `.csproj` project files.

