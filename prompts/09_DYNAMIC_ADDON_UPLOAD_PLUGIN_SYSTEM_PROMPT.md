# DYNAMIC MODULE & ADD-ON UPLOAD PLUGIN SYSTEM IMPLEMENTATION PROMPT

> **Role & Instruction:**  
> You are the Principal Systems Architect and Lead Infrastructure Engineer. You must design and implement the **Unified Dynamic Module & Add-on Upload, Package Validation, Runtime Installation, and Plugin Architecture** for the Enterprise ERP. This allows administrators or platform owners to upload both **Pluggable Feature Modules** (e.g., HRM, Manufacturing, Logistics, CRM, Budgeting) and **Industry Add-on Packs** (e.g., Restaurant, School, Hospital, Garments, Real Estate) as `.zip`, `.erp-module`, or `.erp-addon` bundles through the web UI and API. The system dynamically registers database tables, backend APIs, frontend routes, menus, and permissions at runtime without requiring a full system rebuild.

---

## 1. System Architecture Overview: Pluggable Modular System (Feature Modules & Add-ons)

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

## 2. Standard Add-on Package Structure (`.erp-addon` or `.zip`)

Every uploadable add-on must be packaged as a compressed archive containing the standard manifest, backend binaries, database migrations, frontend assets, and localization files:

```
garments-pack-v1.0.0.erp-addon (ZIP Archive)
│
├── addon.manifest.json           # Mandatory manifest: metadata, dependencies, permissions, menus
├── icon.svg                      # Add-on visual emblem for marketplace and sidebar
│
├── backend/                      # Compiled .NET 10 assemblies
│   ├── ERP.Addon.Garments.dll
│   └── ERP.Addon.Garments.pdb
│
├── database/                     # Incremental SQL migration scripts
│   ├── 001_initial_schema.sql
│   ├── 002_create_styles_table.sql
│   └── 003_seed_default_specs.sql
│
├── frontend/                     # Compiled React Microfrontend / ES Module bundle
│   ├── remoteEntry.js            # Module Federation entry point (or standalone bundle)
│   ├── garments.chunk.js
│   └── garments.css
│
└── locales/                      # Multilingual translation dictionaries
    ├── en.json
    └── bn.json
```

---

## 3. The Add-on Manifest Specification (`addon.manifest.json`)

The manifest defines the identity, security boundary, and capabilities of the add-on:

```json
{
  "id": "garments-management-pack",
  "name": "RMG Garments & Apparel Manufacturing Pack",
  "version": "1.0.0",
  "author": "Antigravity Solutions Ltd",
  "minErpVersion": "2.0.0",
  "category": "Manufacturing & Apparel",
  "description": "Complete production floor control, style tech-packs, consumption, cutting room, and export LC tracking.",
  "isolatedSchema": "addon_garments",
  "entryAssembly": "backend/ERP.Addon.Garments.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    {
      "code": "Garments.Style.View",
      "name": "View Garments Styles",
      "category": "Garments"
    },
    {
      "code": "Garments.Style.Create",
      "name": "Create Garments Styles",
      "category": "Garments"
    },
    {
      "code": "Garments.Cutting.Manage",
      "name": "Manage Cutting Room",
      "category": "Garments"
    },
    {
      "code": "Garments.Production.Load",
      "name": "Sewing Line Loading",
      "category": "Garments"
    }
  ],
  "menus": [
    {
      "id": "menu-garments",
      "title": "Garments & RMG",
      "titleBn": "গার্মেন্টস ও পোশাক",
      "icon": "Scissors",
      "requiredPermission": "Garments.Style.View",
      "order": 45,
      "children": [
        {
          "title": "Style Master",
          "route": "/garments/styles",
          "requiredPermission": "Garments.Style.View"
        },
        {
          "title": "Cutting Room",
          "route": "/garments/cutting",
          "requiredPermission": "Garments.Cutting.Manage"
        },
        {
          "title": "Sewing Line Tracker",
          "route": "/garments/sewing",
          "requiredPermission": "Garments.Production.Load"
        }
      ]
    }
  ],
  "settings": [
    {
      "key": "EnableHourlySewingAlerts",
      "type": "boolean",
      "defaultValue": true,
      "label": "Enable hourly sewing line target shortfall alerts"
    }
  ]
}
```

