# SYSTEM REQUIREMENTS, PREREQUISITES & ARCHITECTURAL INVENTORY

> **Document ID:** `PROMPT-10-PREREQUISITES`  
> **Target Audience:** Lead Enterprise Architect, Full-Stack Engineers, DevOps Engineers, and System Administrators  
> **Status:** Canonical Specification

---

## 1. Executive Overview

This document provides the definitive, end-to-end list of every hardware, software, database, security, networking, and runtime prerequisite required to build, deploy, execute, and scale the Horizon Enterprise ERP system.

---

## 2. Infrastructure & Hardware Sizing

### 2.1 Minimal Local Development Workstation
| Resource | Minimum Specification | Recommended Specification |
|:---|:---|:---|
| **CPU** | 4 Cores (x86_64 or Apple Silicon) | 8+ Cores (Intel i7/Ryzen 7 / Apple M2/M3) |
| **RAM** | 16 GB DDR4/DDR5 | 32 GB DDR5 |
| **Disk Storage** | 50 GB NVMe SSD free space | 100+ GB NVMe SSD |
| **Operating System** | Windows 11 / Ubuntu 22.04 LTS / macOS 14+ | Windows 11 Pro / Ubuntu 24.04 LTS |
| **Network** | Broadband internet connection | Low-latency 100+ Mbps fiber |

### 2.2 Production Enterprise Cloud Cluster (10,000+ Concurrent Users)
| Tier | Host Node Sizing | Replicas / Topology | Responsibility |
|:---|:---|:---|:---|
| **Web / Reverse Proxy** | 4 vCPU, 8 GB RAM | 2x Active-Active (Nginx / Cloudflare) | SSL termination, rate limiting, gzip/brotli |
| **Backend API Nodes** | 8 vCPU, 16 GB RAM | 3-6x Horizontally Scaled Nodes | ASP.NET Core .NET 10 LTS stateless pods |
| **Primary Relational DB** | 16 vCPU, 64 GB RAM | Primary + 2 Read Replicas (PostgreSQL 17) | Relational ACID storage, WAL streaming |
| **Cache & Realtime** | 4 vCPU, 16 GB RAM | Redis 7 Sentinel / Cluster (3 Nodes) | Distributed cache, distributed lock, Pub/Sub |
| **PowerSync Service** | 4 vCPU, 8 GB RAM | 2x Sync Workers | PostgreSQL replication stream to SQLite OPFS |
| **Background Workers** | 4 vCPU, 8 GB RAM | 2x Nodes (Hangfire / Quartz.NET) | Asynchronous jobs, report generation, emails |
| **Object Storage** | S3 / MinIO / GCS | Multi-AZ High Availability | Invoices, attachments, module upload bundles |

---

## 3. Software Dependencies & Runtime Engines

