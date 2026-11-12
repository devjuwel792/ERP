# DYNAMIC ADD-ON UPLOAD, VALIDATION & RUNTIME REGISTRY SPECIFICATION PROMPT

> **Core Infrastructure Service:** Dynamic Add-on & Module Upload Engine  
> **Backend Service:** `ERP.Infrastructure.Modules.DynamicAddonService`  
> **API Endpoint:** `POST /api/v1/modules/upload`  
> **Marketplace UI Route:** `/marketplace/addons`  

---

## 1. System Objective & Architecture
To enable zero-downtime extensibility for vertical industries without cluttering the Core ERP, this specification defines how any `.zip` or `.erp-addon` bundle is cryptographically verified, extracted into an isolated plugin directory, migrated in a dedicated schema, dynamically mounted in .NET `AssemblyLoadContext`, and injected into React dynamic routes.

```
Upload Archive (.zip / .erp-addon)
   │
   ▼
[Step 1: File & Checksum Verification]
   │
   ▼
[Step 2: Manifest Validation (addon.manifest.json)]
   │
   ▼
[Step 3: Isolated Schema Migration (DbUp / Npgsql)]
   │
   ▼
[Step 4: Dynamic .NET Assembly Load (AssemblyLoadContext)]
   │
   ▼
[Step 5: Frontend Route & Permission Matrix Injection]
```

---

## 2. Dynamic Add-on Pipeline Specification
1. **Archive Inspection:**
   - Validates that `addon.manifest.json` exists at the root.
   - Rejects packages attempting to overwrite core modules (`Core.Organization`, `Core.Security`, `Core.Finance`, `Core.MasterData`).
2. **Schema Isolation:**
   - Executes SQL files only within the specified `isolatedSchema` (e.g. `addon_garments`).
   - Ensures no foreign keys cross from add-on tables directly into mutable core transactional tables without soft event boundaries.
3. **Dynamic Route Injection:**
   - React application listens to installed add-on states and dynamically adds navigation items to the sidebar and routing tables.

