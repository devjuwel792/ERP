---
name: enterprise-crud-permissions
description: >-
  Enterprise-grade architecture and implementation standard for the 10 Canonical
  CRUD Operations (Read, Create, Edit, Soft Delete, Hard Delete, Details, Export,
  Import, Print, Approve) and Dynamic Granular Permission Matrix across full-stack ERP.
---

# Enterprise 10-Action CRUD & Permission Matrix Architecture Standard

Use this standard whenever architecting, creating, or refactoring CRUD modules and access controls in enterprise full-stack applications (ASP.NET Core + Dapper ORM + PostgreSQL + React + RTK Query).

Every business entity in the ERP must conform to the **Decuple Canonical Action Matrix (10 Granular Operations)** rather than rudimentary 4-verb CRUD (`SELECT`, `INSERT`, `UPDATE`, `DELETE`).

---

## 1. The 10 Canonical Enterprise Operations

| # | Action Identifier | Display Name | Purpose & Workflow | Typical HTTP Signature | Gating Rule |
|---|---|---|---|---|---|
| **1** | `canRead` | **Read** | List items, execute parameterized server-side search, apply multi-criteria filters (dates, branches, warehouses, departments), and fetch aggregated KPI cards. | `GET /api/v1/{module}` | View lists & search |
| **2** | `canCreate` | **Create / Add** | Create new header record with atomic child/line items in a single PostgreSQL `IDbTransaction`. Auto-generate business codes (e.g., `PR-202611-001`). | `POST /api/v1/{module}` | New creation forms |
| **3** | `canUpdate` | **Edit / Update** | Mutate active header fields and atomically replace/sync line items within an explicit transaction. | `PUT /api/v1/{module}/{id}` | Edit buttons & dialogs |
| **4** | `canDelete` | **Delete (Soft)** | Mark record as inactive: `UPDATE "table" SET "IsDeleted" = TRUE`. Preserves referential audit trail and prevents cascade failures. | `DELETE /api/v1/{module}/{id}` | Soft delete buttons |
| **5** | `canHardDelete` | **Hard Del (Purge)** | Permanently purge records from the database. Must clean child/dependent tables first, wrapped in transaction. Restricted to `Admin, SuperAdmin`. | `DELETE /api/v1/{module}/{id}/permanent` | Purge actions |
| **6** | `canDetailsView` | **Details** | Fetch enriched record with all relational joins (lookup names, requester info, audit trail, line items, batch & serial info). | `GET /api/v1/{module}/{id}` | View details & drawers |
| **7** | `canExport` | **Export** | Generate and stream standard UTF-8 CSV (`text/csv`) or Excel files adhering to active filter criteria. | `GET /api/v1/{module}/export` | Export report buttons |
| **8** | `canImport` | **Import** | Parse and bulk-upload records from CSV/Excel or JSON payload with transactional validation and auto-fallback logic. | `POST /api/v1/{module}/import` | Bulk upload actions |
| **9** | `canPrint` | **Print** | Serve structured official voucher/invoice payload including company branding, BIN/VAT, signatory lines, and audit stamps. | `GET /api/v1/{module}/{id}/print` | Print voucher actions |
| **10** | `canApprove` | **Approve / Reject** | Execute formal governance workflows: transition status (`Pending` -> `Approved` / `Rejected`), capturing auditor ID, reason, and timestamp. | `POST /api/v1/{module}/{id}/approve`<br/>`POST /api/v1/{module}/{id}/reject` | Approval workflow bars |

---

## 2. Database Schema: Granular Permission Actions Table

Permissions are persisted in PostgreSQL using the canonical `"rolepermissionsactions"` schema:

```sql
CREATE TABLE IF NOT EXISTS "rolepermissionsactions" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "RoleId" VARCHAR(50) NOT NULL,
    "ModuleKey" VARCHAR(100) NOT NULL,
    "IsRead" BOOLEAN NOT NULL DEFAULT TRUE,
    "IsAdd" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsEdit" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsDelete" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsHardDelete" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsDetailsView" BOOLEAN NOT NULL DEFAULT TRUE,
    "IsExport" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsImport" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsPrint" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsApprove" BOOLEAN NOT NULL DEFAULT FALSE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "uq_role_module_action" UNIQUE ("TenantId", "RoleId", "ModuleKey")
);

CREATE INDEX IF NOT EXISTS "idx_rolepermissionsactions_lookup" 
ON "rolepermissionsactions" ("TenantId", "RoleId", "ModuleKey");
```