### 3.1 Restaurant Pack Manifest Example (`restaurant.manifest.json`)
```json
{
  "id": "restaurant-hospitality-pack",
  "name": "Restaurant, Cafe & Food Hospitality Pack",
  "version": "1.2.0",
  "category": "Hospitality",
  "isolatedSchema": "addon_restaurant",
  "entryAssembly": "backend/ERP.Addon.Restaurant.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Restaurant.Table.Manage", "name": "Manage Table Layouts", "category": "Restaurant" },
    { "code": "Restaurant.KOT.Process", "name": "Process Kitchen Order Tickets", "category": "Restaurant" },
    { "code": "Restaurant.Recipe.Costing", "name": "Manage Ingredient Recipes", "category": "Restaurant" }
  ],
  "menus": [
    {
      "id": "menu-restaurant",
      "title": "Restaurant & KDS",
      "titleBn": "রেস্তোরাঁ ও কিচেন",
      "icon": "Utensils",
      "requiredPermission": "Restaurant.KOT.Process",
      "order": 50,
      "children": [
        { "title": "Floor & Table Visualizer", "route": "/restaurant/tables" },
        { "title": "Kitchen Display System (KDS)", "route": "/restaurant/kds" },
        { "title": "Recipe & Food Costing", "route": "/restaurant/recipes" },
        { "title": "Food Waste Log", "route": "/restaurant/waste" }
      ]
    }
  ]
}
```

### 3.2 School Management Pack Manifest Example (`school.manifest.json`)
```json
{
  "id": "school-education-pack",
  "name": "School & Education Management Pack",
  "version": "1.1.0",
  "category": "Education",
  "isolatedSchema": "addon_school",
  "entryAssembly": "backend/ERP.Addon.School.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "School.Student.Enroll", "name": "Enroll Students", "category": "School" },
    { "code": "School.Exams.Grade", "name": "Manage Exams and Grading", "category": "School" },
    { "code": "School.Fees.Collect", "name": "Collect Student Tuition Fees", "category": "School" }
  ],
  "menus": [
    {
      "id": "menu-school",
      "title": "School & Academic",
      "titleBn": "স্কুল ও শিক্ষা ব্যবস্থাপনা",
      "icon": "GraduationCap",
      "requiredPermission": "School.Student.Enroll",
      "order": 55,
      "children": [
        { "title": "Student Admission (SIS)", "route": "/school/students" },
        { "title": "Class Routine & Subjects", "route": "/school/routines" },
        { "title": "Gate Attendance SMS", "route": "/school/attendance" },
        { "title": "Exams & Report Cards", "route": "/school/exams" },
        { "title": "Tuition Fee Collection", "route": "/school/fees" }
      ]
    }
  ]
}

```

### 3.3 Feature Module Manifest Example (`hrm.manifest.json`)
```json
{
  "id": "hrm-payroll-feature-pack",
  "name": "Human Resource Management & Payroll Pack",
  "version": "1.0.0",
  "category": "Feature",
  "entryAssembly": "backend/ERP.Module.HRM.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "HRM.Employee.Manage", "name": "Manage Employees", "category": "HRM" },
    { "code": "HRM.Payroll.Process", "name": "Process Salary Sheets", "category": "HRM" },
    { "code": "HRM.Attendance.View", "name": "View Biometric Attendance", "category": "HRM" }
  ],
  "menus": [
    {
      "id": "menu-hrm",
      "title": "HR & Payroll",
      "titleBn": "এইচআর ও বেতন",
      "icon": "Users",
      "requiredPermission": "HRM.Employee.Manage",
      "order": 30,
      "children": [
        { "title": "Employee Directory", "route": "/hrm/employees" },
        { "title": "Biometric Attendance", "route": "/hrm/attendance" },
        { "title": "Salary Sheets & Payout", "route": "/hrm/payroll" },
        { "title": "Leave Applications", "route": "/hrm/leaves" }
      ]
    }
  ]
}
```

