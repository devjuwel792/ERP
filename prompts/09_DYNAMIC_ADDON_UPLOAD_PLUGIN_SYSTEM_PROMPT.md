# DYNAMIC MODULE & ADD-ON UPLOAD PLUGIN SYSTEM SPECIFICATION PROMPT

> **Role & Instruction:**  
> You are the Principal Systems Architect and Lead Infrastructure Engineer. This prompt specifies the **Unified Dynamic Module & Add-on Upload, Package Validation, Runtime Installation, and Plugin Architecture** for the Enterprise ERP.
>
> 💡 **Related Modular Specifications:**  
> - For individual industry add-on definitions, refer to [`prompts/addon-module-prompt/`](file:///h:/ERP/prompts/addon-module-prompt/)  
> - For the master add-on catalog, refer to [`prompts/08_INDUSTRY_ADDON_MODULES_PROMPT.md`](file:///h:/ERP/prompts/08_INDUSTRY_ADDON_MODULES_PROMPT.md)

---

## 1. System Architecture & Flow

```
                               ┌────────────────────────────────────────────────────────┐
                               │             SUPER ADMIN / TENANT ADMIN UI              │
                               │   Module Marketplace • Upload Package (.zip) Screen    │
                               └───────────────────────────┬────────────────────────────┘
                                                           │ POST /api/v1/modules/upload
                                                           ▼
┌───────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                   ERP CORE ADD-ON ENGINE (BACKEND)                                    │
│                                                                                                       │
│   1. Signature & Integrity Check  ──► Cryptographic checksum & vendor certificate validation         │
│   2. Manifest Validation          ──► Schema version, ERP min-version, dependencies check            │
│   3. Isolated Extraction          ──► Unpacks into /plugins/<addon-id>/<version>/                     │
│   4. Database Migration Runner    ──► Executes isolated SQL migrations (e.g. DbUp in custom schema)   │
│   5. Dynamic Assembly Loading     ──► .NET AssemblyLoadContext loads DLLs into DI & MediatR pipeline  │
│   6. Permission & Menu Injection  ──► Inserts new permissions into Matrix and dynamic Sidebar menus   │
└──────────────────────────────────┬─────────────────────────────────┬──────────────────────────────────┘
                                   │                                 │
                                   ▼                                 ▼
                    ┌──────────────────────────────┐  ┌──────────────────────────────┐
                    │      POSTGRESQL DATABASE     │  │       FRONTEND (REACT)       │
                    │ Dedicated Add-on Schema      │  │ Dynamic Module Federation    │
                    │ (e.g., schema_garments)      │  │ Dynamic Route & Redux Mount  │
                    │ Add-on Registry & Versions   │  │ Dynamic Sidebar Navigation   │
                    └──────────────────────────────┘  └──────────────────────────────┘
```

---

## 2. Standard Package Structure (`.erp-addon` or `.zip`)

```
<addon-id>-v<version>.erp-addon (ZIP Archive)
│
├── addon.manifest.json           # Mandatory manifest: metadata, dependencies, permissions, menus
├── icon.svg                      # Visual icon for marketplace and sidebar
│
├── backend/                      # Compiled .NET assemblies
│   ├── ERP.Addon.<Name>.dll
│   └── ERP.Addon.<Name>.pdb
│
├── database/                     # Incremental SQL migration scripts
│   ├── 001_initial_schema.sql
│   └── 002_create_tables.sql
│
├── frontend/                     # Compiled React Microfrontend / ES Module bundle
│   ├── remoteEntry.js
│   └── addon.chunk.js
│
└── locales/                      # Multilingual translation dictionaries
    ├── en.json
    └── bn.json
```

---

## 3. Mandatory Manifest Schema (`addon.manifest.json`)

```json
{
  "id": "addon.example.pack",
  "name": "Example Industry Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Solutions",
  "minErpVersion": "2.0.0",
  "category": "Industry Extension",
  "description": "Short functional summary of the add-on pack.",
  "isolatedSchema": "addon_example",
  "entryAssembly": "backend/ERP.Addon.Example.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Example.Record.View", "name": "View Records", "category": "Example" },
    { "code": "Example.Record.Create", "name": "Create Records", "category": "Example" }
  ],
  "routes": [
    { "path": "/example/records", "component": "RecordListView", "title": "Records Directory" }
  ]
}
```

---

## 4. Execution Pipeline & Security Constraints

1. **Security & Package Integrity:**
   - Validates ZIP path traversal (Zip Slip protection).
   - Rejects packages attempting to overwrite core modules (`Core.Organization`, `Core.Security`, `Core.Finance`, `Core.MasterData`).
2. **Database Isolation:**
   - Database migrations execute strictly within `isolatedSchema`.
   - Never alters core ERP tables directly.
3. **Runtime Assembly Loading:**
   - Assemblies are loaded into an isolated `.NET AssemblyLoadContext` and registered into MediatR and DI without restarting the server.
4. **Dynamic Frontend Mounting:**
   - React loads `remoteEntry.js` asynchronously and injects navigation menus and routes dynamically into the application shell.
