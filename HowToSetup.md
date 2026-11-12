# Setup and Deployment Guide (HowToSetup.md)

This document provides a clean-machine setup guide for the Enterprise ERP System. A reviewer or developer starting on a fresh machine can follow these instructions to restore dependencies, prepare the database, and run both backend and frontend applications.

---

## 1. System Prerequisites

Ensure the following tools are installed on your machine:

| Tool | Minimum Version | Recommended Version | Purpose |
|---|---|---|---|
| **.NET SDK** | 10.0 / 11.0 Preview | .NET 11.0 SDK | Backend API & Application Services |
| **Node.js** | 20.x LTS | 22.x LTS | Frontend Tooling & Vite Dev Server |
| **npm** | 10.x | 10.x+ | Node Package Manager |
| **Docker & Docker Compose** | 24.x+ | Latest Desktop | Containerized PostgreSQL 17 & Redis |
| *(Alternative to Docker)* | PostgreSQL 17, Redis 7+ | Latest Stable | Bare-metal Database & Cache |

---

## 2. Environment Configuration

1. Clone or extract the repository archive to your workspace directory:
   ```bash
   cd h:/ERP  # Or your project directory
   ```

2. Review the safe environment example template:
   ```bash
   cp .env.example .env
   ```
   *(Note: The archive does not include live production secrets. Default local development values in `.env.example` are pre-configured for local testing).*

---

## 3. Database & Cache Initialization

### Option A: Using Docker Compose (Recommended)

Start PostgreSQL 17 and Redis services in the background:
```bash
docker compose up -d
```

Verify that the containers are healthy:
```bash
docker compose ps
```

Apply the database schema and demo seed data:
```bash
# Execute the SQL schema against the PostgreSQL container
docker exec -i erp_postgres psql -U postgres -d erp_core < infrastructure/database/schema.sql
```

### Option B: Using Local PostgreSQL

If you have a local PostgreSQL 17 instance running on port 5432:
1. Create the database:
   ```sql
   CREATE DATABASE erp_core;
   ```
2. Execute the schema script:
   ```bash
   psql -U postgres -d erp_core -f infrastructure/database/schema.sql
   ```

The script `infrastructure/database/schema.sql` automatically:
- Enables `uuid-ossp` and `pg_trgm` extensions.
- Creates all required core relational tables (`companies`, `branches`, `users`, `refreshtokens`, `chartofaccounts`, `journalentries`, `journallines`, `auditlogs`, `sequencenumbers`).
- Creates performance indexes and soft-delete filters.
- Seeds demo organization, branch, chart of accounts, and the default SuperAdmin account.

---

## 4. Backend Setup & Run

1. Open a terminal and navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Restore all NuGet packages:
   ```bash
   dotnet restore
   ```

3. Build the backend solution:
   ```bash
   dotnet build --no-incremental
   ```

4. Launch the ASP.NET Core API server:
   ```bash
   dotnet run --project src/ERP.Api/ERP.Api.csproj --urls "http://localhost:5000"
   ```

5. The API will be available at:
   - Root URL: `http://localhost:5000`
   - OpenAPI Specification: `http://localhost:5000/openapi/v1.json`
   - SignalR Real-time Hub: `http://localhost:5000/hubs/notifications`

---

## 5. Frontend Setup & Run

1. Open a second terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install pinned dependencies from the lockfile:
   ```bash
   npm ci
   # or: npm install
   ```

3. Build the production bundle (Verifies TypeScript and Vite bundling):
   ```bash
   npm run build
   ```

4. Launch the local development server:
   ```bash
   npm run dev -- --port 5173
   ```

5. Access the Web Application:
   - Open your modern browser (Chrome, Edge, Firefox, or Safari) at: `http://localhost:5173`

---

## 6. Demo Access & Default Credentials

Use the pre-seeded credentials to sign in:

| Field | Value | Notes |
|---|---|---|
| **Email** | `admin@erp.com` | Pre-configured SuperAdmin user |
| **Password** | `Admin@123456` | Securely hashed with BCrypt in database |
| **Company** | Dhaka Enterprise Group Ltd | Pre-seeded multi-tenant company (`DEG-01`) |
| **Branch** | Main Branch (Gulshan) | Primary operational branch (`MB-01`) |
| **Role** | `Admin` / `SuperAdmin` | Full administrative privileges |

---

## 7. Verifying Features & Security

- **Authentication & Roles:** Every mutating endpoint (`POST /api/v1/companies`, `POST /api/v1/finance/journal-entries`, `POST /api/v1/auth/register`) enforces JWT Bearer tokens with Role-based access control. Unauthenticated requests receive `401 Unauthorized` or `403 Forbidden`.
- **Local-First Synchronization:** The frontend leverages `@powersync/web` and SQLite WASM (`wa-sqlite`) with OPFS for sub-second offline reads and automatic background synchronization.
- **Audit Logging:** All financial transactions and organizational mutations record immutable audit logs with user ID, timestamp, IP address, and changed values.
- **Command Palette:** Press `Ctrl + K` (or `Cmd + K` on macOS) anywhere in the application to access global navigation and quick actions.
- **Localization:** Toggle between English (`EN`) and Bengali (`বাংলা`) using the language switcher in the top navigation bar.

---

## 8. Clean Packaging Verification

When creating a zip archive or submitting for review, ensure the following directories are excluded:
- `backend/**/bin/`
- `backend/**/obj/`
- `frontend/node_modules/`
- `frontend/dist/`
- `.git/`
- Any active `.sqlite` or `.sqlite-wal` files
- Real `.env` files (ship `.env.example` only)