---

## 4. Backend Implementation: Dynamic Loading & Migration Pipeline

### 4.1 Step 1: Secure File Upload & Sandbox Inspection
- Endpoint: `POST /api/v1/admin/addons/upload`
- File restrictions: Allow only `.zip` or `.erp-addon` extensions, maximum size 100MB.
- Security verification:
  - Extract to a temporary isolated sandbox directory.
  - Verify SHA-256 hash against public key (if vendor signing is active).
  - Parse and validate `addon.manifest.json` against JSON Schema.
  - Check `minErpVersion` against current core ERP runtime version.

### 4.2 Step 2: Isolated PostgreSQL Database Migration
To prevent an add-on from compromising or corrupting core ERP tables:
- Each add-on operates in its own PostgreSQL schema (e.g., `CREATE SCHEMA IF NOT EXISTS addon_garments;`).
- The Add-on Migration Runner (using `DbUp-PostgreSQL` or raw transactional SQL) runs the scripts in `database/*.sql`.
- Migration state is recorded in `addon_garments.__schema_migrations`.
- Foreign keys to Core tables (e.g., `TenantId`, `CompanyId`, `CreatedBy`) are enforced with `ON DELETE RESTRICT`.

### 4.3 Step 3: Dynamic .NET Assembly Loading (`AssemblyLoadContext`)
ASP.NET Core supports loading assemblies dynamically at runtime without restarting the application:

```csharp
public class AddonAssemblyLoadContext : AssemblyLoadContext
{
    private readonly AssemblyDependencyResolver _resolver;

    public AddonAssemblyLoadContext(string pluginPath) : base(isCollectible: true)
    {
        _resolver = new AssemblyDependencyResolver(pluginPath);
    }

    protected override Assembly? Load(AssemblyName assemblyName)
    {
        string? assemblyPath = _resolver.ResolveAssemblyToPath(assemblyName);
        return assemblyPath != null ? LoadFromAssemblyPath(assemblyPath) : null;
    }
}
```

- **Runtime Registration:**
  1. Scan loaded assembly for classes implementing `IAddonModuleEntry`.
  2. Register controllers dynamically via ASP.NET Core `ApplicationPartManager`:
     ```csharp
     var part = new AssemblyPart(loadedAssembly);
     mvcBuilder.PartManager.ApplicationParts.Add(part);
     // Trigger dynamic action descriptor cache invalidation
     actionDescriptorChangeProvider.TokenSource.Cancel();
     ```
  3. Register MediatR request handlers and DI dependencies into a scoped child service provider.

### 4.4 Step 4: Dynamic Permissions & Menus Injection
- Read `manifest.permissions` and insert records into `system_permissions` table.
- Read `manifest.menus` and cache the dynamic navigation schema in Redis.
- Fire SignalR broadcast event: `OnAddonInstalled(addonId)` notifying active clients.

---

## 5. Frontend Implementation: Dynamic Module Loading in React

### 5.1 Dynamic Route & Microfrontend Loading
The frontend uses Vite's dynamic imports or Webpack Module Federation / Native ES Modules:

```typescript
// services/addonLoader.ts
export interface AddonManifest {
  id: string;
  name: string;
  frontendEntry: string;
  menus: MenuItem[];
  permissions: PermissionDef[];
}

export const loadRemoteAddon = async (manifest: AddonManifest) => {
  // Dynamically import the compiled remote JS bundle from the backend server
  const remoteUrl = `/api/v1/addons/${manifest.id}/assets/${manifest.frontendEntry}`;
  const addonModule = await import(/* @vite-ignore */ remoteUrl);

  // addonModule exports: { routes, reducers, initialize }
  if (addonModule.initialize) {
    addonModule.initialize();
  }

  return addonModule;
};
```