### 3.1 Backend Toolchain & Packages
1. **.NET SDK 10 LTS** (C# 13 / 14 support):
   - Command: `dotnet --version` (verified .NET 10+ runtime)
2. **PostgreSQL 17.x**:
   - Extensions: `uuid-ossp`, `pgcrypto`, `pg_trgm`, `btree_gist`, `timescaledb` (optional for IoT)
3. **Redis Server 7.2+**:
   - Persistence: RDB + AOF enabled
4. **Dapper ORM 2.1+**:
   - High-throughput zero-allocation micro-ORM runtime
5. **Npgsql 8.x+**:
   - Native PostgreSQL connection driver with connection pooling (`MinPoolSize=10`, `MaxPoolSize=250`)
6. **MediatR 12.x+**:
   - In-process mediator pattern for CQRS command/query pipeline
7. **FluentValidation 11.x+**:
   - Strongly-typed business validation pipeline
8. **BCrypt.Net-Next 4.x+**:
   - Password hashing work factor >= 11
9. **Microsoft.AspNetCore.Authentication.JwtBearer**:
   - Asymmetric RS256 or HS512 JWT access & refresh token authentication
10. **SignalR Core**:
    - WebSocket bidirectional push notification channel
11. **QuestPDF & ClosedXML / EPPlus**:
    - High-fidelity PDF generation and Excel export/import parsing

### 3.2 Frontend Toolchain & Packages
1. **Node.js 22 LTS** & **npm 10+** (or pnpm 9+):
   - Command: `node -v` (>= 20.12.0)
2. **React 19 + TypeScript 5.7+**:
   - Strict typing with `verbatimModuleSyntax` compatibility
3. **Vite 6.x+**:
   - Ultra-fast ESM development bundler and Rollup chunking optimizer
4. **Tailwind CSS v4**:
   - Modern semantic class engine and JIT design system
5. **PowerSync Web SDK (`@powersync/web`)**:
   - WebAssembly SQLite engine (`wa-sqlite`) with OPFS (Origin Private File System) persistence
6. **Redux Toolkit (`@reduxjs/toolkit`) & RTK Query**:
   - Global client state, authentication mutex refresh, cache invalidation tags
7. **React Router DOM v7**:
   - Nested route layout, data routers, route guards (`ProtectedRoute`)
8. **@tanstack/react-table v8**:
   - Virtualized pagination, multi-sort, global search, and column visibility
9. **lucide-react & Radix UI**:
   - Accessible primitives, dialogs, dropdowns, tooltips, popovers
10. **i18next & react-i18next**:
    - Multi-language localization (English, Bengali, Arabic, etc.)

---

## 4. Network Ports & Firewall Rules

| Service | Default Port | Internal / External | Protocol | Purpose |
|:---|:---|:---|:---|:---|
| **Frontend Dev Server** | `5173` | Internal Dev | HTTP / WS | Vite HMR Development Server |
| **Backend REST API** | `5000` / `5001` | Internal / Reverse Proxy | HTTP / HTTPS | ASP.NET Core presentation layer |
| **PostgreSQL 17** | `5432` | Internal VPC only | TCP | Primary database server |
| **Redis Cache** | `6379` | Internal VPC only | TCP | Distributed caching & locks |
| **PowerSync Service** | `8080` | Internal / WSS | HTTP / WS | Real-time SQLite client synchronization |
| **Hangfire Dashboard** | `5000/hangfire` | Secured Admin | HTTPS | Background job management console |
| **OpenAPI / Swagger** | `5000/swagger` | Internal Dev / Staging | HTTPS | Interactive API explorer & documentation |

---

## 5. Environment Variables & Secret Configuration Checklist

```bash
# -------------------------------------------------------------
# APPLICATION RUNTIME ENVIRONMENT
# -------------------------------------------------------------
ASPNETCORE_ENVIRONMENT=Development
ASPNETCORE_URLS=http://0.0.0.0:5000

# -------------------------------------------------------------
# DATABASE PERSISTENCE (POSTGRESQL 17)
# -------------------------------------------------------------
Database__Host=localhost
Database__Port=5432
Database__Database=erp_core
Database__Username=postgres
Database__Password=<ENTERPRISE_DB_PASSWORD>
Database__SslMode=Prefer
Database__MinPoolSize=10
Database__MaxPoolSize=250

# -------------------------------------------------------------
# DISTRIBUTED CACHE & LOCKS (REDIS 7)
# -------------------------------------------------------------
Redis__ConnectionString=localhost:6379,abortConnect=false,connectTimeout=5000,syncTimeout=5000
Redis__InstanceName=ERP_

# -------------------------------------------------------------
# SECURITY & JWT BEARER TOKENS
# -------------------------------------------------------------
Jwt__Secret=<MINIMUM_64_CHARACTER_CRYPTOGRAPHIC_SECRET_KEY>
Jwt__Issuer=https://api.enterprise.erp
Jwt__Audience=https://app.enterprise.erp
Jwt__AccessTokenExpirationMinutes=60
Jwt__RefreshTokenExpirationDays=7

# -------------------------------------------------------------
# POWERSYNC LOCAL-FIRST SYNC ENGINE
# -------------------------------------------------------------
PowerSync__Endpoint=http://localhost:8080
PowerSync__PublicKey=<POWERSYNC_PUBLIC_KEY>
PowerSync__PrivateKey=<POWERSYNC_PRIVATE_KEY>

# -------------------------------------------------------------
# OBJECT STORAGE & UPLOAD BUNDLES
# -------------------------------------------------------------
Storage__Provider=LocalFileSystem # S3 | GCS | LocalFileSystem
Storage__LocalBasePath=h:\ERP\storage\uploads
Storage__MaxUploadSizeBytes=104857600 # 100 MB for .erp-addon bundles

# -------------------------------------------------------------
# EMAIL (SMTP / SENDGRID)
# -------------------------------------------------------------
Smtp__Host=smtp.sendgrid.net
Smtp__Port=587
Smtp__Username=apikey
Smtp__Password=<SENDGRID_API_KEY>
Smtp__FromEmail=noreply@enterprise.erp
Smtp__FromName=Horizon ERP System
```

---

## 6. Directory Structure & Workspace Verification

```
H:\ERP
├── .env.example                                  # Master environment template
├── AGENTS.md                                     # AI Operating Guidelines & Constraints
├── HowToSetup.md                                 # First-time clean-machine install guide
├── backend/                                      # Clean Architecture .NET Solution
│   ├── ERP.slnx                                  # Solution File
│   ├── src/
│   │   ├── ERP.Domain/                           # Pure Entities, Enums, Domain Rules
│   │   ├── ERP.Application/                      # CQRS Commands, Queries, MediatR, DTOs
│   │   ├── ERP.Infrastructure/                   # Dapper ORM, PostgreSQL, Redis, Modules
│   │   ├── ERP.Shared/                           # Result<T>, ApiResponse<T>, Utilities
│   │   └── ERP.Api/                              # Controllers, SignalR Hubs, Middleware
│   └── tests/                                    # Unit & Integration Tests
├── frontend/                                     # React 19 + TypeScript + Vite
│   ├── package.json                              # Dependencies & NPM scripts
│   ├── vite.config.ts                            # Vite configuration
│   └── src/
│       ├── app/                                  # Redux Store (`store.ts`)
│       ├── store/                                # Slices (`authSlice.ts`)
│       ├── db/                                   # PowerSync Schema (`schema.ts`)
│       ├── layouts/                              # Layouts (`HorizonAppLayout.tsx`)
│       ├── features/                             # 28 Feature modules + Addons
│       └── components/                           # Design System components
├── infrastructure/                               # Docker & DB Seeds
│   ├── docker-compose.yml                        # Postgres 17, Redis, MinIO
│   └── database/
│       └── schema.sql                            # Canonical DDL & Initial Seeds
└── prompts/                                      # Master Engineering Prompts & API Catalogs
    ├── 00_MASTER_EXECUTIVE_PROMPT.md
    ├── ...
    ├── 10_SYSTEM_REQUIREMENTS_AND_PREREQUISITES_PROMPT.md
    ├── 11_COMPREHENSIVE_3000_PLUS_API_CATALOG_PART1_CORE_FINANCE_OPERATIONS.md
    ├── 12_COMPREHENSIVE_3000_PLUS_API_CATALOG_PART2_PEOPLE_MANUFACTURING_LOGISTICS.md
    └── 13_COMPREHENSIVE_3000_PLUS_API_CATALOG_PART3_COMMON_SYSTEM_ADDONS_PLUGINS.md
```

