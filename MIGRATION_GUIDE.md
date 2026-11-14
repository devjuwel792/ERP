# MIGRATION_GUIDE.md
# Database Evolution & DDL Migration Strategy

This document outlines the zero-downtime database migration strategy, DDL script execution, and compatibility safeguards implemented across PostgreSQL 17.

---

## 1. Non-Destructive DDL Strategy
All table enhancements and schema evolutions in `DatabaseInitializer.cs` adhere to strict non-destructive SQL practices:
1. `CREATE TABLE IF NOT EXISTS` for all new relational tables.
2. `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` for adding fields to pre-existing tables.
3. Explicit foreign key definitions with appropriate cascade and restrict rules.
4. Filtered unique indexes (`WHERE "IsDeleted" = FALSE`) to allow soft-deleted duplicates without constraint violations.

---

## 2. Dapper Runtime & EF Core Coexistence
As mandated by system architecture guidelines:
- **Runtime Execution:** 100% of all transactional queries, aggregations, commands, and multi-tenant filters run through **Dapper** with parameterized queries (`NpgsqlConnectionFactory`).
- **Entity Framework Core:** `ApplicationDbContext` is maintained in `ERP.Infrastructure` for schema documentation, migrations, and model verification without incurring runtime ORM overhead.

---

## 3. Database Initialization Pipeline
On application startup, `DatabaseInitializer.InitializeAsync()` automatically executes the complete DDL migration sequence:
```bash
# Verify connection and apply incremental schema patches:
dotnet run --project backend/src/ERP.Api/ERP.Api.csproj
```
If table columns already exist, PostgreSQL ignores `ADD COLUMN IF NOT EXISTS` clauses with zero latency impact.