### 5.2 Dynamic Sidebar Menu Merging
1. React Navigation reads core menus from static navigation config.
2. An RTK Query endpoint `useGetActiveTenantAddonsQuery()` fetches all installed and enabled add-ons for the current tenant.
3. The Sidebar component merges the add-on's `manifest.menus` into the navigation tree, filtered by the user's role permissions.

### 5.3 Dynamic Redux Slice Registration
Add-ons can dynamically register RTK Query API slices and Redux reducers to the global store:
```typescript
// Add-on runtime injection
store.injectReducer(addonId, addonModule.reducer);
```

---

## 6. Complete Add-on Lifecycle Management

Administrators have full operational control over uploaded add-ons through dedicated management screens:

```
[Upload Add-on Package] ──► [Sandbox Verification] ──► [Run Schema Migrations]
                                                              │
                                                              ▼
[Uninstall & Purge] ◄── [Disable (Hide Menu)] ◄── [Installed & Active] ──► [Configure Settings]
                                                        │
                                                        ▼
                                              [Upload Update / Upgrade]
```

| Lifecycle State | Operational Behavior |
| :--- | :--- |
| **Uploaded** | Archive verified in sandbox, manifest parsed, awaiting admin confirmation. |
| **Installed** | Database migrations executed, DLL loaded into memory, permissions created in database. |
| **Active / Enabled** | Menus visible on sidebar, routes accessible, background jobs running. |
| **Disabled** | Menus hidden, API endpoints return 403 Forbidden, but database tables and data are preserved. |
| **Upgraded** | New package uploaded with higher version; runs incremental migrations without data loss. |
| **Uninstalled** | DLL unloaded via `AssemblyLoadContext.Unload()`, menus removed. Option given: **Retain Data** or **Purge Schema**. |

---

## 7. Required UI Screens for Add-on Management

The following screens must be implemented in the Admin Dashboard:

| # | Screen Name | Suggested Route | Description |
| :- | :--- | :--- | :--- |
| 1 | **Add-on Marketplace & Manager** | `/admin/addons` | Grid of installed and available add-on modules with status tags. |
| 2 | **Upload Add-on Package Modal** | `/admin/addons/upload` | Drag-and-drop `.zip` / `.erp-addon` uploader with progress bar. |
| 3 | **Add-on Installation Wizard** | `/admin/addons/install/:id` | Review manifest permissions, database changes, and confirm install. |
| 4 | **Add-on Details & Settings** | `/admin/addons/:id` | Version info, author, documentation, and customizable settings. |
| 5 | **Add-on Permissions Matrix** | `/admin/addons/:id/permissions` | Configure which user roles can access the uploaded add-on. |
| 6 | **Add-on Update Modal** | `/admin/addons/:id/update` | Upload new version package and execute incremental migrations. |
| 7 | **Add-on Uninstall Dialog** | `/admin/addons/:id/uninstall`| Confirmation modal with checkbox: `[ ] Delete all add-on data permanently`. |

---

## 8. Multi-Tenant SaaS Licensing for Add-ons

In a multi-tenant commercial SaaS environment:
1. **Super Admin Level:** The Platform Super Admin uploads and manages add-on packages globally.
2. **Tenant Subscription Level:** Individual tenants can purchase or subscribe to specific add-ons as add-on packages.
3. **Tenant Feature Flagging:**
   - The Core ERP checks `tenant_addons` table:
     ```sql
     SELECT is_enabled, expires_at 
     FROM tenant_addon_subscriptions 
     WHERE tenant_id = :tenantId AND addon_id = :addonId;
     ```
   - If active, the tenant's users see the add-on menus and can call its API endpoints.
   - If expired or unsubscribed, the add-on is automatically hidden for that tenant while remaining active for others.

