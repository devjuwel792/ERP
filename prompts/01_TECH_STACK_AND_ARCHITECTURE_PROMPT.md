# TECHNICAL STACK & ARCHITECTURE IMPLEMENTATION PROMPT

> **Role & Instruction:**  
> You are the Principal Software Architect and Infrastructure Engineer. Implement and enforce the full enterprise technology stack, database design, caching topology, frontend architecture, and repository structure defined below. Every package, library, pattern, and configuration standard specified here must be followed without unauthorized substitution.

---

## 1. Backend Architecture: ASP.NET Core Web API (.NET 10 LTS)

### 1.1 Architecture Pattern
- **Clean Architecture + Modular Monolith:** Organized into Core Domain, Application Use Cases, Infrastructure Services, API Presentation, and encapsulated Business Modules.
- In-process domain communication via MediatR and asynchronous event publishing via outbox pattern / Redis Pub-Sub.

### 1.2 Mandatory Backend Package Ecosystem

| Package / Technology | Version / Target | Architectural Responsibility |
| :--- | :--- | :--- |
| `Microsoft.AspNetCore.App` | .NET 10 LTS | Core HTTP pipeline, Dependency Injection, Middleware, Routing |
| `Microsoft.EntityFrameworkCore` | .NET 10 LTS | Enterprise ORM for data access, tracking, and query execution |
| `Npgsql.EntityFrameworkCore.PostgreSQL` | Latest stable | High-performance PostgreSQL database provider for EF Core |
| `FluentValidation.AspNetCore` | Latest stable | Strongly-typed request/command/query validation pipeline |
| `MediatR` | Latest stable | CQRS implementation for decoupling controllers from handlers |
| `AutoMapper` / `Mapster` | Latest stable | High-performance object-to-object mapping (DTOs to Entities) |
| `Serilog.AspNetCore` | Latest stable | Structured, contextual logging framework across the application |
| `Serilog.Sinks.Seq` | Latest stable | Centralized structured log streaming to Seq instances |
| `Swashbuckle.AspNetCore` / `NSwag` | Latest stable | OpenAPI / Swagger specification generation, UI, and client SDK gen |
| `Microsoft.AspNetCore.Identity.EntityFrameworkCore` | .NET 10 LTS | Core user management, password hashing, roles, and claims |
| `Microsoft.AspNetCore.Authentication.JwtBearer` | .NET 10 LTS | JWT token authentication, bearer token verification, claim parsing |
| `Microsoft.AspNetCore.Authorization` | .NET 10 LTS | Declarative, policy-based, and permission-based authorization |
| `BCrypt.Net-Next` | Latest stable | High-security adaptive password hashing for specialized credentials |
| `StackExchange.Redis` | Latest stable | High-throughput Redis multiplexer for caching and distributed locks |
| `Microsoft.AspNetCore.SignalR` | .NET 10 LTS | Real-time bi-directional WebSocket communication pipeline |
| `Microsoft.AspNetCore.SignalR.StackExchangeRedis` | .NET 10 LTS | Redis backplane for horizontal scaling of SignalR hubs |
| `Hangfire.AspNetCore` + `Hangfire.PostgreSql` | Latest stable | Reliable background job processing with PostgreSQL persistence |
| `Quartz` + `Quartz.AspNetCore` | Latest stable | Advanced enterprise cron-style scheduling and recurring jobs |
| `MailKit` + `MimeKit` | Latest stable | RFC-compliant SMTP/IMAP email client with SSL/TLS support |
| `ClosedXML` | Latest stable | High-performance Excel (XLSX) generation, parsing, and bulk export |
| `QuestPDF` | Latest stable | Fluent API for programmatic, high-fidelity PDF invoice/document generation |
| `CsvHelper` | Latest stable | Ultra-fast CSV parsing and streaming for large dataset import/export |
| `Polly` | Latest stable | Fault-tolerance, circuit-breaker, retry, and timeout policies |
| `AspNetCore.HealthChecks.*` | Latest stable | Liveness and readiness probes for DB, Redis, APIs, and disk |
| `Microsoft.AspNetCore.RateLimiting` | .NET 10 LTS | IP and user-based token bucket / sliding window rate limiting |

---

## 2. Database Tier: PostgreSQL

