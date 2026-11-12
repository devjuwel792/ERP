# AGENTS.md - Agent Operating Guidelines & Architecture Reference

This document provides system guidelines, design conventions, and operational workflows for AI coding agents (Antigravity, Claude Code, Cursor, Copilot, etc.) working on the Enterprise ERP codebase.

---

## 1. System Philosophy & Architecture

The ERP system follows **Clean Architecture** with strict layer separation:
- **`ERP.Domain`**: Pure enterprise entities, value objects, domain interfaces, and enums. Contains no external dependencies or framework-specific code.
- **`ERP.Application`**: CQRS commands, queries, MediatR handlers, FluentValidation validators, and business logic abstractions.
- **`ERP.Infrastructure`**: Persistence implementation using **Dapper ORM**, Npgsql for PostgreSQL 17, Redis distributed cache, JWT token handling, BCrypt hashing, and external services (Excel/PDF generation).
- **`ERP.Shared`**: Common primitives including `Result<T>`, `ApiResponse<T>`, and cross-layer DTOs.
- **`ERP.Api`**: ASP.NET Core presentation layer containing REST controllers, SignalR hubs, authentication middleware, and exception filters.
- **`frontend`**: React 19 + TypeScript + Vite + Tailwind CSS v4 + PowerSync Local-First SQLite (`wa-sqlite` / OPFS) + Redux Toolkit Query.

---

## 2. Agent Rules & Constraints

### A. Data Access & ORM (Dapper Only)
- The project runtime uses **Dapper** for all database queries and commands.
- **Do not introduce or re-introduce EF Core `DbContext` queries** into handlers. Handlers obtain repositories from `IUnitOfWork.Repository<T>()` or direct Dapper queries via `IDbConnectionFactory`.
- **Always parameterize queries:** Never concatenate user input into SQL strings. Always use Dapper dynamic parameters.
- **Always respect Multi-Tenancy:** Ensure queries filter by `TenantId = @TenantId` and check `IsDeleted = FALSE` for soft-deletable records.

### B. Security & Endpoint Protection
- **Mandatory Authentication & Authorization:** Every mutating endpoint (`POST`, `PUT`, `DELETE`, `PATCH`) must have `[Authorize]` and appropriate role restrictions (`[Authorize(Roles = "...")]`).
- **No Hardcoded Secrets:** Never commit real passwords, API keys, or JWT secrets. Always reference `.env` / `IConfiguration` and maintain placeholders in `.env.example`.
- **Password Hashing:** Always use `IPasswordHasher` (BCrypt with minimum work factor 11). Never store plain text passwords.

### C. Frontend Conventions
- **TypeScript Strictness:** Always maintain `verbatimModuleSyntax` compatibility. Use `import type { ... }` when importing TypeScript types and interfaces.
- **Local-First Pattern:** Read queries that benefit from offline resilience should query the local PowerSync SQLite database (`useQuery` / `db.getAll`). Heavy server mutations or non-synced transactions dispatch via RTK Query mutations.
- **Tailwind CSS v4:** Use modern semantic Tailwind classes. Do not use legacy deprecated class patterns.
- **Localization:** All user-facing strings must use `useTranslation()` from `react-i18next`.

### D. Modular Architecture & Dynamic Upload Rules
- **Required Core Modules:** `Core.Organization`, `Core.Security`, `Core.Finance`, and `Core.MasterData` are locked and required. Handlers must reject any request attempting to disable or uninstall them.
- **Pluggable Feature Modules & Industry Add-ons:** Both standard feature modules (e.g., `Module.HRM`, `Module.Manufacturing`, `Module.Logistics`, `Module.CRM`) and vertical industry add-ons (e.g., `Addon.Restaurant`, `Addon.School`, `Addon.Healthcare`) can be uploaded as `.zip`, `.erp-module`, or `.erp-addon` bundles containing `module.manifest.json` / `addon.manifest.json`. Handlers register them dynamically through `POST /api/v1/modules/upload` and toggle them via `POST /api/v1/modules/{key}/toggle`.

---

## 3. Essential Commands

### Backend Commands
```bash
# Restore dependencies
cd backend
dotnet restore

# Build solution (zero warnings, zero errors)
dotnet build --no-incremental

# Run API server
dotnet run --project src/ERP.Api/ERP.Api.csproj --urls "http://localhost:5000"
```

### Frontend Commands
```bash
# Install dependencies from lockfile
cd frontend
npm ci

# Production build and type checking
npm run build

# Development server
npm run dev -- --port 5173
```

### Database & Docker
```bash
# Start PostgreSQL 17 and Redis containers
docker compose up -d

# Execute database schema and demo seed
docker exec -i erp_postgres psql -U postgres -d erp_core < infrastructure/database/schema.sql
```

---

## 4. Key File Locations

| Component | Path | Description |
|---|---|---|
| **SQL Schema & Seeds** | `infrastructure/database/schema.sql` | Canonical PostgreSQL 17 DDL and seed data |
| **Dapper UnitOfWork** | `backend/src/ERP.Infrastructure/Persistence/DapperUnitOfWork.cs` | Transaction management and repository resolution |
| **Dapper Repository** | `backend/src/ERP.Infrastructure/Persistence/Repositories/DapperGenericRepository.cs` | Generic CRUD SQL query generator |
| **Connection Factory** | `backend/src/ERP.Infrastructure/Persistence/NpgsqlConnectionFactory.cs` | Npgsql connection provider |
| **JWT Token Service** | `backend/src/ERP.Infrastructure/Identity/TokenService.cs` | Access token and claim generation |
| **PowerSync Schema** | `frontend/src/db/schema.ts` | Local SQLite table definitions |
| **PowerSync Provider** | `frontend/src/db/PowerSyncProvider.tsx` | WebAssembly OPFS SQLite initialization |
| **RTK Query Base API** | `frontend/src/store/api/baseApi.ts` | Base API with mutex token refresh |
| **Command Palette** | `frontend/src/components/common/SearchPalette.tsx` | Global search dialog (`Ctrl+K`) |
| **Setup Instructions** | `HowToSetup.md` | Clean-machine setup documentation |

