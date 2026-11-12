# CLAUDE.md

This file points to the canonical agent guidelines and system architecture documentation for this repository.

Please refer to [AGENTS.md](file:///H:/ERP/AGENTS.md) for full architecture standards, command reference, Dapper ORM guidelines, security policies, and frontend conventions.

## Quick Reference Summary
- **Backend Architecture:** ASP.NET Core (.NET 11) + Clean Architecture + MediatR CQRS + Dapper ORM + Npgsql (PostgreSQL 17) + Redis.
- **Frontend Architecture:** React 19 + TypeScript + Vite + Tailwind CSS v4 + PowerSync Local-First SQLite (WASM/OPFS) + RTK Query.
- **Modular System:** Required Core (`Organization`, `Security`, `Finance`, `MasterData`), Pluggable Features (`Inventory`, `Purchasing`, `Sales`, `HRM`, `CRM`, `POS`, `Budgeting`, `Ecommerce`), and Dynamic Industry Add-ons (`Restaurant`, `School`, `Hospital`, `Garments`).
- **Mutating Endpoints:** Require `[Authorize(Roles = "...")]`.
- **Database Script:** Canonical DDL & seed in `infrastructure/database/schema.sql`.
- **Setup Guide:** Follow `HowToSetup.md` for clean machine deployment instructions.
- **Demo User:** `admin@erp.com` / `Admin@123456`.