---

## 3. Backend Implementation Architecture (ASP.NET Core + Dapper)

### A. Dapper Parameterization Rules
1. **Never concatenate user strings into SQL.**
2. **Explicit PostgreSQL Type Casting:** Always cast nullable parameters to avoid `Npgsql error 42P08` (`could not determine data type of parameter $N`):
   ```sql
   AND (@FromDate::timestamp IS NULL OR r."RequisitionDate" >= @FromDate::timestamp)
   AND (@DepartmentId::uuid IS NULL OR r."DepartmentId" = @DepartmentId::uuid)
   ```
3. **Multi-Tenancy & Soft Deletion:**
   Every select query MUST include:
   ```sql
   WHERE r."TenantId" = @TenantId AND r."IsDeleted" = FALSE
   ```

### B. Standard Backend Endpoints Template (Controller)
```csharp
[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class EnterpriseEntityController : ControllerBase
{
    // 1. READ (List, Search & KPI)
    [HttpGet("items")]
    public async Task<IActionResult> GetItems([FromQuery] SearchQuery query) { ... }

    // 2. CREATE (Transactional Header + Lines)
    [HttpPost("items")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager,Staff")]
    public async Task<IActionResult> CreateItem([FromBody] CreateEntityRequest req) { ... }

    // 3. EDIT (Transactional Update & Line Replace)
    [HttpPut("items/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager")]
    public async Task<IActionResult> UpdateItem(Guid id, [FromBody] CreateEntityRequest req) { ... }

    // 4. SOFT DELETE
    [HttpDelete("items/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager")]
    public async Task<IActionResult> SoftDeleteItem(Guid id)
    {
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"UPDATE ""entities"" SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        return Ok(ApiResponse<bool>.Ok(true, "Record moved to trash."));
    }

    // 5. HARD DELETE (Permanent Purge)
    [HttpDelete("items/{id:guid}/permanent")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> HardDeleteItem(Guid id)
    {
        using var conn = _dbConnectionFactory.CreateConnection();
        using var tx = conn.BeginTransaction();
        try
        {
            await conn.ExecuteAsync(@"DELETE FROM ""entitylines"" WHERE ""EntityId"" = @Id;", new { Id = id }, tx);
            await conn.ExecuteAsync(@"DELETE FROM ""entities"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId }, tx);
            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "Record permanently purged from database."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<bool>.Fail($"Failed to purge: {ex.Message}"));
        }
    }

    // 6. DETAILS (Header + Joins + Lines)
    [HttpGet("items/{id:guid}")]
    public async Task<IActionResult> GetItemById(Guid id) { ... }

    // 7. EXPORT (Filtered CSV Stream)
    [HttpGet("items/export")]
    public async Task<IActionResult> ExportItems([FromQuery] FilterQuery query)
    {
        // Query rows, build StringBuilder CSV, return File(bytes, "text/csv; charset=utf-8", fileName)
    }

    // 8. IMPORT (Bulk Upload)
    [HttpPost("items/import")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager")]
    public async Task<IActionResult> ImportItems([FromBody] BulkImportRequest req)
    {
        // Transactionally batch-insert headers and lines, return imported count
    }

    // 9. PRINT (Voucher Payload)
    [HttpGet("items/{id:guid}/print")]
    public async Task<IActionResult> GetPrintVoucher(Guid id)
    {
        // Enriched DTO with company name, addresses, VAT/BIN, serial lines, signatories
    }

    // 10. APPROVE & REJECT
    [HttpPost("items/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager")]
    public async Task<IActionResult> ApproveItem(Guid id) { ... }

    [HttpPost("items/{id:guid}/reject")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager")]
    public async Task<IActionResult> RejectItem(Guid id, [FromBody] RejectRequest req) { ... }
}
```

---

## 4. Frontend Integration & Dynamic Permission Gating

### A. Reusable React Permission Hook (`useModulePermission`)
Components check permissions dynamically against the role matrix fetched from `/api/v1/security/roles/{role}/permissions`:

```typescript
// frontend/src/features/security/useModulePermission.ts
import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../store';
import { useGetRolePermissionsQuery, type ModulePermissionItem } from '../organization/organizationApi';

export type ActionKey =
  | 'canRead'
  | 'canCreate'
  | 'canUpdate'
  | 'canDelete'
  | 'canHardDelete'
  | 'canDetailsView'
  | 'canExport'
  | 'canImport'
  | 'canPrint'
  | 'canApprove';

export function useModulePermission(moduleKey: string) {
  const user = useSelector((state: RootState) => state.auth.user);
  const primaryRole = user?.roles?.[0] || 'Admin';
  const isSuperAdmin = user?.roles?.includes('SuperAdmin') || user?.roles?.includes('Admin');

  const { data: roleMatrix } = useGetRolePermissionsQuery(primaryRole, {
    skip: !primaryRole,
  });

  return useMemo(() => {
    const perm = roleMatrix?.permissions?.find(
      (p: ModulePermissionItem) => p.moduleKey.toLowerCase() === moduleKey.toLowerCase()
    );

    return {
      canRead: perm ? perm.canRead : true,
      canCreate: perm ? perm.canCreate : isSuperAdmin,
      canUpdate: perm ? perm.canUpdate : isSuperAdmin,
      canDelete: perm ? perm.canDelete : isSuperAdmin,
      canHardDelete: perm ? perm.canHardDelete : isSuperAdmin,
      canDetailsView: perm ? perm.canDetailsView : true,
      canExport: perm ? perm.canExport : isSuperAdmin,
      canImport: perm ? perm.canImport : isSuperAdmin,
      canPrint: perm ? perm.canPrint : true,
      canApprove: perm ? perm.canApprove : isSuperAdmin,
      has: (action: ActionKey) => {
        if (!perm) return isSuperAdmin;
        return !!perm[action];
      },
    };
  }, [roleMatrix, moduleKey, isSuperAdmin]);
}
```

### B. UI Component Permission Gating Pattern
In any List View, Table, or Detail View:

```tsx
const {
  canRead,
  canCreate,
  canUpdate,
  canDelete,
  canHardDelete,
  canDetailsView,
  canExport,
  canImport,
  canPrint,
  canApprove,
} = useModulePermission('Purchasing.Requisitions');

// 1. Search bar: rendered only when canRead === true
// 2. Create button: rendered only when canCreate === true
{canCreate && (
  <button onClick={() => navigate('/create')}>+ Create New</button>
)}

// 3. Bulk Import: rendered only when canImport === true
{canImport && (
  <button onClick={() => fileInputRef.current?.click()}>Import CSV</button>
)}

// 4. Excel Export: rendered only when canExport === true
{canExport && (
  <button onClick={handleExport}>Excel Export</button>
)}

// 5. Row Actions in Table:
{canUpdate && <button title="Edit" onClick={() => handleEdit(row)}><Edit /></button>}
{canApprove && row.status === 'Pending' && <button title="Approve" onClick={() => handleApprove(row)}><Check /></button>}
{canPrint && <button title="Print Voucher" onClick={() => handlePrint(row)}><Printer /></button>}
{canDelete && <button title="Soft Delete" onClick={() => handleDelete(row)}><Trash2 /></button>}
{canHardDelete && <button title="Permanent Purge" onClick={() => handleHardDelete(row)}><Trash /></button>}
```

---

## 5. Enterprise Permissions Matrix Page (`/security/permissions-matrix`)

1. **Standalone Full-Page Interface:** Never open matrix in a cramped modal overlay.
2. **Role Selector:** Switch between roles (`Admin`, `PurchaseManager`, `Accountant`, `SalesDirector`, `WarehouseManager`, `Employee`).
3. **Category Tabs:** Filter by category (`Purchasing`, `Sales`, `Inventory`, `Finance`, `Organization`, `Security`).
4. **10 Action Columns:** Each module row displays interactive checkboxes for the 10 actions (`Read`, `Create`, `Edit`, `Delete`, `Hard Del`, `Details`, `Export`, `Import`, `Print`, `Approve`).
5. **Bulk Toggle Columns:** "All Read", "All Edit", "All Delete", etc., to enable rapid role configuration.
6. **Persistence:** Saves changes via `PUT /api/v1/security/roles/{role}/permissions` directly into `"rolepermissionsactions"`.