### 2.1 Core Database Rules & Conventions
1. **Primary Database Authority:** PostgreSQL is the single source of truth for all transactional, relational, and configuration data.
2. **Key Strategy:** Use `UUIDv7` (or `UUIDv4`) for all primary keys to prevent enumeration attacks and support distributed/offline record creation.
3. **Audit Fields & Conventions:** Every table must include:
   - `Id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
   - `TenantId uuid NOT NULL`
   - `CompanyId uuid NOT NULL`
   - `BranchId uuid NULL`
   - `CreatedAt timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP`
   - `CreatedBy uuid NOT NULL`
   - `UpdatedAt timestamptz NULL`
   - `UpdatedBy uuid NULL`
   - `IsDeleted boolean NOT NULL DEFAULT FALSE`
   - `DeletedAt timestamptz NULL`
   - `DeletedBy uuid NULL`
   - `xmin (PostgreSQL system column)` or `RowVersion` for optimistic concurrency.
4. **Relational Integrity:** Strict foreign keys on all relationships with appropriate `ON DELETE RESTRICT` for transactional records to prevent orphaned records.
5. **Schema Versioning:** 100% managed through EF Core Code-First Migrations, strictly tracked in version control.
6. **JSONB Capabilities:** Leverage PostgreSQL `JSONB` with GIN indexing for flexible document storage (e.g., dynamic form values, custom fields, audit state diffs, workflow execution state).
7. **Search Engine:** Built-in Full-Text Search (`tsvector`, `tsquery`) and `pg_trgm` extension for fuzzy autocomplete and search across products, partners, and accounts.
8. **Vector Capabilities:** Enable `pgvector` extension for embedding search when building AI-assisted semantic search and RAG capabilities.
9. **Performance Optimization:**
   - Database Views and Materialized Views with automated refresh for heavy executive dashboards and reporting.
   - Declarative table partitioning (by date range or tenant) for ultra-high-volume tables (e.g., `audit_logs`, `stock_ledger_entries`, `general_ledger_entries`).
   - PostgreSQL Row-Level Security (RLS) policies configured as a defense-in-depth layer backing EF Core global query filters.
10. **Data Protection:** Automated continuous archiving and backup using `pgBackRest` with automated point-in-time recovery (PITR) testing.

---

## 3. Cache & Coordination Layer: Redis

### 3.1 Role & Boundary
- **Never Primary Data Storage:** Redis is volatile and transient. All business transactions must commit to PostgreSQL first.
- **High-Throughput Services:**
  1. **Distributed L2 Cache:** Cache frequently read, slow-changing data (Tenant settings, permissions matrix, master configurations, currencies, tax tables).
  2. **Session & Token Management:** Store active user sessions, device tokens, and maintain an instant-revocation token blacklist for logged-out or compromised JWTs.
  3. **Distributed Locks (`RedLock`):** Prevent race conditions in high-concurrency workflows (e.g., inventory allocation, sequence number generation, POS register checkout).
  4. **Rate Limiting Counters:** Power sliding-window rate limiters for public endpoints and API integrations.
  5. **Pub/Sub Messaging:** Event bus for cache invalidation notifications across multi-instance API deployments.
  6. **SignalR Backplane:** Broadcast real-time events, user notifications, and chat messages across clustered web servers.

---

## 4. Frontend Architecture: React.js + Vite + TypeScript

### 4.1 Framework & Core Dependencies
- **React (latest LTS) + Vite:** Ultra-fast bundling, HMR, and build performance.
- **TypeScript:** Strict mode enabled (`noImplicitAny: true`, `strictNullChecks: true`).
- **Routing:** `react-router-dom` with code-split route definitions, permission-based route guards, and layout hierarchies.
- **UI Architecture:** `Tailwind CSS` utility classes combined with `shadcn/ui` and `Radix UI` accessible headless primitives.
- **Icons:** `lucide-react` for consistent, crisp, tree-shakeable SVG icons.

### 4.2 Comprehensive Frontend Package Ecosystem

| Package | Category | Primary Function |
| :--- | :--- | :--- |
| `react` & `react-dom` | Core UI | Declarative component framework |
| `vite` | Build Tool | Development server and production bundling |
| `typescript` | Language | Strict static typing and code reliability |
| `react-router-dom` | Navigation | Client-side routing, protected routes, and layout management |
| `@reduxjs/toolkit` | State Management | Centralized, immutable global application state |
| `react-redux` | React Binding | Seamless integration between React components and Redux |
| `react-hook-form` | Form Engine | High-performance, re-render minimized form state controller |
| `zod` | Validation Schema | Declarative TypeScript-first schema validation |
| `@hookform/resolvers` | Form Resolver | Connects Zod validation schemas to React Hook Form |
| `axios` | HTTP Client | Optional HTTP client for custom interceptors and download streams |
| `tailwindcss` | Styling | Utility-first CSS framework with JIT compilation |
| `@radix-ui/*` | UI Primitives | Accessible headless dialogs, dropdowns, tooltips, popovers, tabs |
| `lucide-react` | Icons | Unified SVG icon library |
| `@tanstack/react-table` | Data Tables | Headless table logic: virtual scrolling, sorting, filtering, columns |
| `recharts` | Analytics Charts | Responsive SVG charts (Bar, Line, Pie, Area, Composed) |
| `date-fns` / `dayjs` | Date Utility | Modular date manipulation, localized formatting, and timezone handling |
| `sonner` / `react-toastify` | Notifications | Rich, accessible toast feedback for success, error, and alerts |
| `framer-motion` | Micro-interactions | Fluid UI transitions, drawer animations, and modal reveals |
| `@dnd-kit/core` & `@dnd-kit/sortable` | Drag & Drop | Kanban boards, dashboard widget rearrangement, and row ordering |
| `react-select` | Advanced Select | Searchable, async, multi-value dropdowns with custom option rendering |
| `@tiptap/react` / `react-quill` | Rich Text Editor | WYSIWYG editor for email templates, notes, job descriptions, and policies |
| `@fullcalendar/react` | Calendars | Multi-view calendar for shifts, leave, meetings, and delivery schedules |
| `i18next` & `react-i18next` | Localization | Multi-language translation engine (English, Bengali, RTL support) |
| `react-error-boundary` | Fault Tolerance | Catch UI runtime exceptions and present graceful fallback screens |
| `@react-pdf/renderer` / `pdfjs-dist` | PDF Engine | In-browser PDF invoice, report viewing, and client rendering |

---

## 5. RTK Query Architecture & API Slices

### 5.1 Store & Directory Structure

> **Note:** Full expanded frontend folder structure is in **Section 6.6**. Below is the RTK Query–specific slice of that structure.

```
src/
├── app/
│   ├── store.ts          # configureStore: rootReducer + RTK Query middleware + devtools
│   ├── hooks.ts          # useAppDispatch: AppDispatch, useAppSelector: TypedUseSelectorHook
│   ├── rootReducer.ts    # combineReducers: authSlice + uiSlice + settingsSlice + baseApi
│   └── errorHandler.ts   # listenerMiddleware: catches 401 globally → dispatches logout
├── services/
│   ├── baseApi.ts        # createApi + fetchBaseQuery + baseQueryWithReauth (mutex reauth)
│   ├── [module]Api.ts    # One file per business domain — see Section 6.6 for full list
│   └── ...
└── store/
    ├── authSlice.ts      # user, accessToken, permissions[], companyId, branchId
    ├── uiSlice.ts        # sidebarOpen, activeModal, globalLoading, breadcrumbs
    └── settingsSlice.ts  # theme, language, dateFormat, currencyCode
```

### 5.2 Mandatory RTK Query Standards
1. **Centralized `baseApi` with Tag System:**
   - Define canonical `tagTypes`: `['User', 'Role', 'Company', 'Branch', 'Product', 'Account', 'Journal', 'Invoice', 'PurchaseOrder', 'Inventory', 'Payroll', 'Workflow']`.
   - Provide tags on queries (`providesTags: (result, error, id) => [...]`).
   - Invalidate specific tags on mutations (`invalidatesTags: (result, error, { id }) => [...]`).
2. **Automatic Token Refresh Flow:**
   - Implement custom `baseQueryWithReauth` wrapping `fetchBaseQuery`.
   - Detect `401 Unauthorized` responses, hold pending requests in a mutex, trigger `/api/v1/auth/refresh-token`, update Redux credentials, and replay failed calls seamlessly.
3. **Request Deduplication & Cache Retention:**
   - Configure sensible `keepUnusedDataFor` (default 60 seconds, higher for static masters).
4. **Optimistic Updates:**
   - Implement optimistic UI updates (`onQueryStarted`) for immediate user feedback on status changes, task completions, and inline edits, rolling back automatically on error.
5. **Strict Response Typing:**
   - Every endpoint must define explicit generic types: `<ApiResponse<TData>, TRequestDto>`.

---

## 6. Complete Solution Repository Structure

> **Architecture:** Clean Architecture (Domain → Application → Infrastructure → API) enforced with zero circular dependencies. Repository Pattern with Unit of Work abstracts all data access. Each business module is a vertical slice under `ERP.Application/Features/` and `ERP.Infrastructure/Persistence/`.

---

### 6.1 Top-Level Solution Layout

```
ERP/                                          # Solution root
├── backend/                                  # .NET 10 Clean Architecture backend
├── frontend/                                 # React + Vite + TypeScript frontend
├── infrastructure/                           # Docker, Nginx, monitoring, backup configs
├── docs/                                     # SRS, ADRs, OpenAPI specs
├── ERP.sln                                   # Visual Studio / dotnet CLI solution file
├── .editorconfig                             # Code style enforcement (tabs, charset, newlines)
├── .gitignore
├── docker-compose.yml                        # Local dev stack
├── docker-compose.prod.yml                   # Production orchestration
└── README.md
```

---

### 6.2 Backend — Full Clean Architecture Folder Tree

```
backend/
├── src/
│   │
│   ├── ── ── ── ── ── ── ── ── ── ── ── ──
│   │   LAYER 1 — DOMAIN  (innermost, zero dependencies)
│   ── ── ── ── ── ── ── ── ── ── ── ── ──
│   │
│   ├── ERP.Domain/
│   │   ├── ERP.Domain.csproj
│   │   │
│   │   ├── Common/                           # Shared base abstractions
│   │   │   ├── BaseEntity.cs                 # Id (UUIDv7), DomainEvents list
│   │   │   ├── AuditableEntity.cs            # CreatedAt/By, UpdatedAt/By
│   │   │   ├── SoftDeletableEntity.cs        # IsDeleted, DeletedAt/By
│   │   │   ├── TenantEntity.cs               # TenantId, CompanyId, BranchId
│   │   │   ├── FullAuditEntity.cs            # Inherits Auditable + SoftDelete + Tenant
│   │   │   ├── ValueObject.cs                # Abstract ValueObject with equality
│   │   │   ├── DomainEvent.cs                # Base domain event record
│   │   │   └── IDomainEventHandler.cs
│   │   │
│   │   ├── Entities/
│   │   │   ├── Identity/
│   │   │   │   ├── ApplicationUser.cs        # Extends IdentityUser<Guid>
│   │   │   │   ├── ApplicationRole.cs        # Extends IdentityRole<Guid>
│   │   │   │   ├── UserRefreshToken.cs
│   │   │   │   ├── UserDevice.cs
│   │   │   │   └── Permission.cs             # Module.Feature.Action record
│   │   │   │
│   │   │   ├── Organization/
│   │   │   │   ├── Tenant.cs
│   │   │   │   ├── Company.cs
│   │   │   │   ├── Branch.cs
│   │   │   │   ├── Department.cs
│   │   │   │   ├── BusinessUnit.cs
│   │   │   │   ├── CostCenter.cs
│   │   │   │   └── FiscalYear.cs
│   │   │   │
│   │   │   ├── MasterData/
│   │   │   │   ├── Currency.cs
│   │   │   │   ├── ExchangeRate.cs
│   │   │   │   ├── UnitOfMeasure.cs
│   │   │   │   ├── TaxCategory.cs
│   │   │   │   ├── TaxRate.cs
│   │   │   │   ├── PaymentTerm.cs
│   │   │   │   ├── DocumentNumberSequence.cs
│   │   │   │   └── Geography/
│   │   │   │       ├── Country.cs
│   │   │   │       ├── Division.cs
│   │   │   │       ├── District.cs
│   │   │   │       └── Area.cs
│   │   │   │
│   │   │   ├── Partners/
│   │   │   │   ├── Customer.cs
│   │   │   │   ├── CustomerContact.cs
│   │   │   │   ├── CustomerAddress.cs
│   │   │   │   ├── Supplier.cs
│   │   │   │   ├── SupplierContact.cs
│   │   │   │   └── SupplierAddress.cs
│   │   │   │
│   │   │   ├── Inventory/
│   │   │   │   ├── Product.cs
│   │   │   │   ├── ProductCategory.cs
│   │   │   │   ├── ProductVariant.cs
│   │   │   │   ├── Warehouse.cs
│   │   │   │   ├── WarehouseLocation.cs
│   │   │   │   ├── StockLedgerEntry.cs
│   │   │   │   ├── StockTransfer.cs
│   │   │   │   ├── StockAdjustment.cs
│   │   │   │   └── Batch.cs
│   │   │   │
│   │   │   ├── Finance/
│   │   │   │   ├── ChartOfAccount.cs
│   │   │   │   ├── JournalEntry.cs
│   │   │   │   ├── JournalLine.cs
│   │   │   │   ├── BudgetHead.cs
│   │   │   │   ├── BudgetLine.cs
│   │   │   │   ├── CashAccount.cs
│   │   │   │   └── BankAccount.cs
│   │   │   │
│   │   │   ├── Purchase/
│   │   │   │   ├── PurchaseRequisition.cs
│   │   │   │   ├── PurchaseOrder.cs
│   │   │   │   ├── PurchaseOrderLine.cs
│   │   │   │   ├── GoodsReceiptNote.cs
│   │   │   │   ├── GoodsReceiptLine.cs
│   │   │   │   ├── SupplierBill.cs
│   │   │   │   └── SupplierPayment.cs
│   │   │   │
│   │   │   ├── Sales/
│   │   │   │   ├── SalesQuotation.cs
│   │   │   │   ├── SalesOrder.cs
│   │   │   │   ├── SalesOrderLine.cs
│   │   │   │   ├── DeliveryOrder.cs
│   │   │   │   ├── SalesInvoice.cs
│   │   │   │   ├── SalesInvoiceLine.cs
│   │   │   │   ├── CustomerPayment.cs
│   │   │   │   └── CreditNote.cs
│   │   │   │
│   │   │   ├── HRM/
│   │   │   │   ├── Employee.cs
│   │   │   │   ├── EmployeeContract.cs
│   │   │   │   ├── Designation.cs
│   │   │   │   ├── Department.cs
│   │   │   │   ├── AttendanceRecord.cs
│   │   │   │   ├── LeaveApplication.cs
│   │   │   │   ├── LeaveType.cs
│   │   │   │   ├── PayrollRun.cs
│   │   │   │   ├── PayslipLine.cs
│   │   │   │   └── SalaryStructure.cs
│   │   │   │
│   │   │   ├── CRM/
│   │   │   │   ├── Lead.cs
│   │   │   │   ├── Opportunity.cs
│   │   │   │   ├── Activity.cs
│   │   │   │   └── Campaign.cs
│   │   │   │
│   │   │   ├── Manufacturing/
│   │   │   │   ├── BillOfMaterial.cs
│   │   │   │   ├── BomComponent.cs
│   │   │   │   ├── WorkOrder.cs
│   │   │   │   ├── WorkOrderOperation.cs
│   │   │   │   ├── ProductionEntry.cs
│   │   │   │   └── MachineCenter.cs
│   │   │   │
│   │   │   ├── Projects/
│   │   │   │   ├── Project.cs
│   │   │   │   ├── ProjectTask.cs
│   │   │   │   ├── Milestone.cs
│   │   │   │   └── TimeEntry.cs
│   │   │   │
│   │   │   ├── Assets/
│   │   │   │   ├── FixedAsset.cs
│   │   │   │   ├── AssetDepreciation.cs
│   │   │   │   └── AssetDisposal.cs
│   │   │   │
│   │   │   └── SaaS/
│   │   │       ├── SubscriptionPlan.cs
│   │   │       ├── TenantSubscription.cs
│   │   │       ├── UsageRecord.cs
│   │   │       └── Invoice.cs
│   │   │
│   │   ├── ValueObjects/
│   │   │   ├── Money.cs                      # Amount + Currency, arithmetic operators
│   │   │   ├── Address.cs                    # Street, City, PostCode, Country
│   │   │   ├── PhoneNumber.cs
│   │   │   ├── EmailAddress.cs
│   │   │   └── DateRange.cs
│   │   │
│   │   ├── Enums/
│   │   │   ├── DocumentStatus.cs             # Draft, Submitted, Approved, Rejected, Cancelled
│   │   │   ├── PaymentStatus.cs
│   │   │   ├── ApprovalStatus.cs
│   │   │   ├── EmploymentType.cs
│   │   │   ├── LeaveStatus.cs
│   │   │   ├── OrderStatus.cs
│   │   │   └── TenantStatus.cs
│   │   │
│   │   ├── Events/                           # Domain events (published after DB commit via outbox)
│   │   │   ├── Finance/
│   │   │   │   ├── JournalPostedEvent.cs
│   │   │   │   └── InvoicePaidEvent.cs
│   │   │   ├── Inventory/
│   │   │   │   ├── StockMovedEvent.cs
│   │   │   │   └── LowStockAlertEvent.cs
│   │   │   ├── Sales/
│   │   │   │   ├── OrderConfirmedEvent.cs
│   │   │   │   └── DeliveryCompletedEvent.cs
│   │   │   └── HRM/
│   │   │       ├── PayrollApprovedEvent.cs
│   │   │       └── LeaveApprovedEvent.cs
│   │   │
│   │   ├── Exceptions/
│   │   │   ├── DomainException.cs
│   │   │   ├── BusinessRuleException.cs
│   │   │   └── ConcurrencyException.cs
│   │   │
│   │   └── Interfaces/                       # Domain-level repository contracts
│   │       ├── IRepository.cs                # Generic CRUD + Specification pattern
│   │       ├── IUnitOfWork.cs                # Commit, SaveChanges, BeginTransaction
│   │       └── IReadRepository.cs            # Async queryable reads (no tracking)
│   │
│   │
│   ├── ── ── ── ── ── ── ── ── ── ── ── ──
│   │   LAYER 2 — APPLICATION  (depends only on Domain)
│   ── ── ── ── ── ── ── ── ── ── ── ── ──
│   │
│   ├── ERP.Application/
│   │   ├── ERP.Application.csproj
│   │   │
│   │   ├── Common/
│   │   │   ├── Behaviours/                   # MediatR Pipeline Behaviours (ordered)
│   │   │   │   ├── LoggingBehaviour.cs       # Logs command name, user, duration
│   │   │   │   ├── ValidationBehaviour.cs    # Runs FluentValidation; throws if invalid
│   │   │   │   ├── PerformanceBehaviour.cs   # Warns on slow handlers (>500 ms)
│   │   │   │   ├── AuthorizationBehaviour.cs # Checks IAuthorizeRequest permissions
│   │   │   │   ├── TransactionBehaviour.cs   # Wraps command in IUnitOfWork transaction
│   │   │   │   └── CachingBehaviour.cs       # ICacheableQuery → Redis cache-aside
│   │   │   │
│   │   │   ├── Exceptions/
│   │   │   │   ├── NotFoundException.cs      # 404 — resource not found
│   │   │   │   ├── ForbiddenException.cs     # 403 — insufficient permission
│   │   │   │   ├── ValidationException.cs    # 400 — FluentValidation failures
│   │   │   │   ├── ConflictException.cs      # 409 — duplicate / concurrency
│   │   │   │   └── UnauthorizedException.cs  # 401 — not authenticated
│   │   │   │
│   │   │   ├── Interfaces/
│   │   │   │   ├── ICurrentUserService.cs    # UserId, TenantId, CompanyId, Permissions[]
│   │   │   │   ├── IDateTimeService.cs       # UtcNow(), Today() — mockable in tests
│   │   │   │   ├── IEmailService.cs          # SendAsync(to, subject, html, attachments)
│   │   │   │   ├── ISmsService.cs
│   │   │   │   ├── IFileStorageService.cs    # Upload, GetUrl, Delete (S3/MinIO)
│   │   │   │   ├── ICacheService.cs          # GetAsync, SetAsync, RemoveAsync (Redis)
│   │   │   │   ├── INotificationService.cs   # Push to SignalR + DB notification table
│   │   │   │   ├── IAuditService.cs          # LogChange(entity, oldVal, newVal)
│   │   │   │   ├── IPdfService.cs            # GenerateAsync(template, model) → byte[]
│   │   │   │   └── IExcelService.cs          # ExportAsync / ImportAsync
│   │   │   │
│   │   │   ├── Models/
│   │   │   │   ├── Result.cs                 # Result<T> monad (IsSuccess, Error, Value)
│   │   │   │   ├── PaginatedList.cs          # Page<T> with metadata
│   │   │   │   ├── ApiResponse.cs            # Envelope: data, message, errors, pagination
│   │   │   │   └── ErrorDetail.cs
│   │   │   │
│   │   │   └── Mappings/
│   │   │       └── MappingProfile.cs         # Global AutoMapper/Mapster configuration
│   │   │
│   │   └── Features/                         # Vertical slices — one folder per business domain
│   │       │
│   │       ├── Auth/
│   │       │   ├── Commands/
│   │       │   │   ├── Login/
│   │       │   │   │   ├── LoginCommand.cs
│   │       │   │   │   ├── LoginCommandHandler.cs
│   │       │   │   │   └── LoginCommandValidator.cs
│   │       │   │   ├── RefreshToken/
│   │       │   │   ├── Logout/
│   │       │   │   ├── ForgotPassword/
│   │       │   │   ├── ResetPassword/
│   │       │   │   └── VerifyOtp/
│   │       │   └── Queries/
│   │       │       └── GetCurrentUser/
│   │       │
│   │       ├── Tenants/
│   │       │   ├── Commands/
│   │       │   │   ├── CreateTenant/
│   │       │   │   ├── UpdateTenant/
│   │       │   │   ├── SuspendTenant/
│   │       │   │   └── ConfigureTenantModules/
│   │       │   └── Queries/
│   │       │       ├── GetTenantById/
│   │       │       └── GetAllTenants/
│   │       │
│   │       ├── Organizations/
│   │       │   ├── Companies/
│   │       │   │   ├── Commands/ (Create, Update, Activate, Deactivate)
│   │       │   │   └── Queries/  (GetById, GetAll, GetWithBranches)
│   │       │   ├── Branches/
│   │       │   ├── Departments/
│   │       │   └── CostCenters/
│   │       │
│   │       ├── Users/
│   │       │   ├── Commands/
│   │       │   │   ├── CreateUser/
│   │       │   │   │   ├── CreateUserCommand.cs
│   │       │   │   │   ├── CreateUserCommandHandler.cs
│   │       │   │   │   └── CreateUserCommandValidator.cs
│   │       │   │   ├── UpdateUser/
│   │       │   │   ├── ChangePassword/
│   │       │   │   ├── AssignRole/
│   │       │   │   └── DeactivateUser/
│   │       │   └── Queries/
│   │       │       ├── GetUserById/
│   │       │       └── GetUsersPaginated/
│   │       │
│   │       ├── Roles/
│   │       │   ├── Commands/ (Create, Update, Delete, AssignPermissions)
│   │       │   └── Queries/  (GetById, GetAll, GetPermissionMatrix)
│   │       │
│   │       ├── MasterData/
│   │       │   ├── Currencies/
│   │       │   ├── UnitOfMeasures/
│   │       │   ├── TaxCategories/
│   │       │   ├── PaymentTerms/
│   │       │   └── Geography/
│   │       │
│   │       ├── Customers/
│   │       │   ├── Commands/ (Create, Update, Merge, Deactivate)
│   │       │   └── Queries/  (GetById, Search, GetTransactionHistory)
│   │       │
│   │       ├── Suppliers/
│   │       │   ├── Commands/
│   │       │   └── Queries/
│   │       │
│   │       ├── Products/
│   │       │   ├── Commands/ (Create, Update, Activate, AddVariant, SetPricing)
│   │       │   └── Queries/  (GetById, Search, GetStockPosition, GetPriceHistory)
│   │       │
│   │       ├── Finance/
│   │       │   ├── ChartOfAccounts/
│   │       │   │   ├── Commands/ (Create, Update, Archive)
│   │       │   │   └── Queries/  (GetTree, GetById, GetLedger)
│   │       │   ├── JournalEntries/
│   │       │   │   ├── Commands/
│   │       │   │   │   ├── CreateJournalEntry/
│   │       │   │   │   │   ├── CreateJournalEntryCommand.cs
│   │       │   │   │   │   ├── CreateJournalEntryCommandHandler.cs  # Validates Dr=Cr, posts to ledger
│   │       │   │   │   │   └── CreateJournalEntryCommandValidator.cs
│   │       │   │   │   ├── ApproveJournalEntry/
│   │       │   │   │   └── ReverseJournalEntry/
│   │       │   │   └── Queries/  (GetById, GetPaginated, GetTrialBalance)
│   │       │   ├── AccountsReceivable/
│   │       │   ├── AccountsPayable/
│   │       │   ├── BankReconciliation/
│   │       │   ├── Budgeting/
│   │       │   └── FinancialReports/
│   │       │       ├── Queries/
│   │       │       │   ├── GetTrialBalance/
│   │       │       │   ├── GetProfitAndLoss/
│   │       │       │   ├── GetBalanceSheet/
│   │       │       │   └── GetCashFlowStatement/
│   │       │
│   │       ├── Purchase/
│   │       │   ├── Requisitions/
│   │       │   ├── PurchaseOrders/
│   │       │   │   ├── Commands/ (Create, Confirm, Receive, Cancel, ApproveReturn)
│   │       │   │   └── Queries/  (GetById, GetPaginated, GetPendingApprovals)
│   │       │   ├── GoodsReceipts/
│   │       │   ├── SupplierBills/
│   │       │   └── SupplierPayments/
│   │       │
│   │       ├── Inventory/
│   │       │   ├── StockEntries/
│   │       │   ├── StockTransfers/
│   │       │   ├── StockAdjustments/
│   │       │   ├── PhysicalCount/
│   │       │   └── Warehouses/
│   │       │
│   │       ├── Sales/
│   │       │   ├── Quotations/
│   │       │   ├── SalesOrders/
│   │       │   ├── Deliveries/
│   │       │   ├── SalesInvoices/
│   │       │   │   ├── Commands/ (Create, Submit, Approve, Cancel, RecordPayment)
│   │       │   │   └── Queries/  (GetById, GetPaginated, GetAgingReport)
│   │       │   └── CreditNotes/
│   │       │
│   │       ├── HRM/
│   │       │   ├── Employees/
│   │       │   ├── Attendance/
│   │       │   ├── Leave/
│   │       │   ├── Payroll/
│   │       │   │   ├── Commands/
│   │       │   │   │   ├── InitiatePayrollRun/
│   │       │   │   │   ├── ApprovePayrollRun/   # Human approval REQUIRED before disbursement
│   │       │   │   │   └── DisbursePayroll/
│   │       │   │   └── Queries/ (GetPayslip, GetPayrollSummary)
│   │       │   └── Performance/
│   │       │
│   │       ├── CRM/
│   │       │   ├── Leads/
│   │       │   ├── Opportunities/
│   │       │   ├── Activities/
│   │       │   └── Campaigns/
│   │       │
│   │       ├── Manufacturing/
│   │       │   ├── BillsOfMaterial/
│   │       │   ├── WorkOrders/
│   │       │   └── ProductionEntries/
│   │       │
│   │       ├── Projects/
│   │       │   ├── Projects/
│   │       │   ├── Tasks/
│   │       │   └── TimeEntries/
│   │       │
│   │       ├── Assets/
│   │       │   ├── FixedAssets/
│   │       │   └── Depreciation/
│   │       │
│   │       ├── Notifications/
│   │       │   ├── Commands/ (CreateNotification, MarkAsRead, MarkAllRead)
│   │       │   └── Queries/  (GetUnread, GetAll)
│   │       │
│   │       ├── Workflows/
│   │       │   ├── Commands/ (CreateWorkflowDefinition, TriggerWorkflow, ApproveStep)
│   │       │   └── Queries/  (GetPendingApprovals, GetWorkflowHistory)
│   │       │
│   │       ├── Reports/
│   │       │   └── Queries/  (dynamic report builder, export Excel/PDF)
│   │       │
│   │       └── SaaS/
│   │           ├── Plans/
│   │           ├── Subscriptions/
│   │           └── Billing/
│   │
│   │
│   ├── ── ── ── ── ── ── ── ── ── ── ── ──
│   │   CROSS-CUTTING — ERP.Shared  (no external deps — referenced by all layers)
│   ── ── ── ── ── ── ── ── ── ── ── ── ──
│   │
│   ├── ERP.Shared/
│   │   ├── ERP.Shared.csproj               # Only BCL dependencies — no circular refs
│   │   │
│   │   ├── Constants/
│   │   │   ├── Permissions.cs              # Permissions.Finance.Invoice.Create etc.
│   │   │   ├── CacheKeys.cs                # CacheKeys.Tenant, CacheKeys.Permission etc.
│   │   │   ├── RoleNames.cs                # "SuperAdmin", "TenantAdmin", "Accountant" …
│   │   │   ├── DocumentTypes.cs            # "SINV", "PINV", "GRN", "JV", "PR" …
│   │   │   └── AppSettings.cs              # Strongly-typed appsettings sections (records)
│   │   │
│   │   ├── Models/
│   │   │   ├── Result.cs                   # Result<T>: IsSuccess, Error, Value, implicit cast
│   │   │   ├── Error.cs                    # Error record: Code, Message, Type
│   │   │   ├── ApiResponse.cs              # Envelope<T>: data, message, errors[], pagination
│   │   │   ├── PaginatedList.cs            # Page<T>: items, pageNumber, pageSize, totalCount
│   │   │   └── ErrorDetail.cs              # Field-level error: field, message
│   │   │
│   │   ├── Enums/
│   │   │   ├── ErrorType.cs                # Validation, NotFound, Conflict, Forbidden, Failure
│   │   │   └── HttpStatusCodeExtensions.cs # Maps ErrorType → HTTP status code
│   │   │
│   │   └── Extensions/
│   │       ├── StringExtensions.cs         # ToSlug(), Truncate(), IsNullOrEmpty()
│   │       ├── DateTimeExtensions.cs       # ToFiscalPeriod(), ToLocalString(timezone)
│   │       ├── EnumerableExtensions.cs     # ToPaginatedList(), ToSelectOptions()
│   │       └── GuidExtensions.cs           # IsEmpty(), NewUuidV7()
│   │
│   │
│   ├── ── ── ── ── ── ── ── ── ── ── ── ──
│   │   LAYER 3 — INFRASTRUCTURE  (depends on Application + Domain)
│   ── ── ── ── ── ── ── ── ── ── ── ── ──
│   │
│   ├── ERP.Infrastructure/
│   │   ├── ERP.Infrastructure.csproj
│   │   │
│   │   ├── Persistence/
│   │   │   ├── ApplicationDbContext.cs        # EF Core DbContext; global TenantId query filter
│   │   │   ├── ApplicationDbContextFactory.cs # Design-time factory for migrations
│   │   │   │
│   │   │   ├── Configurations/                # IEntityTypeConfiguration<T> per entity
│   │   │   │   ├── Identity/
│   │   │   │   │   ├── ApplicationUserConfiguration.cs
│   │   │   │   │   └── PermissionConfiguration.cs
│   │   │   │   ├── Organization/
│   │   │   │   │   ├── TenantConfiguration.cs
│   │   │   │   │   ├── CompanyConfiguration.cs
│   │   │   │   │   └── BranchConfiguration.cs
│   │   │   │   ├── Finance/
│   │   │   │   │   ├── ChartOfAccountConfiguration.cs
│   │   │   │   │   ├── JournalEntryConfiguration.cs
│   │   │   │   │   └── JournalLineConfiguration.cs
│   │   │   │   ├── Inventory/
│   │   │   │   │   ├── ProductConfiguration.cs
│   │   │   │   │   ├── WarehouseConfiguration.cs
│   │   │   │   │   └── StockLedgerConfiguration.cs
│   │   │   │   ├── Sales/
│   │   │   │   │   ├── SalesOrderConfiguration.cs
│   │   │   │   │   └── SalesInvoiceConfiguration.cs
│   │   │   │   ├── Purchase/
│   │   │   │   ├── HRM/
│   │   │   │   └── [other modules]/
│   │   │   │
│   │   │   ├── Repositories/                  # Generic + domain-specific repositories
│   │   │   │   ├── GenericRepository.cs       # IRepository<T>: GetById, GetAll, Add, Update, Delete
│   │   │   │   ├── ReadRepository.cs          # IReadRepository<T>: AsNoTracking queries
│   │   │   │   ├── UnitOfWork.cs              # IUnitOfWork: wraps DbContext.SaveChangesAsync()
│   │   │   │   │
│   │   │   │   ├── Finance/
│   │   │   │   │   ├── IChartOfAccountRepository.cs
│   │   │   │   │   ├── ChartOfAccountRepository.cs
│   │   │   │   │   ├── IJournalEntryRepository.cs
│   │   │   │   │   └── JournalEntryRepository.cs   # Custom: GetTrialBalance(), GetLedgerEntries()
│   │   │   │   ├── Inventory/
│   │   │   │   │   ├── IProductRepository.cs
│   │   │   │   │   ├── ProductRepository.cs
│   │   │   │   │   ├── IStockRepository.cs
│   │   │   │   │   └── StockRepository.cs          # Custom: GetStockPosition(), GetMovements()
│   │   │   │   ├── Sales/
│   │   │   │   │   ├── ISalesOrderRepository.cs
│   │   │   │   │   ├── SalesOrderRepository.cs
│   │   │   │   │   ├── ISalesInvoiceRepository.cs
│   │   │   │   │   └── SalesInvoiceRepository.cs
│   │   │   │   ├── Purchase/
│   │   │   │   ├── HRM/
│   │   │   │   └── [other domain repositories]/
│   │   │   │
│   │   │   ├── Interceptors/
│   │   │   │   ├── AuditSaveChangesInterceptor.cs  # Auto-fills CreatedAt/By, UpdatedAt/By
│   │   │   │   ├── SoftDeleteInterceptor.cs         # Converts Delete → IsDeleted=true
│   │   │   │   ├── DomainEventDispatcherInterceptor.cs # Publishes domain events post-save
│   │   │   │   └── TenantFilterInterceptor.cs       # Enforces TenantId on all queries
│   │   │   │
│   │   │   ├── Outbox/                          # Transactional Outbox Pattern implementation
│   │   │   │   ├── OutboxMessage.cs             # Entity: Id, Type, Content (JSON), ProcessedAt
│   │   │   │   ├── OutboxMessageConfiguration.cs
│   │   │   │   ├── OutboxProcessor.cs           # Hangfire job: polls & dispatches unprocessed msgs
│   │   │   │   └── SaveOutboxMessagesInterceptor.cs # Saves domain events as outbox rows in same tx
│   │   │   │
│   │   │   ├── Migrations/                    # EF Core auto-generated migration files
│   │   │   │   └── [timestamped migration files]
│   │   │   │
│   │   │   └── SeedData/
│   │   │       ├── ApplicationDbContextSeed.cs  # Seeds default permissions, roles, superadmin
│   │   │       ├── MasterDataSeed.cs             # Countries, currencies, UOM, tax categories
│   │   │       └── DemoDataSeed.cs               # Sample tenant + data for development
│   │   │
│   │   ├── Identity/
│   │   │   ├── IdentityService.cs             # Implements IIdentityService (register, login, MFA)
│   │   │   ├── TokenService.cs                # JWT + refresh token generation and validation
│   │   │   ├── PermissionService.cs           # Permission matrix builder and cache loader
│   │   │   └── TwoFactorService.cs            # TOTP + OTP generation and verification
│   │   │
│   │   ├── Cache/
│   │   │   ├── RedisCacheService.cs           # Implements ICacheService using StackExchange.Redis
│   │   │   ├── CacheKeyBuilder.cs             # Namespaced key patterns: erp:{tenant}:{module}:{id}
│   │   │   └── DistributedLockService.cs      # RedLock implementation for critical sections
│   │   │
│   │   ├── Services/
│   │   │   ├── DateTimeService.cs             # Implements IDateTimeService
│   │   │   ├── CurrentUserService.cs          # Implements ICurrentUserService via IHttpContextAccessor
│   │   │   ├── EmailService.cs                # Implements IEmailService via MailKit + SMTP
│   │   │   ├── SmsService.cs                  # Implements ISmsService via Twilio / BulkSMS gateway
│   │   │   ├── FileStorageService.cs          # Implements IFileStorageService via MinIO / AWS S3
│   │   │   ├── PdfService.cs                  # Implements IPdfService via QuestPDF
│   │   │   ├── ExcelService.cs                # Implements IExcelService via ClosedXML
│   │   │   ├── NotificationService.cs         # Implements INotificationService via SignalR + DB
│   │   │   ├── AuditService.cs                # Implements IAuditService — JSONB diff storage
│   │   │   └── BackgroundJobService.cs        # Hangfire job enqueueing abstraction
│   │   │
│   │   ├── ExternalIntegrations/
│   │   │   ├── Payment/
│   │   │   │   ├── BkashPaymentService.cs
│   │   │   │   ├── NagadPaymentService.cs
│   │   │   │   └── StripePaymentService.cs
│   │   │   ├── Banking/
│   │   │   │   └── BankStatementImportService.cs
│   │   │   ├── ECommerce/
│   │   │   │   ├── DarazIntegrationService.cs
│   │   │   │   └── ShopifyWebhookHandler.cs
│   │   │   └── Communication/
│   │   │       ├── TwilioSmsService.cs
│   │   │       └── FirebasePushService.cs
│   │   │
│   │   └── DependencyInjection.cs             # Infrastructure.AddInfrastructure(services, config)
│   │
│   │
│   ├── ── ── ── ── ── ── ── ── ── ── ── ──
│   │   LAYER 4 — PRESENTATION  (API Host, depends on Application)
│   ── ── ── ── ── ── ── ── ── ── ── ── ──
│   │
│   └── ERP.Api/
│       ├── ERP.Api.csproj
│       ├── Program.cs                         # Minimal API host: builder.Services + app.Use* pipeline
│       ├── appsettings.json                   # Base config (overridden by environment)
│       ├── appsettings.Development.json
│       ├── appsettings.Production.json
│       │
│       ├── Controllers/                       # Thin controllers — only MediatR dispatch, no logic
│       │   ├── v1/
│       │   │   ├── AuthController.cs          # POST /api/v1/auth/login, /refresh, /logout
│       │   │   ├── UsersController.cs
│       │   │   ├── RolesController.cs
│       │   │   ├── TenantsController.cs
│       │   │   ├── CompaniesController.cs
│       │   │   ├── BranchesController.cs
│       │   │   ├── DepartmentsController.cs
│       │   │   ├── CustomersController.cs
│       │   │   ├── SuppliersController.cs
│       │   │   ├── ProductsController.cs
│       │   │   ├── FinanceController.cs
│       │   │   │   # GET  /api/v1/finance/chart-of-accounts
│       │   │   │   # POST /api/v1/finance/journal-entries
│       │   │   │   # GET  /api/v1/finance/trial-balance
│       │   │   ├── PurchaseController.cs
│       │   │   ├── InventoryController.cs
│       │   │   ├── SalesController.cs
│       │   │   ├── HrmController.cs
│       │   │   ├── PayrollController.cs
│       │   │   ├── CrmController.cs
│       │   │   ├── ManufacturingController.cs
│       │   │   ├── ProjectsController.cs
│       │   │   ├── AssetsController.cs
│       │   │   ├── NotificationsController.cs
│       │   │   ├── WorkflowsController.cs
│       │   │   ├── ReportsController.cs
│       │   │   └── SaaSController.cs
│       │   └── v2/                            # Breaking-change API versions go here
│       │
│       ├── Middleware/
│       │   ├── GlobalExceptionMiddleware.cs   # Catches all exceptions → ProblemDetails RFC 7807
│       │   ├── TenantResolutionMiddleware.cs  # Resolves TenantId from subdomain / JWT claim / header
│       │   ├── RequestLoggingMiddleware.cs    # Logs method, path, status, duration via Serilog
│       │   ├── RateLimitMiddleware.cs         # Sliding-window rate limiting per IP + user
│       │   └── CorrelationIdMiddleware.cs     # Injects X-Correlation-Id for distributed tracing
│       │
│       ├── Hubs/
│       │   ├── NotificationHub.cs             # SignalR: user/group notification push
│       │   ├── ChatHub.cs                     # SignalR: internal messaging
│       │   ├── DashboardHub.cs                # SignalR: live KPI streaming
│       │   └── PosHub.cs                      # SignalR: POS register events, receipt print
│       │
│       ├── Filters/
│       │   ├── ApiKeyAuthFilter.cs            # API key validation for integrations
│       │   └── ModelValidationFilter.cs       # Returns 400 with error list on model binding errors
│       │
│       ├── Extensions/
│       │   ├── ServiceCollectionExtensions.cs # Registers Swagger, CORS, Auth, Rate Limit, Health
│       │   ├── ApplicationBuilderExtensions.cs# Adds middleware in correct order
│       │   └── HealthCheckExtensions.cs       # /health/live + /health/ready endpoints
│       │
│       └── DependencyInjection.cs             # Api.AddApiServices(services)
│
│
└── tests/
    ├── ERP.UnitTests/
    │   ├── ERP.UnitTests.csproj               # xUnit + Moq + FluentAssertions
    │   ├── Domain/
    │   │   ├── ValueObjects/
    │   │   │   ├── MoneyTests.cs
    │   │   │   └── AddressTests.cs
    │   │   └── Entities/
    │   │       ├── JournalEntryTests.cs       # Double-entry validation rules
    │   │       └── PayrollRunTests.cs
    │   └── Application/
    │       ├── Finance/
    │       │   ├── CreateJournalEntryCommandHandlerTests.cs
    │       │   └── GetTrialBalanceQueryHandlerTests.cs
    │       ├── Inventory/
    │       ├── Sales/
    │       └── HRM/
    │
    ├── ERP.IntegrationTests/
    │   ├── ERP.IntegrationTests.csproj        # xUnit + Testcontainers + WebApplicationFactory
    │   ├── CustomWebApplicationFactory.cs     # Spins up real PostgreSQL + Redis containers
    │   ├── BaseIntegrationTest.cs             # Shared setup, teardown, HttpClient helpers
    │   └── Controllers/
    │       ├── AuthControllerTests.cs
    │       ├── SalesOrderControllerTests.cs
    │       ├── JournalEntryControllerTests.cs
    │       └── PayrollControllerTests.cs
    │
    └── ERP.ArchitectureTests/
        ├── ERP.ArchitectureTests.csproj       # NetArchTest.eNterprise
        └── ArchitectureTests.cs
            # Enforces:
            # - Domain has NO references to Application/Infrastructure/Api
            # - Application has NO references to Infrastructure/Api
            # - Infrastructure does NOT reference Api
            # - Controllers are thin (no business logic)
            # - All handlers are in Application.Features namespace
```

---

### 6.3 Repository Pattern — Interface & Implementation Contract

```csharp
// ERP.Domain/Interfaces/IRepository.cs
public interface IRepository<T> where T : BaseEntity
{
    Task<T?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<T>> GetAllAsync(CancellationToken ct = default);
    Task<IReadOnlyList<T>> FindAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default);
    Task AddAsync(T entity, CancellationToken ct = default);
    void Update(T entity);
    void Delete(T entity);                     // Sets IsDeleted = true via interceptor
    Task<bool> ExistsAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default);
    Task<int> CountAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default);
}

// ERP.Domain/Interfaces/IUnitOfWork.cs
public interface IUnitOfWork : IDisposable
{
    IRepository<T> Repository<T>() where T : BaseEntity;
    Task<int> SaveChangesAsync(CancellationToken ct = default);
    Task BeginTransactionAsync(CancellationToken ct = default);
    Task CommitTransactionAsync(CancellationToken ct = default);
    Task RollbackTransactionAsync(CancellationToken ct = default);
}

// ERP.Infrastructure/Persistence/Repositories/GenericRepository.cs
public class GenericRepository<T> : IRepository<T> where T : BaseEntity
{
    protected readonly ApplicationDbContext _context;
    protected readonly DbSet<T> _dbSet;
    public GenericRepository(ApplicationDbContext context) { _context = context; _dbSet = context.Set<T>(); }
    public async Task<T?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => await _dbSet.FirstOrDefaultAsync(e => e.Id == id, ct);
    public async Task AddAsync(T entity, CancellationToken ct = default)
        => await _dbSet.AddAsync(entity, ct);
    // ... other implementations
}
```

---

### 6.4 CQRS Handler — Canonical Pattern

```csharp
// Command
public sealed record CreateSalesInvoiceCommand(
    Guid CustomerId, Guid BranchId,
    DateOnly InvoiceDate, List<InvoiceLineDto> Lines
) : IRequest<Result<Guid>>, IAuthorizeRequest
{
    public string RequiredPermission => Permissions.Sales.Invoice.Create;
}

// Validator
public class CreateSalesInvoiceCommandValidator : AbstractValidator<CreateSalesInvoiceCommand>
{
    public CreateSalesInvoiceCommandValidator()
    {
        RuleFor(x => x.CustomerId).NotEmpty();
        RuleFor(x => x.Lines).NotEmpty().WithMessage("At least one line item required.");
        RuleFor(x => x.InvoiceDate).LessThanOrEqualTo(DateOnly.FromDateTime(DateTime.Today));
    }
}

// Handler
public sealed class CreateSalesInvoiceCommandHandler
    : IRequestHandler<CreateSalesInvoiceCommand, Result<Guid>>
{
    private readonly IUnitOfWork _uow;
    private readonly ICurrentUserService _user;
    private readonly INotificationService _notifications;

    public CreateSalesInvoiceCommandHandler(
        IUnitOfWork uow, ICurrentUserService user, INotificationService notifications)
    { _uow = uow; _user = user; _notifications = notifications; }

    public async Task<Result<Guid>> Handle(
        CreateSalesInvoiceCommand cmd, CancellationToken ct)
    {
        var invoice = SalesInvoice.Create(cmd.CustomerId, cmd.BranchId, cmd.InvoiceDate, cmd.Lines);
        await _uow.Repository<SalesInvoice>().AddAsync(invoice, ct);
        await _uow.SaveChangesAsync(ct);
        await _notifications.NotifyAsync(_user.UserId, $"Invoice #{invoice.Number} created.", ct);
        return Result<Guid>.Success(invoice.Id);
    }
}
```

---

### 6.5 Dependency Injection Registration Order

```csharp
// Program.cs — registration sequence
builder.Services
    .AddDomain()           // ERP.Domain (validators, domain services if any)
    .AddApplication()      // ERP.Application (MediatR, FluentValidation, AutoMapper, Behaviors)
    .AddInfrastructure(builder.Configuration)  // ERP.Infrastructure (DbContext, Redis, Repos, Services)
    .AddApiServices();     // ERP.Api (Swagger, CORS, Auth middleware, Rate Limiting, Health Checks)
```

---

### 6.6 Frontend — Complete Folder Structure (React + Vite + TypeScript)

> **Architecture:** Feature-first vertical slices. Each ERP module is a self-contained `features/<module>/` folder with its own components, hooks, API slice, types, and routes. Shared UI lives in `components/ui/`. Global state is Redux Toolkit; server state is RTK Query.

```
frontend/
├── index.html                                # Vite HTML entry point
├── vite.config.ts                            # Aliases, plugins (svgr, pwa), proxy to API
├── tsconfig.json                             # Strict mode, path aliases (@/*)
├── tsconfig.node.json
├── tailwind.config.ts                        # shadcn/ui tokens, dark mode, custom theme
├── postcss.config.js
├── .env.development                          # VITE_API_URL, VITE_WS_URL
├── .env.production
├── .eslintrc.cjs                             # ESLint + TypeScript + React Hooks rules
├── prettier.config.cjs
├── vitest.config.ts                          # Unit test config
│
└── src/
    │
    ├── main.tsx                              # ReactDOM.createRoot, Provider, BrowserRouter
    ├── App.tsx                               # Root route tree, theme provider, Toaster
    │
    ├── ── ── ── ── ── ── ── ── ──
    │   APP-WIDE CONFIGURATION
    ── ── ── ── ── ── ── ── ── ──
    │
    ├── app/
    │   ├── store.ts                          # configureStore: rootReducer + RTK Query middleware
    │   ├── hooks.ts                          # useAppDispatch, useAppSelector (typed)
    │   ├── rootReducer.ts                    # combineReducers: auth, ui, settings slices
    │   └── errorHandler.ts                   # Global RTK Query error handler (401 → logout)
    │
    ├── ── ── ── ── ── ── ── ── ──
    │   ROUTING & LAYOUTS
    ── ── ── ── ── ── ── ── ── ──
    │
    ├── routes/
    │   ├── index.tsx                         # createBrowserRouter — all route trees assembled
    │   ├── ProtectedRoute.tsx                # Auth guard: redirect to /login if no token
    │   ├── PermissionRoute.tsx               # Permission guard: 403 page if no permission
    │   ├── GuestRoute.tsx                    # Redirect to dashboard if already authenticated
    │   └── routes.ts                         # Route path constants (ROUTES.FINANCE.INVOICES etc.)
    │
    ├── layouts/
    │   ├── DashboardLayout.tsx               # Sidebar + Header + Breadcrumb + Outlet
    │   ├── AuthLayout.tsx                    # Centered card for login/forgot/reset screens
    │   ├── POSLayout.tsx                     # Full-screen POS terminal layout
    │   ├── PrintLayout.tsx                   # Clean layout for invoice/report print/PDF
    │   ├── EmptyLayout.tsx                   # Minimal wrapper (error pages, maintenance)
    │   └── components/
    │       ├── Sidebar.tsx                   # Collapsible, permission-filtered nav menu
    │       ├── SidebarNavItem.tsx
    │       ├── SidebarNavGroup.tsx
    │       ├── Header.tsx                    # Search bar, notifications bell, user menu
    │       ├── Breadcrumb.tsx
    │       ├── NotificationDropdown.tsx      # Real-time SignalR notification list
    │       ├── UserMenu.tsx
    │       └── ThemeToggle.tsx
    │
    ├── ── ── ── ── ── ── ── ── ──
    │   API LAYER (RTK Query)
    ── ── ── ── ── ── ── ── ── ──
    │
    ├── services/
    │   ├── baseApi.ts                        # fetchBaseQuery + prepareHeaders (JWT) + reauth
    │   ├── authApi.ts                        # login, logout, refresh, forgotPassword, verifyOtp
    │   ├── userApi.ts                        # getUsers, getUserById, createUser, updateUser
    │   ├── roleApi.ts                        # getRoles, getPermissionMatrix, assignPermissions
    │   ├── organizationApi.ts               # companies, branches, departments, costCenters
    │   ├── masterDataApi.ts                  # currencies, uom, taxes, paymentTerms, geography
    │   ├── customerApi.ts                    # customers CRUD + search + transaction history
    │   ├── supplierApi.ts
    │   ├── productApi.ts                     # products + variants + pricing + stock position
    │   ├── financeApi.ts                     # CoA, journals, AR, AP, bank reconciliation
    │   ├── budgetApi.ts
    │   ├── purchaseApi.ts                    # requisitions, PO, GRN, bills, payments
    │   ├── inventoryApi.ts                   # stock entries, transfers, adjustments, WMS
    │   ├── salesApi.ts                       # quotations, orders, deliveries, invoices
    │   ├── posApi.ts                         # sessions, cart, checkout, receipt
    │   ├── hrmApi.ts                         # employees, contracts, designations
    │   ├── attendanceApi.ts                  # attendance records, GPS logs
    │   ├── leaveApi.ts                       # leave types, applications, approvals
    │   ├── payrollApi.ts                     # payroll runs, payslips, salary structures
    │   ├── crmApi.ts                         # leads, opportunities, activities, campaigns
    │   ├── manufacturingApi.ts               # BOM, work orders, production entries
    │   ├── projectApi.ts                     # projects, tasks, milestones, time entries
    │   ├── assetApi.ts                       # fixed assets, depreciation, disposals
    │   ├── maintenanceApi.ts
    │   ├── fleetApi.ts
    │   ├── workflowApi.ts                    # workflow definitions, pending approvals
    │   ├── notificationApi.ts                # get unread, mark read, mark all read
    │   ├── reportApi.ts                      # dynamic report builder, export endpoints
    │   ├── dashboardApi.ts                   # KPIs, chart data, executive summary
    │   ├── saasApi.ts                        # plans, subscriptions, tenant admin
    │   └── addonApi.ts                       # addon upload, list, enable/disable
    │
    ├── ── ── ── ── ── ── ── ── ──
    │   GLOBAL STATE SLICES
    ── ── ── ── ── ── ── ── ── ──
    │
    ├── store/
    │   ├── authSlice.ts                      # user, token, permissions[], companyId, branchId
    │   ├── uiSlice.ts                        # sidebarOpen, activeModal, globalLoading
    │   └── settingsSlice.ts                  # theme, language, dateFormat, currency
    │
    ├── ── ── ── ── ── ── ── ── ──
    │   SHARED UI COMPONENT LIBRARY
    ── ── ── ── ── ── ── ── ── ──
    │
    ├── components/
    │   │
    │   ├── ui/                               # shadcn/ui primitives (auto-generated + customized)
    │   │   ├── button.tsx
    │   │   ├── input.tsx
    │   │   ├── select.tsx
    │   │   ├── dialog.tsx
    │   │   ├── sheet.tsx                     # Slide-over drawer
    │   │   ├── dropdown-menu.tsx
    │   │   ├── tooltip.tsx
    │   │   ├── popover.tsx
    │   │   ├── tabs.tsx
    │   │   ├── badge.tsx
    │   │   ├── card.tsx
    │   │   ├── separator.tsx
    │   │   ├── skeleton.tsx
    │   │   ├── switch.tsx
    │   │   ├── checkbox.tsx
    │   │   ├── radio-group.tsx
    │   │   ├── textarea.tsx
    │   │   ├── label.tsx
    │   │   ├── avatar.tsx
    │   │   ├── progress.tsx
    │   │   ├── calendar.tsx
    │   │   ├── date-picker.tsx
    │   │   ├── date-range-picker.tsx
    │   │   ├── command.tsx                   # Command palette / keyboard search
    │   │   └── alert.tsx
    │   │
    │   ├── data-table/                       # TanStack Table wrapper (reusable across all modules)
    │   │   ├── DataTable.tsx                 # Main table with sorting, filtering, pagination
    │   │   ├── DataTableToolbar.tsx          # Search, filter dropdowns, column visibility
    │   │   ├── DataTablePagination.tsx
    │   │   ├── DataTableColumnHeader.tsx     # Sortable column header with icons
    │   │   ├── DataTableFacetedFilter.tsx    # Multi-select filter chip (status, type)
    │   │   ├── DataTableRowActions.tsx       # View, Edit, Delete action dropdown per row
    │   │   └── DataTableSkeleton.tsx         # Loading skeleton
    │   │
    │   ├── forms/                            # Reusable React Hook Form + Zod field wrappers
    │   │   ├── FormInput.tsx                 # <FormField> + <Input> with error display
    │   │   ├── FormSelect.tsx                # <FormField> + <Select> (shadcn)
    │   │   ├── FormAsyncSelect.tsx           # Searchable async dropdown (react-select)
    │   │   ├── FormDatePicker.tsx
    │   │   ├── FormDateRangePicker.tsx
    │   │   ├── FormTextarea.tsx
    │   │   ├── FormSwitch.tsx
    │   │   ├── FormCheckbox.tsx
    │   │   ├── FormRichText.tsx              # Tiptap WYSIWYG editor wrapper
    │   │   ├── FormFileUpload.tsx            # Drag-and-drop + preview + progress
    │   │   ├── FormCurrencyInput.tsx         # Formatted currency field with symbol
    │   │   ├── FormPhoneInput.tsx            # Intl phone input with country flag
    │   │   └── FormSection.tsx               # Grouped form fields with section title
    │   │
    │   ├── charts/                           # Recharts wrappers (consistent theme + loading)
    │   │   ├── AreaChart.tsx
    │   │   ├── BarChart.tsx
    │   │   ├── LineChart.tsx
    │   │   ├── PieChart.tsx
    │   │   ├── DonutChart.tsx
    │   │   ├── ComposedChart.tsx
    │   │   └── ChartSkeleton.tsx
    │   │
    │   ├── feedback/                         # State feedback components
    │   │   ├── EmptyState.tsx                # No data illustration + CTA
    │   │   ├── ErrorState.tsx                # Error illustration + retry button
    │   │   ├── LoadingSpinner.tsx
    │   │   ├── PageLoader.tsx                # Full-page loading overlay
    │   │   ├── ConfirmDialog.tsx             # Reusable "Are you sure?" modal
    │   │   └── AlertBanner.tsx               # Info / warning / success inline banner
    │   │
    │   ├── common/                           # Cross-module utility components
    │   │   ├── PageHeader.tsx                # Title + breadcrumb + action buttons
    │   │   ├── SectionHeader.tsx             # Card section heading
    │   │   ├── StatusBadge.tsx               # Color-coded status chip (Draft/Approved etc.)
    │   │   ├── DocumentTimeline.tsx          # Audit trail / status history timeline
    │   │   ├── AttachmentList.tsx            # File attachment viewer + uploader
    │   │   ├── ApprovalActions.tsx           # Approve / Reject / Request Revision buttons
    │   │   ├── PrintButton.tsx               # Triggers print layout
    │   │   ├── ExportMenu.tsx                # Export to Excel / PDF / CSV dropdown
    │   │   ├── CurrencyDisplay.tsx           # Formatted amount with symbol
    │   │   ├── UserAvatar.tsx                # Avatar with initials fallback
    │   │   ├── BranchSelector.tsx            # Switch active branch from header
    │   │   ├── CompanySelector.tsx
    │   │   ├── SearchPalette.tsx             # Global Cmd+K search (Command component)
    │   │   └── PermissionGate.tsx            # <PermissionGate permission="Finance.Invoice.Create">
    │   │
    │   └── print/                            # Print/PDF-specific components
    │       ├── InvoicePrint.tsx
    │       ├── PurchaseOrderPrint.tsx
    │       ├── PayslipPrint.tsx
    │       └── ReportPrint.tsx
    │
    ├── ── ── ── ── ── ── ── ── ──
    │   FEATURE MODULES (Vertical Slices)
    ── ── ── ── ── ── ── ── ── ──
    │
    ├── features/
    │   │
    │   ├── auth/
    │   │   ├── pages/
    │   │   │   ├── LoginPage.tsx
    │   │   │   ├── ForgotPasswordPage.tsx
    │   │   │   ├── ResetPasswordPage.tsx
    │   │   │   └── VerifyOtpPage.tsx
    │   │   ├── components/
    │   │   │   └── LoginForm.tsx
    │   │   └── hooks/
    │   │       └── useAuth.ts                # login(), logout(), refreshToken()
    │   │
    │   ├── dashboard/
    │   │   ├── pages/
    │   │   │   └── DashboardPage.tsx
    │   │   └── components/
    │   │       ├── KpiCard.tsx               # Revenue, Orders, Stock, Payables
    │   │       ├── RevenueChart.tsx
    │   │       ├── TopProductsWidget.tsx
    │   │       ├── RecentOrdersWidget.tsx
    │   │       ├── CashFlowWidget.tsx
    │   │       ├── PendingApprovalsWidget.tsx
    │   │       └── DashboardWidgetGrid.tsx   # Drag-and-drop widget arrangement
    │   │
    │   ├── organization/
    │   │   ├── pages/
    │   │   │   ├── CompanyListPage.tsx
    │   │   │   ├── CompanyDetailPage.tsx
    │   │   │   ├── BranchListPage.tsx
    │   │   │   └── DepartmentListPage.tsx
    │   │   └── components/
    │   │       ├── CompanyForm.tsx
    │   │       ├── BranchForm.tsx
    │   │       └── OrgChartViewer.tsx
    │   │
    │   ├── users/
    │   │   ├── pages/
    │   │   │   ├── UserListPage.tsx
    │   │   │   ├── UserDetailPage.tsx
    │   │   │   └── UserCreatePage.tsx
    │   │   └── components/
    │   │       ├── UserForm.tsx
    │   │       ├── UserRoleAssignment.tsx
    │   │       └── UserActivityLog.tsx
    │   │
    │   ├── roles/
    │   │   ├── pages/
    │   │   │   ├── RoleListPage.tsx
    │   │   │   └── PermissionMatrixPage.tsx  # Module × Action checkbox grid
    │   │   └── components/
    │   │       ├── RoleForm.tsx
    │   │       └── PermissionCheckboxGrid.tsx
    │   │
    │   ├── master-data/
    │   │   ├── pages/
    │   │   │   ├── CurrencyPage.tsx
    │   │   │   ├── UomPage.tsx
    │   │   │   ├── TaxCategoryPage.tsx
    │   │   │   ├── PaymentTermsPage.tsx
    │   │   │   └── GeographyPage.tsx
    │   │   └── components/
    │   │
    │   ├── customers/
    │   │   ├── pages/
    │   │   │   ├── CustomerListPage.tsx
    │   │   │   ├── CustomerDetailPage.tsx    # 360° view: info, orders, invoices, payments
    │   │   │   └── CustomerCreatePage.tsx
    │   │   └── components/
    │   │       ├── CustomerForm.tsx
    │   │       ├── CustomerTransactionHistory.tsx
    │   │       └── CustomerCreditStatus.tsx
    │   │
    │   ├── suppliers/
    │   │   ├── pages/
    │   │   │   ├── SupplierListPage.tsx
    │   │   │   └── SupplierDetailPage.tsx
    │   │   └── components/
    │   │
    │   ├── products/
    │   │   ├── pages/
    │   │   │   ├── ProductListPage.tsx
    │   │   │   ├── ProductDetailPage.tsx
    │   │   │   ├── ProductCreatePage.tsx
    │   │   │   └── PricingPage.tsx
    │   │   └── components/
    │   │       ├── ProductForm.tsx
    │   │       ├── ProductVariantManager.tsx
    │   │       ├── ProductImageUploader.tsx
    │   │       └── StockPositionCard.tsx
    │   │
    │   ├── finance/
    │   │   ├── pages/
    │   │   │   ├── ChartOfAccountsPage.tsx   # Tree view + inline create
    │   │   │   ├── JournalEntryListPage.tsx
    │   │   │   ├── JournalEntryCreatePage.tsx
    │   │   │   ├── JournalEntryDetailPage.tsx
    │   │   │   ├── LedgerPage.tsx            # Account ledger with date filter
    │   │   │   ├── TrialBalancePage.tsx
    │   │   │   ├── ProfitLossPage.tsx
    │   │   │   ├── BalanceSheetPage.tsx
    │   │   │   ├── CashFlowPage.tsx
    │   │   │   ├── BankListPage.tsx
    │   │   │   ├── BankReconciliationPage.tsx
    │   │   │   ├── ARAgingPage.tsx
    │   │   │   └── APAgingPage.tsx
    │   │   └── components/
    │   │       ├── JournalEntryForm.tsx      # Dr/Cr line items with running balance
    │   │       ├── JournalLineTable.tsx      # Editable debit/credit rows
    │   │       ├── AccountTreeNode.tsx
    │   │       ├── TrialBalanceTable.tsx
    │   │       └── AgingReportTable.tsx
    │   │
    │   ├── budgeting/
    │   │   ├── pages/
    │   │   │   ├── BudgetListPage.tsx
    │   │   │   ├── BudgetCreatePage.tsx
    │   │   │   └── BudgetVsActualPage.tsx    # Budget vs Actual variance chart
    │   │   └── components/
    │   │
    │   ├── purchase/
    │   │   ├── pages/
    │   │   │   ├── RequisitionListPage.tsx
    │   │   │   ├── RequisitionCreatePage.tsx
    │   │   │   ├── PurchaseOrderListPage.tsx
    │   │   │   ├── PurchaseOrderCreatePage.tsx
    │   │   │   ├── PurchaseOrderDetailPage.tsx
    │   │   │   ├── GrnListPage.tsx
    │   │   │   ├── GrnCreatePage.tsx
    │   │   │   ├── SupplierBillListPage.tsx
    │   │   │   ├── SupplierBillCreatePage.tsx
    │   │   │   └── SupplierPaymentPage.tsx
    │   │   └── components/
    │   │       ├── PurchaseOrderForm.tsx
    │   │       ├── LineItemsTable.tsx        # Reusable item rows (qty, rate, tax, total)
    │   │       └── GrnMatchingView.tsx       # PO vs GRN vs Bill 3-way match UI
    │   │
    │   ├── inventory/
    │   │   ├── pages/
    │   │   │   ├── StockDashboardPage.tsx
    │   │   │   ├── StockListPage.tsx
    │   │   │   ├── StockTransferPage.tsx
    │   │   │   ├── StockAdjustmentPage.tsx
    │   │   │   ├── PhysicalCountPage.tsx
    │   │   │   ├── WarehouseListPage.tsx
    │   │   │   └── BatchSerialPage.tsx
    │   │   └── components/
    │   │       ├── StockMovementTable.tsx
    │   │       ├── WarehouseMap.tsx
    │   │       └── LowStockAlertList.tsx
    │   │
    │   ├── sales/
    │   │   ├── pages/
    │   │   │   ├── QuotationListPage.tsx
    │   │   │   ├── QuotationCreatePage.tsx
    │   │   │   ├── SalesOrderListPage.tsx
    │   │   │   ├── SalesOrderCreatePage.tsx
    │   │   │   ├── SalesOrderDetailPage.tsx
    │   │   │   ├── DeliveryListPage.tsx
    │   │   │   ├── DeliveryCreatePage.tsx
    │   │   │   ├── SalesInvoiceListPage.tsx
    │   │   │   ├── SalesInvoiceCreatePage.tsx
    │   │   │   ├── SalesInvoiceDetailPage.tsx
    │   │   │   ├── CustomerPaymentPage.tsx
    │   │   │   └── CreditNotePage.tsx
    │   │   └── components/
    │   │       ├── SalesOrderForm.tsx
    │   │       ├── InvoiceLineItems.tsx
    │   │       ├── InvoiceTotalsPanel.tsx    # Subtotal, tax, discount, grand total
    │   │       └── PaymentRecordForm.tsx
    │   │
    │   ├── pos/
    │   │   ├── pages/
    │   │   │   ├── PosTerminalPage.tsx       # Full-screen POS UI
    │   │   │   ├── PosSessionPage.tsx        # Open/close register
    │   │   │   └── PosReportPage.tsx         # Day-end summary
    │   │   └── components/
    │   │       ├── ProductGrid.tsx           # Touch-friendly product tiles
    │   │       ├── CartPanel.tsx             # Order cart with qty controls
    │   │       ├── PaymentModal.tsx          # Cash / card / mobile payment
    │   │       ├── ReceiptPrinter.tsx
    │   │       └── CustomerSearchBar.tsx
    │   │
    │   ├── hrm/
    │   │   ├── pages/
    │   │   │   ├── EmployeeListPage.tsx
    │   │   │   ├── EmployeeDetailPage.tsx    # Profile, contracts, documents, history
    │   │   │   ├── EmployeeCreatePage.tsx
    │   │   │   ├── DesignationPage.tsx
    │   │   │   └── EmployeeDocumentsPage.tsx
    │   │   └── components/
    │   │       ├── EmployeeForm.tsx
    │   │       ├── EmployeeCard.tsx
    │   │       └── ContractHistory.tsx
    │   │
    │   ├── attendance/
    │   │   ├── pages/
    │   │   │   ├── AttendanceListPage.tsx
    │   │   │   ├── AttendanceCalendarPage.tsx
    │   │   │   └── AttendanceReportPage.tsx
    │   │   └── components/
    │   │       ├── AttendanceGrid.tsx        # Month calendar with daily status
    │   │       └── CheckInOutPanel.tsx
    │   │
    │   ├── leave/
    │   │   ├── pages/
    │   │   │   ├── LeaveApplicationPage.tsx
    │   │   │   ├── LeaveApprovalPage.tsx
    │   │   │   ├── LeaveBalancePage.tsx
    │   │   │   └── HolidayCalendarPage.tsx
    │   │   └── components/
    │   │       ├── LeaveApplicationForm.tsx
    │   │       └── LeaveBalanceCard.tsx
    │   │
    │   ├── payroll/
    │   │   ├── pages/
    │   │   │   ├── PayrollDashboardPage.tsx
    │   │   │   ├── PayrollRunListPage.tsx
    │   │   │   ├── PayrollRunDetailPage.tsx  # Pre-approval review — human must approve
    │   │   │   ├── PayslipPage.tsx
    │   │   │   └── SalaryStructurePage.tsx
    │   │   └── components/
    │   │       ├── PayrollSummaryTable.tsx
    │   │       ├── PayslipCard.tsx
    │   │       └── PayrollApprovalActions.tsx
    │   │
    │   ├── crm/
    │   │   ├── pages/
    │   │   │   ├── LeadListPage.tsx
    │   │   │   ├── LeadDetailPage.tsx
    │   │   │   ├── OpportunityKanbanPage.tsx # Kanban by pipeline stage
    │   │   │   ├── ActivityPage.tsx
    │   │   │   └── CampaignPage.tsx
    │   │   └── components/
    │   │       ├── LeadForm.tsx
    │   │       ├── OpportunityCard.tsx
    │   │       └── ActivityTimeline.tsx
    │   │
    │   ├── manufacturing/
    │   │   ├── pages/
    │   │   │   ├── BomListPage.tsx
    │   │   │   ├── BomDetailPage.tsx
    │   │   │   ├── WorkOrderListPage.tsx
    │   │   │   ├── WorkOrderDetailPage.tsx
    │   │   │   └── ProductionEntryPage.tsx
    │   │   └── components/
    │   │       ├── BomTreeViewer.tsx
    │   │       └── WorkOrderTimeline.tsx
    │   │
    │   ├── projects/
    │   │   ├── pages/
    │   │   │   ├── ProjectListPage.tsx
    │   │   │   ├── ProjectDetailPage.tsx
    │   │   │   ├── TaskKanbanPage.tsx
    │   │   │   ├── GanttPage.tsx
    │   │   │   └── TimeEntryPage.tsx
    │   │   └── components/
    │   │       ├── ProjectCard.tsx
    │   │       ├── TaskCard.tsx
    │   │       ├── GanttChart.tsx
    │   │       └── TimeEntryForm.tsx
    │   │
    │   ├── assets/
    │   │   ├── pages/
    │   │   │   ├── AssetListPage.tsx
    │   │   │   ├── AssetDetailPage.tsx
    │   │   │   ├── DepreciationPage.tsx
    │   │   │   └── AssetDisposalPage.tsx
    │   │   └── components/
    │   │
    │   ├── maintenance/
    │   │   ├── pages/ (request, work order, schedule)
    │   │   └── components/
    │   │
    │   ├── fleet/
    │   │   ├── pages/ (vehicles, trips, fuel, maintenance)
    │   │   └── components/
    │   │
    │   ├── bi/
    │   │   ├── pages/
    │   │   │   ├── BiDashboardPage.tsx       # Configurable BI dashboard builder
    │   │   │   ├── ReportBuilderPage.tsx     # Drag-and-drop report designer
    │   │   │   ├── SavedReportsPage.tsx
    │   │   │   └── ScheduledReportsPage.tsx
    │   │   └── components/
    │   │       ├── ReportFilterPanel.tsx
    │   │       ├── ChartBuilder.tsx
    │   │       └── ExportControls.tsx
    │   │
    │   ├── workflows/
    │   │   ├── pages/
    │   │   │   ├── WorkflowDefinitionPage.tsx
    │   │   │   ├── PendingApprovalsPage.tsx   # My approvals queue
    │   │   │   └── WorkflowHistoryPage.tsx
    │   │   └── components/
    │   │       ├── ApprovalQueueTable.tsx
    │   │       └── WorkflowDesigner.tsx      # Visual flow editor
    │   │
    │   ├── notifications/
    │   │   ├── pages/
    │   │   │   └── AllNotificationsPage.tsx
    │   │   └── components/
    │   │       ├── NotificationItem.tsx
    │   │       └── NotificationBell.tsx      # Hooks into SignalR + RTK Query
    │   │
    │   ├── settings/
    │   │   ├── pages/
    │   │   │   ├── GeneralSettingsPage.tsx
    │   │   │   ├── SecuritySettingsPage.tsx
    │   │   │   ├── EmailSettingsPage.tsx
    │   │   │   ├── IntegrationsPage.tsx
    │   │   │   ├── LocalizationPage.tsx
    │   │   │   ├── DocumentTemplatesPage.tsx
    │   │   │   └── AddonsPage.tsx            # Upload & manage ERP add-on packages
    │   │   └── components/
    │   │
    │   ├── saas-admin/                       # Super-admin only (SaaS platform management)
    │   │   ├── pages/
    │   │   │   ├── TenantListPage.tsx
    │   │   │   ├── TenantDetailPage.tsx
    │   │   │   ├── PlanManagementPage.tsx
    │   │   │   ├── SubscriptionPage.tsx
    │   │   │   └── PlatformHealthPage.tsx
    │   │   └── components/
    │   │
    │   └── errors/
    │       ├── NotFoundPage.tsx              # 404
    │       ├── ForbiddenPage.tsx             # 403
    │       ├── ServerErrorPage.tsx           # 500
    │       └── MaintenancePage.tsx
    │
    ├── ── ── ── ── ── ── ── ── ──
    │   CUSTOM HOOKS
    ── ── ── ── ── ── ── ── ── ──
    │
    ├── hooks/
    │   ├── useAuth.ts                        # selectCurrentUser, permissions[], isAuthenticated
    │   ├── usePermission.ts                  # hasPermission('Finance.Invoice.Create') → boolean
    │   ├── useCurrentBranch.ts               # Active companyId + branchId from auth slice
    │   ├── useDebounce.ts                    # Debounce search input (300 ms)
    │   ├── useLocalStorage.ts
    │   ├── useMediaQuery.ts                  # Responsive breakpoint detection
    │   ├── useSignalR.ts                     # Connect/disconnect SignalR hub + event handlers
    │   ├── useNotifications.ts               # Real-time notification count + list
    │   ├── useConfirm.ts                     # Programmatic ConfirmDialog hook
    │   ├── usePrint.ts                       # Triggers PrintLayout + window.print()
    │   ├── useDocumentTitle.ts               # Sets <title> per page
    │   └── useInfiniteScroll.ts              # Intersection Observer for load-more
    │
    ├── ── ── ── ── ── ── ── ── ──
    │   TYPES & INTERFACES
    ── ── ── ── ── ── ── ── ── ──
    │
    ├── types/
    │   ├── api.ts                            # ApiResponse<T>, PaginatedList<T>, ErrorDetail
    │   ├── auth.ts                           # User, LoginRequest, TokenResponse, Permission
    │   ├── organization.ts                   # Company, Branch, Department
    │   ├── finance.ts                        # Account, JournalEntry, JournalLine
    │   ├── inventory.ts                      # Product, Variant, StockEntry, Warehouse
    │   ├── sales.ts                          # SalesOrder, Invoice, DeliveryOrder
    │   ├── purchase.ts                       # PurchaseOrder, GRN, SupplierBill
    │   ├── hrm.ts                            # Employee, Contract, Payroll, Payslip
    │   ├── crm.ts                            # Lead, Opportunity, Activity
    │   ├── common.ts                         # SelectOption, DateRange, FileAttachment
    │   └── enums.ts                          # DocumentStatus, ApprovalStatus, etc.
    │
    ├── ── ── ── ── ── ── ── ── ──
    │   UTILITIES
    ── ── ── ── ── ── ── ── ── ──
    │
    ├── utils/
    │   ├── currency.ts                       # formatCurrency(amount, currency, locale)
    │   ├── date.ts                           # formatDate(), toISO(), relativeTime() — date-fns
    │   ├── number.ts                         # formatNumber(), toFixed(), percentage()
    │   ├── validators.ts                     # Zod schemas for common fields
    │   ├── permissions.ts                    # PERMISSIONS constants object (Module.Feature.Action)
    │   ├── routes.ts                         # ROUTES constants object
    │   ├── download.ts                       # downloadBlob(response, filename)
    │   ├── errorParser.ts                    # Parse API ProblemDetails → user-friendly message
    │   ├── tableHelpers.ts                   # TanStack column def helpers
    │   └── cn.ts                             # clsx + tailwind-merge utility
    │
    ├── ── ── ── ── ── ── ── ── ──
    │   LOCALIZATION
    ── ── ── ── ── ── ── ── ── ──
    │
    ├── i18n/
    │   ├── config.ts                         # i18next initialization (en, bn, RTL support)
    │   └── locales/
    │       ├── en/
    │       │   ├── common.json
    │       │   ├── finance.json
    │       │   ├── hrm.json
    │       │   └── [module].json
    │       └── bn/                           # Bengali translations
    │           ├── common.json
    │           ├── finance.json
    │           └── [module].json
    │
    ├── ── ── ── ── ── ── ── ── ──
    │   REAL-TIME (SignalR)
    ── ── ── ── ── ── ── ── ── ──
    │
    ├── signalr/
    │   ├── signalRClient.ts                  # HubConnectionBuilder + auto-reconnect config
    │   ├── notificationHub.ts                # Connect to /hubs/notification
    │   └── posHub.ts                         # Connect to /hubs/pos
    │
    ├── ── ── ── ── ── ── ── ── ──
    │   TESTING
    ── ── ── ── ── ── ── ── ── ──
    │
    └── __tests__/
        ├── components/
        │   ├── DataTable.test.tsx
        │   ├── FormInput.test.tsx
        │   └── PermissionGate.test.tsx
        ├── hooks/
        │   ├── usePermission.test.ts
        │   └── useDebounce.test.ts
        ├── utils/
        │   ├── currency.test.ts
        │   └── errorParser.test.ts
        └── features/
            ├── auth/
            │   └── LoginPage.test.tsx
            └── finance/
                └── JournalEntryForm.test.tsx
```

---

### 6.7 Key Frontend Conventions

| Convention | Rule |
|:---|:---|
| **Naming** | Pages → `PascalCasePage.tsx`; components → `PascalCase.tsx`; hooks → `useCamelCase.ts` |
| **Routing** | All paths defined in `utils/routes.ts` as `ROUTES.MODULE.PAGE` constants — never hardcode strings |
| **API calls** | Only via RTK Query hooks — no direct `axios`/`fetch` in components |
| **Permissions** | Wrap sensitive UI with `<PermissionGate permission={PERMISSIONS.Finance.Invoice.Create}>` |
| **Forms** | Always `react-hook-form` + `zod` + form field wrapper components — no uncontrolled inputs |
| **State** | Server state → RTK Query cache; UI state → `uiSlice`; auth → `authSlice`; never `useState` for server data |
| **Imports** | Use `@/` alias for all internal imports (e.g., `import { Button } from '@/components/ui/button'`) |
| **Code splitting** | Every `features/<module>/pages/` is lazy-loaded via `React.lazy()` + `<Suspense>` |
| **Error boundaries** | Wrap each feature route in `<ErrorBoundary>` with module-specific fallback |
| **i18n** | All user-visible strings via `useTranslation()` hook — no raw strings in JSX |

---

## 7. Security & Authorization Architecture

1. **Authentication Flow:**
   - Identity management powered by ASP.NET Core Identity.
   - Dual-token model: Short-lived asymmetric JWT Access Token (15 minutes) + Long-lived cryptographically random Refresh Token (7 days) stored in HttpOnly, Secure, SameSite cookies or secure storage.
   - Multi-Factor Authentication (MFA/2FA) via TOTP (RFC 6238 / Authenticator App) and SMS/Email OTP.
2. **Authorization Engine:**
   - Hierarchical RBAC: Roles contain Permissions. Users are assigned one or more Roles within specific Company and Branch scopes.
   - Permission Matrix Format: `Module.Feature.Action` (e.g., `Finance.AccountsPayable.Approve`, `Inventory.StockTransfer.Create`).
   - Declarative Policy-Based Authorization via custom `[Authorize(Policy = Permissions.Finance.Invoice.Create)]` attributes.
   - Resource-based and record-ownership validation for branch and department boundary enforcement.
3. **Network & Web Defense:**
   - Strict CORS policy restricting frontend origin domains.
   - HTTPS enforcement with HSTS headers.
   - Protection against SQL Injection (parameterized EF Core queries), XSS (sanitized inputs), and CSRF.
   - Sliding-window rate limiting on all authentication and public-facing endpoints.
   - Account lockout after 5 consecutive failed login attempts with security notification.

---

## 8. Real-Time & Background Task Execution

1. **SignalR Real-Time Gateway:**
   - Hub endpoints for Instant Notifications, Live Chat, Dashboard KPI updates, and POS register events.
   - Scaled horizontally using the `StackExchange.Redis` SignalR backplane.
2. **Background Job Orchestration:**
   - **Hangfire:** Transactional background tasks, fire-and-forget email dispatch, report generation, and document OCR.
   - **Quartz.NET:** Precise recurring schedules (nightly payroll calculations, fiscal period locks, automated depreciation runs, subscription renewals).
   - High resilience: Dead-letter queue tracking, automatic exponential backoff retry policies, and execution audit logging.

---

## 9. Quality Assurance, Testing & DevOps Pipeline

1. **Automated Testing Suite:**
   - **Backend:** `xUnit` for test runner; `Moq` for interface mocking; `FluentAssertions` for readable assertions; `WebApplicationFactory` with `Testcontainers` spinning up real ephemeral PostgreSQL and Redis instances for integration testing.
   - **Frontend:** `Vitest` and `React Testing Library` for component unit testing; `Playwright` for cross-browser end-to-end regression testing.
   - **Static Analysis:** `SonarQube`, `ESLint`, `Prettier`, and Roslyn security analyzers enforced on every commit.
2. **CI/CD Pipeline (GitHub Actions):**
   - Stage 1: Lint, type-check, and format verification.
   - Stage 2: Unit test execution and code coverage calculation (>80% target).
   - Stage 3: Integration tests running against containerized PostgreSQL and Redis.
   - Stage 4: Docker image build and vulnerability scanning via Trivy.
   - Stage 5: Zero-downtime deployment to staging/production clusters.
3. **Observability Stack:**
   - Structured logging via `Serilog` streaming to `Seq` and `Sentry` for runtime exception monitoring.
   - Health probes (`/health/live`, `/health/ready`) integrated with container orchestrators.
   - Operational telemetry scraped via `Prometheus` and visualized in `Grafana` dashboards.

---

## 10. Core Implementation Blueprints & Concrete Templates

### 10.1 Standard `appsettings.json` Schema & Environment Configuration
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=erp_core;Username=postgres;Password=YourSecurePassword;Include Error Detail=true;",
    "Redis": "localhost:6379,abortConnect=false,connectTimeout=5000"
  },
  "JwtSettings": {
    "Secret": "ENTERPRISE_ERP_ULTRA_SECURE_256_BIT_SECRET_KEY_CHANGE_IN_PROD",
    "Issuer": "ERP.Api",
    "Audience": "ERP.WebClient",
    "AccessTokenExpirationMinutes": 15,
    "RefreshTokenExpirationDays": 7
  },
  "Cors": {
    "AllowedOrigins": [ "http://localhost:5173", "https://app.erpsaas.com" ]
  },
  "FileStorage": {
    "Provider": "MinIO", // "MinIO" or "S3" or "Local"
    "Endpoint": "localhost:9000",
    "BucketName": "erp-attachments",
    "AccessKey": "minioadmin",
    "SecretKey": "minioadmin",
    "UseSsl": false
  },
  "Serilog": {
    "MinimumLevel": {
      "Default": "Information",
      "Override": {
        "Microsoft": "Warning",
        "Microsoft.Hosting.Lifetime": "Information",
        "Microsoft.EntityFrameworkCore.Database.Command": "Warning"
      }
    },
    "WriteTo": [
      { "Name": "Console" },
      { "Name": "Seq", "Args": { "serverUrl": "http://localhost:5341" } }
    ]
  }
}
```

### 10.2 Global Exception Middleware (RFC 7807 ProblemDetails)
```csharp
// ERP.Api/Middleware/GlobalExceptionMiddleware.cs
public class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;

    public GlobalExceptionMiddleware(RequestDelegate next, ILogger<GlobalExceptionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception occurred: {Message}", ex.Message);
            await HandleExceptionAsync(context, ex);
        }
    }

    private static async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        context.Response.ContentType = "application/problem+json";

        var (statusCode, title, detail, errors) = exception switch
        {
            ValidationException valEx => (
                StatusCodes.Status400BadRequest,
                "Validation Error",
                "One or more validation failures have occurred.",
                valEx.Errors.GroupBy(e => e.PropertyName)
                           .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray())
            ),
            NotFoundException notFoundEx => (
                StatusCodes.Status404NotFound,
                "Resource Not Found",
                notFoundEx.Message,
                null
            ),
            ForbiddenException => (
                StatusCodes.Status403Forbidden,
                "Access Denied",
                "You do not have permission to perform this action.",
                null
            ),
            UnauthorizedException => (
                StatusCodes.Status401Unauthorized,
                "Unauthorized",
                "Authentication credentials missing or invalid.",
                null
            ),
            ConflictException confEx => (
                StatusCodes.Status409Conflict,
                "Conflict",
                confEx.Message,
                null
            ),
            _ => (
                StatusCodes.Status500InternalServerError,
                "Internal Server Error",
                "An unexpected error occurred. Please contact system administrator.",
                null
            )
        };

        context.Response.StatusCode = statusCode;

        var problemDetails = new ProblemDetails
        {
            Status = statusCode,
            Title = title,
            Detail = detail,
            Instance = context.Request.Path
        };

        if (errors != null)
        {
            problemDetails.Extensions["errors"] = errors;
        }

        await context.Response.WriteAsync(JsonSerializer.Serialize(problemDetails));
    }
}
```

### 10.3 RTK Query BaseApi with Mutex Auto-Reauth Flow
```typescript
// frontend/src/services/baseApi.ts
import { createApi, fetchBaseQuery, BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { Mutex } from 'async-mutex';
import { RootState } from '@/app/store';
import { setCredentials, logOut } from '@/store/authSlice';

const mutex = new Mutex();

const baseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL || '/api/v1',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.accessToken;
    const branchId = (getState() as RootState).auth.currentBranchId;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (branchId) headers.set('X-Branch-Id', branchId);
    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions
) => {
  await mutex.waitForUnlock();
  let result = await baseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    if (!mutex.isLocked()) {
      const release = await mutex.acquire();
      try {
        const refreshToken = (api.getState() as RootState).auth.refreshToken;
        if (refreshToken) {
          const refreshResult = await baseQuery(
            {
              url: '/auth/refresh-token',
              method: 'POST',
              body: { refreshToken },
            },
            api,
            extraOptions
          );

          if (refreshResult.data) {
            api.dispatch(setCredentials(refreshResult.data as any));
            // Retry the original query with refreshed token
            result = await baseQuery(args, api, extraOptions);
          } else {
            api.dispatch(logOut());
          }
        } else {
          api.dispatch(logOut());
        }
      } finally {
        release();
      }
    } else {
      await mutex.waitForUnlock();
      result = await baseQuery(args, api, extraOptions);
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'baseApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'User', 'Role', 'Company', 'Branch', 'Product', 'Account',
    'Journal', 'Invoice', 'PurchaseOrder', 'Inventory', 'Payroll', 'Workflow'
  ],
  endpoints: () => ({}),
});
```

### 10.4 Vite & TypeScript Path Alias Configuration (`vite.config.ts`)
```typescript
// frontend/vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
      '/hubs': {
        target: 'http://localhost:5000',
        ws: true,
      },
    },
  },
});
```


