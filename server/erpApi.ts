import { Router, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { createInitialStore, TENANT_ID, COMPANY_ID, HQ_BRANCH_ID, BRANCH_2_ID, WAREHOUSE_1_ID, WAREHOUSE_2_ID, UNIT_PCS_ID } from './seedData.js';
import {
  buildPurchaseReport,
  buildPurchasingReportsDashboard,
  exportRowsToBuffer,
} from './purchasingReportsEngine.js';
import {
  applyTransferReceive,
  buildDirectTransferOut,
  buildIssueFromRequest,
  buildTransferReturn,
  generateTransferOutCode,
  generateTransferRequestCode,
  generateTransferReturnCode,
  normalizeRequestItems,
  resolveTransferReturnDecision,
  roundQty,
  TransferValidationError,
} from './inventoryTransferEngine.js';

const DATA_DIR = path.resolve(process.cwd(), 'server', '.data');
const STORE_FILE = path.join(DATA_DIR, 'erp-store.json');

const uploadSpreadsheet = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (['.xlsx', '.xls', '.csv'].includes(ext)) cb(null, true);
    else cb(new Error('Only .xlsx, .xls, or .csv files are supported.'));
  },
});

type ErpStore = ReturnType<typeof createInitialStore>;

function loadStoreFromDisk(): ErpStore {
  const initial = createInitialStore();
  try {
    if (!fs.existsSync(STORE_FILE)) {
      return initial;
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    if (!raw.trim()) return initial;
    const parsed = JSON.parse(raw);
    const merged: any = { ...initial, ...parsed };
    // Ensure Maps and newly added seed collections remain valid
    merged.genericCollections = new Map<string, any[]>(
      Object.entries(parsed?.genericCollections || {})
    );
    if (!Array.isArray(merged.productGroups)) merged.productGroups = initial.productGroups;
    if (!Array.isArray(merged.taxRates)) merged.taxRates = initial.taxRates;
    if (!Array.isArray(merged.comparativeStatements)) merged.comparativeStatements = initial.comparativeStatements;
    if (!Array.isArray(merged.threeWayMatches)) merged.threeWayMatches = initial.threeWayMatches;
    if (!Array.isArray(merged.supplierEvaluations)) merged.supplierEvaluations = initial.supplierEvaluations;
    if (!Array.isArray(merged.importLcs)) merged.importLcs = initial.importLcs;
    if (!Array.isArray(merged.approvalDelegations)) merged.approvalDelegations = initial.approvalDelegations;
    if (!Array.isArray(merged.purchaseAuditLogs)) merged.purchaseAuditLogs = initial.purchaseAuditLogs;
    if (!Array.isArray(merged.courierAccounts)) merged.courierAccounts = initial.courierAccounts;
    if (!Array.isArray(merged.courierShipments)) merged.courierShipments = initial.courierShipments;
    if (!Array.isArray(merged.courierCodSettlements)) merged.courierCodSettlements = initial.courierCodSettlements;
    if (!Array.isArray(merged.courierReturns)) merged.courierReturns = initial.courierReturns;
    const hasUpgradedTransfers =
      Array.isArray(merged.inventoryTransfers) &&
      merged.inventoryTransfers.length > 0 &&
      Boolean(merged.inventoryTransfers[0]?.transferCode) &&
      Array.isArray(merged.inventoryTransfers[0]?.items);
    if (!hasUpgradedTransfers) {
      merged.inventoryTransferRequests = initial.inventoryTransferRequests;
      merged.inventoryTransfers = initial.inventoryTransfers;
      merged.inventoryTransferReturns = initial.inventoryTransferReturns;
    }
    if (!Array.isArray(merged.inventoryTransferRequests)) merged.inventoryTransferRequests = initial.inventoryTransferRequests;
    if (!Array.isArray(merged.inventoryTransfers)) merged.inventoryTransfers = initial.inventoryTransfers;
    if (!Array.isArray(merged.inventoryTransferReturns)) merged.inventoryTransferReturns = initial.inventoryTransferReturns;
    if (Array.isArray(merged.stockBalances) && !merged.stockBalances.some((s: any) => s.warehouseId === WAREHOUSE_2_ID)) {
      const wh2Balances = initial.stockBalances.filter((s: any) => s.warehouseId === WAREHOUSE_2_ID);
      merged.stockBalances = [...merged.stockBalances, ...wh2Balances];
    }
    return merged as ErpStore;
  } catch (err) {
    console.warn('[erpApi] Could not load persisted store, falling back to seed data:', err);
    return initial;
  }
}

function writeStoreToDisk(db: ErpStore): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const serializable = {
      ...db,
      genericCollections: Object.fromEntries(db.genericCollections.entries()),
    };
    const tmpFile = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(serializable, null, 2), 'utf-8');
    fs.renameSync(tmpFile, STORE_FILE);
  } catch (err) {
    console.error('[erpApi] Failed to persist ERP store to disk:', err);
  }
}

export function createErpApiRouter() {
  const router = Router();
  const db = loadStoreFromDisk();

  // Persist store cleanly after any successful mutation
  router.use((req, res, next) => {
    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH' || req.method === 'DELETE') {
      res.on('finish', () => {
        if (res.statusCode >= 200 && res.statusCode < 400) {
          writeStoreToDisk(db);
        }
      });
    }
    next();
  });

  const ok = (res: Response, data: any, message = 'OK') =>
    res.json({ success: true, data, message });

  const fail = (res: Response, status: number, message: string) =>
    res.status(status).json({ success: false, message, errors: [message] });

  const paginate = <T extends Record<string, any>>(
    items: T[],
    req: Request,
    searchFields: string[] = ['name', 'code', 'sku', 'title']
  ) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Math.min(200, Number(req.query.limit || 20)));
    const filtered = search
      ? items.filter((item) =>
          searchFields.some((f) => String(item[f] || '').toLowerCase().includes(search))
        )
      : items;
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const slice = filtered.slice((page - 1) * limit, page * limit);
    return {
      data: slice,
      total,
      page,
      limit,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  };

  const makeAuthResponse = (user: (typeof db.users)[number]) => ({
    accessToken: `erp-jwt-${crypto.randomUUID()}`,
    refreshToken: `erp-refresh-${crypto.randomUUID()}`,
    expiresIn: 86400,
    userId: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    roles: user.roles,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      roles: user.roles,
    },
  });

  // =========================================================================
  // AUTHENTICATION & SESSIONS
  // =========================================================================
  router.post('/auth/login', (req, res) => {
    const emailOrUser = String(req.body?.emailOrUsername || req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    const user = db.users.find(
      (u) => u.email.toLowerCase() === emailOrUser || u.username.toLowerCase() === emailOrUser
    );
    if (!user || (password && user.password !== password)) {
      return fail(res, 401, 'Invalid email/username or password.');
    }
    return ok(res, makeAuthResponse(user), 'Authenticated successfully.');
  });

  router.post('/auth/login/phone/otp-request', (req, res) => {
    const phone = String(req.body?.phoneNumber || '').trim();
    if (!phone) return fail(res, 400, 'Phone number is required.');
    return ok(res, 'Verification OTP code generated. Demo code: 123456', 'OTP sent.');
  });

  router.post('/auth/login/phone/otp-verify', (req, res) => {
    const phone = String(req.body?.phoneNumber || '').trim();
    const code = String(req.body?.otpCode || req.body?.code || '').trim();
    if (code !== '123456') return fail(res, 401, 'Invalid OTP code. Use 123456 for demo access.');
    const user = db.users.find((u) => u.phoneNumber === phone) || db.users[0];
    return ok(res, makeAuthResponse(user), 'OTP verified.');
  });

  router.post('/auth/2fa/verify', (req, res) => {
    const code = String(req.body?.code || '').trim();
    if (!code) return fail(res, 400, 'Verification code is required.');
    return ok(res, makeAuthResponse(db.users[0]), '2FA verified.');
  });

  router.post('/auth/refresh-token', (_req, res) => {
    return ok(res, makeAuthResponse(db.users[0]), 'Token refreshed.');
  });

  router.post('/auth/password/forgot', (_req, res) =>
    ok(res, 'Password reset instructions sent.', 'Reset email dispatched.')
  );
  router.post('/auth/password/reset', (_req, res) => ok(res, true, 'Password updated.'));
  router.post('/auth/switch-company', (req, res) =>
    ok(res, { companyId: req.body?.companyId || COMPANY_ID }, 'Company switched.')
  );
  router.post('/auth/switch-branch', (req, res) =>
    ok(res, { branchId: req.body?.branchId || HQ_BRANCH_ID }, 'Branch switched.')
  );
  router.get('/auth/sessions', (_req, res) =>
    ok(res, [
      { id: 'sess-1', device: 'Chrome on Linux', ipAddress: '127.0.0.1', location: 'Dhaka, BD', lastActive: new Date().toISOString(), current: true },
    ])
  );
  router.get('/auth/login-history', (_req, res) =>
    ok(res, [
      { id: 'lh-1', email: 'admin@erp.com', status: 'Success', ipAddress: '127.0.0.1', timestamp: new Date().toISOString() },
    ])
  );

  // =========================================================================
  // DASHBOARDS & ANALYTICS
  // =========================================================================
  router.get('/dashboard/executive-overview', (_req, res) =>
    ok(res, {
      totalRevenue: 3000000,
      totalExpense: 150000,
      netProfit: 2850000,
      cashInHand: 500000,
      cashAtBank: 2500000,
      accountsReceivable: 425000,
      accountsPayable: 450000,
      totalProducts: db.products.length,
      inventoryValuation: 5450000,
      lowStockItems: db.products.filter((p) => p.quantity <= p.lowStockThreshold).length,
      pendingPurchaseOrders: db.purchaseOrders.filter((p) => p.status === 'PendingApproval').length,
      pendingSalesOrders: db.salesOrders.filter((s) => s.status === 'PendingApproval').length,
      activeCrmLeads: db.crmLeads.length,
    })
  );

  router.get('/dashboards/home-summary', (_req, res) =>
    ok(res, {
      activeEmployees: db.employees.length,
      openSalesOrders: db.salesOrders.length,
      pendingWorkOrders: db.workOrders.length,
      lowStockItemsCount: db.products.filter((p) => p.quantity <= p.lowStockThreshold).length,
      monthlyRevenue: 3000000,
      systemHealth: 'Operational',
    })
  );

  router.get('/analytics/executive-kpis', (_req, res) =>
    ok(res, {
      totalRevenue: 3000000,
      grossMargin: 64.5,
      operatingExpenses: 420000,
      netProfit: 2430000,
      ebitda: 2680000,
      burnRateMonthly: 185000,
      runwayMonths: 36,
    })
  );

  router.get('/dashboards/widget-catalog', (_req, res) => ok(res, []));

  // =========================================================================
  // ORGANIZATION & SECURITY
  // =========================================================================
  router.get('/companies', (_req, res) => ok(res, db.companies));
  router.get('/companies/:id', (req, res) => {
    const c = db.companies.find((x) => x.id === req.params.id) || db.companies[0];
    return ok(res, c);
  });
  router.post('/companies', (req, res) => {
    const id = crypto.randomUUID();
    db.companies.push({ id, tenantId: TENANT_ID, isActive: true, branchCount: 0, ...req.body });
    return ok(res, id, 'Company created.');
  });
  router.put('/companies/:id', (req, res) => {
    const idx = db.companies.findIndex((c) => c.id === req.params.id);
    if (idx >= 0) db.companies[idx] = { ...db.companies[idx], ...req.body };
    return ok(res, true, 'Company updated.');
  });
  router.get('/companies/:id/settings', (req, res) =>
    ok(res, db.companySettings[req.params.id] || db.companySettings[COMPANY_ID])
  );
  router.put('/companies/:id/settings', (req, res) => {
    db.companySettings[req.params.id] = { ...(db.companySettings[req.params.id] || {}), ...req.body };
    return ok(res, true, 'Company settings updated.');
  });

  router.get('/branches', (_req, res) => ok(res, db.branches));
  router.post('/branches', (req, res) => {
    const id = crypto.randomUUID();
    db.branches.push({ id, companyId: COMPANY_ID, isActive: true, ...req.body });
    return ok(res, id, 'Branch created.');
  });
  router.put('/branches/:id', (req, res) => {
    const idx = db.branches.findIndex((b) => b.id === req.params.id);
    if (idx >= 0) db.branches[idx] = { ...db.branches[idx], ...req.body };
    return ok(res, true, 'Branch updated.');
  });
  router.delete('/branches/:id', (req, res) => {
    db.branches = db.branches.filter((b) => b.id !== req.params.id);
    return ok(res, true, 'Branch deleted.');
  });

  router.get('/warehouses/storage-locations/dropdown', (_req, res) =>
    ok(res, db.storageLocations.map((s) => ({ id: s.id, name: s.name, code: s.code })))
  );
  router.get('/warehouses/storage-locations', (_req, res) => ok(res, db.storageLocations));
  router.post('/warehouses/storage-locations', (req, res) => {
    const id = crypto.randomUUID();
    const wh = db.warehouses.find((w) => w.id === req.body.warehouseId);
    db.storageLocations.push({ id, warehouseName: wh?.name || 'Central Warehouse', isActive: true, createdAt: new Date().toISOString(), ...req.body });
    return ok(res, id, 'Storage location created.');
  });
  router.put('/warehouses/storage-locations/:id', (req, res) => {
    const idx = db.storageLocations.findIndex((s) => s.id === req.params.id);
    if (idx >= 0) db.storageLocations[idx] = { ...db.storageLocations[idx], ...req.body };
    return ok(res, true, 'Storage location updated.');
  });
  router.delete('/warehouses/storage-locations/:id', (req, res) => {
    db.storageLocations = db.storageLocations.filter((s) => s.id !== req.params.id);
    return ok(res, true, 'Storage location deleted.');
  });

  router.get('/warehouses', (_req, res) => ok(res, db.warehouses));
  router.get('/warehouses/:id', (req, res) => ok(res, db.warehouses.find((w) => w.id === req.params.id) || db.warehouses[0]));
  router.post('/warehouses', (req, res) => {
    const id = crypto.randomUUID();
    db.warehouses.push({ id, companyId: COMPANY_ID, branchId: HQ_BRANCH_ID, isActive: true, ...req.body });
    return ok(res, id, 'Warehouse created.');
  });
  router.put('/warehouses/:id', (req, res) => {
    const idx = db.warehouses.findIndex((w) => w.id === req.params.id);
    if (idx >= 0) db.warehouses[idx] = { ...db.warehouses[idx], ...req.body };
    return ok(res, true, 'Warehouse updated.');
  });
  router.delete('/warehouses/:id', (req, res) => {
    db.warehouses = db.warehouses.filter((w) => w.id !== req.params.id);
    return ok(res, true, 'Warehouse deleted.');
  });

  router.get('/departments', (_req, res) => ok(res, db.departments));
  router.post('/departments', (req, res) => {
    const id = crypto.randomUUID();
    db.departments.push({ id, isActive: true, ...req.body });
    return ok(res, id);
  });
  router.get('/organization/designations', (_req, res) => ok(res, db.designations));
  router.get('/organization/structure-tree', (_req, res) =>
    ok(res, { companies: db.companies, branches: db.branches, warehouses: db.warehouses, departments: db.departments })
  );

  router.get('/users', (_req, res) => ok(res, db.users));
  router.get('/users/:id', (req, res) => ok(res, db.users.find((u) => u.id === req.params.id) || db.users[0]));
  router.post('/users', (req, res) => {
    const id = crypto.randomUUID();
    db.users.push({
      id,
      username: req.body.email?.split('@')[0] || id.slice(0, 8),
      password: req.body.password || 'Demo@123456',
      phoneNumber: req.body.phoneNumber || '',
      roles: [req.body.role || 'Buyer'],
      department: 'General',
      companyId: COMPANY_ID,
      branchId: HQ_BRANCH_ID,
      isActive: true,
      ...req.body,
    });
    return ok(res, id, 'User created.');
  });
  router.put('/users/:id', (req, res) => {
    const idx = db.users.findIndex((u) => u.id === req.params.id);
    if (idx >= 0) db.users[idx] = { ...db.users[idx], ...req.body };
    return ok(res, true, 'User updated.');
  });
  router.delete('/users/:id', (req, res) => {
    db.users = db.users.filter((u) => u.id !== req.params.id);
    return ok(res, true, 'User deleted.');
  });

  router.get('/security/roles', (_req, res) => ok(res, db.roles));
  router.post('/security/roles', (req, res) => {
    db.roles.push({ userCount: 0, isSystemRole: false, ...req.body });
    return ok(res, true, 'Role created.');
  });
  router.get('/security/roles/:roleName/permissions', (req, res) => {
    const roleName = decodeURIComponent(req.params.roleName);
    return ok(res, db.rolePermissions[roleName] || db.rolePermissions.SuperAdmin);
  });
  router.put('/security/roles/:roleName/permissions', (req, res) => {
    const roleName = decodeURIComponent(req.params.roleName);
    db.rolePermissions[roleName] = req.body?.permissions || req.body || [];
    return ok(res, true, 'Permissions saved.');
  });

  // =========================================================================
  // PRODUCT MANAGEMENT & BRANCH PRICING & CATALOG
  // =========================================================================
  const slugify = (val: string) =>
    String(val || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');

  // --- BRANDS ---
  router.get('/product-management/brands/dropdown', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    return ok(
      res,
      db.brands
        .filter((b) => {
          if (b.isActive === false) return false;
          if (!search) return true;
          return (
            String(b.name || '').toLowerCase().includes(search) ||
            String(b.code || '').toLowerCase().includes(search)
          );
        })
        .map((b) => ({ id: b.id, name: b.name, code: b.code, logoUrl: (b as any).logoUrl }))
    );
  });
  router.get('/product-management/brands', (req, res) =>
    ok(res, paginate(db.brands, req, ['name', 'code', 'slug']))
  );
  router.get('/product-management/brands/:id', (req, res) => {
    const brand = db.brands.find((b) => b.id === req.params.id);
    return brand ? ok(res, brand) : fail(res, 404, 'Brand not found.');
  });
  router.post('/product-management/brands', (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name) return fail(res, 400, 'Brand name is required.');
    const code = req.body?.code ? String(req.body.code).trim().toUpperCase() : undefined;
    if (
      db.brands.some(
        (b) =>
          b.name.toLowerCase() === name.toLowerCase() ||
          (code && b.code && b.code.toLowerCase() === code.toLowerCase())
      )
    ) {
      return fail(res, 400, 'A brand with this name or code already exists.');
    }
    const id = crypto.randomUUID();
    db.brands.unshift({
      id,
      name,
      code,
      slug: req.body?.slug ? String(req.body.slug).trim() : slugify(name),
      logoUrl: req.body?.logoUrl ? String(req.body.logoUrl).trim() : undefined,
      isActive: req.body?.isActive ?? true,
      createdAt: new Date().toISOString(),
    });
    return ok(res, id, 'Brand created.');
  });
  router.put('/product-management/brands/:id', (req, res) => {
    const idx = db.brands.findIndex((b) => b.id === req.params.id);
    if (idx < 0) return fail(res, 404, 'Brand not found.');
    const nextName = req.body?.name !== undefined ? String(req.body.name).trim() : db.brands[idx].name;
    if (!nextName) return fail(res, 400, 'Brand name cannot be empty.');
    db.brands[idx] = {
      ...db.brands[idx],
      ...req.body,
      name: nextName,
      slug: req.body?.slug !== undefined ? String(req.body.slug).trim() : db.brands[idx].slug || slugify(nextName),
    };
    return ok(res, true, 'Brand updated.');
  });
  router.patch('/product-management/brands/:id/status', (req, res) => {
    const b = db.brands.find((x) => x.id === req.params.id);
    if (!b) return fail(res, 404, 'Brand not found.');
    b.isActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : !b.isActive;
    return ok(res, true, 'Brand status updated.');
  });
  router.delete('/product-management/brands/:id', (req, res) => {
    const exists = db.brands.some((b) => b.id === req.params.id);
    if (!exists) return fail(res, 404, 'Brand not found.');
    db.brands = db.brands.filter((b) => b.id !== req.params.id);
    return ok(res, true, 'Brand deleted.');
  });

  // --- CATEGORIES ---
  router.get('/product-management/categories/dropdown', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    return ok(
      res,
      db.categories
        .filter((c) => {
          if (c.isActive === false) return false;
          if (!search) return true;
          return (
            String(c.name || '').toLowerCase().includes(search) ||
            String(c.code || '').toLowerCase().includes(search)
          );
        })
        .map((c) => ({ id: c.id, name: c.name, code: c.code, parentId: c.parentId }))
    );
  });
  router.get('/product-management/categories', (req, res) =>
    ok(res, paginate(db.categories, req, ['name', 'code', 'parentName', 'description']))
  );
  router.get('/product-management/categories/:id', (req, res) => {
    const c = db.categories.find((x) => x.id === req.params.id);
    return c ? ok(res, c) : fail(res, 404, 'Category not found.');
  });
  router.post('/product-management/categories', (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name) return fail(res, 400, 'Category name is required.');
    const parentId = req.body?.parentId ? String(req.body.parentId).trim() : undefined;
    const parent = parentId ? db.categories.find((c) => c.id === parentId) : null;
    if (parentId && !parent) return fail(res, 400, 'Selected parent category does not exist.');
    const id = crypto.randomUUID();
    db.categories.unshift({
      id,
      name,
      code: req.body?.code ? String(req.body.code).trim().toUpperCase() : undefined,
      slug: req.body?.slug ? String(req.body.slug).trim() : slugify(name),
      description: req.body?.description || '',
      imageUrl: req.body?.imageUrl || '',
      parentId,
      parentName: parent?.name,
      isActive: req.body?.isActive ?? true,
      createdAt: new Date().toISOString(),
    });
    return ok(res, id, 'Category created.');
  });
  router.put('/product-management/categories/:id', (req, res) => {
    const idx = db.categories.findIndex((c) => c.id === req.params.id);
    if (idx < 0) return fail(res, 404, 'Category not found.');
    const nextName = req.body?.name !== undefined ? String(req.body.name).trim() : db.categories[idx].name;
    if (!nextName) return fail(res, 400, 'Category name cannot be empty.');
    const parentId = req.body?.parentId !== undefined ? req.body.parentId || undefined : db.categories[idx].parentId;
    if (parentId === req.params.id) return fail(res, 400, 'Category cannot be its own parent.');
    const parent = parentId ? db.categories.find((c) => c.id === parentId) : null;
    if (parentId && !parent) return fail(res, 400, 'Parent category not found.');
    db.categories[idx] = {
      ...db.categories[idx],
      ...req.body,
      name: nextName,
      parentId,
      parentName: parent?.name,
    };
    return ok(res, true, 'Category updated.');
  });
  router.patch('/product-management/categories/:id/status', (req, res) => {
    const c = db.categories.find((x) => x.id === req.params.id);
    if (!c) return fail(res, 404, 'Category not found.');
    c.isActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : !c.isActive;
    return ok(res, true, 'Category status updated.');
  });
  router.delete('/product-management/categories/:id', (req, res) => {
    const exists = db.categories.some((c) => c.id === req.params.id);
    if (!exists) return fail(res, 404, 'Category not found.');
    db.categories = db.categories.filter((c) => c.id !== req.params.id);
    return ok(res, true, 'Category deleted.');
  });

  // --- ATTRIBUTES & VALUES ---
  router.get('/product-management/attributes/dropdown', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    return ok(
      res,
      db.attributes
        .filter((a) => {
          if (a.isActive === false) return false;
          if (!search) return true;
          return (
            String(a.name || '').toLowerCase().includes(search) ||
            String(a.code || '').toLowerCase().includes(search)
          );
        })
        .map((a) => ({ id: a.id, name: a.name, code: a.code }))
    );
  });
  router.get('/product-management/attributes', (req, res) =>
    ok(res, paginate(db.attributes, req, ['name', 'code']))
  );
  router.get('/product-management/attributes/:id', (req, res) => {
    const a = db.attributes.find((x) => x.id === req.params.id);
    return a ? ok(res, a) : fail(res, 404, 'Attribute not found.');
  });
  router.post('/product-management/attributes', (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name) return fail(res, 400, 'Attribute name is required.');
    const id = crypto.randomUUID();
    db.attributes.unshift({
      id,
      name,
      code: req.body?.code ? String(req.body.code).trim().toUpperCase() : name.slice(0, 4).toUpperCase(),
      isActive: req.body?.isActive ?? true,
      values: Array.isArray(req.body?.values) ? req.body.values : [],
      createdAt: new Date().toISOString(),
    });
    return ok(res, id, 'Attribute created.');
  });
  router.put('/product-management/attributes/:id', (req, res) => {
    const idx = db.attributes.findIndex((a) => a.id === req.params.id);
    if (idx < 0) return fail(res, 404, 'Attribute not found.');
    const nextName = req.body?.name !== undefined ? String(req.body.name).trim() : db.attributes[idx].name;
    if (!nextName) return fail(res, 400, 'Attribute name cannot be empty.');
    db.attributes[idx] = {
      ...db.attributes[idx],
      ...req.body,
      name: nextName,
      values: req.body?.values ?? db.attributes[idx].values ?? [],
    };
    return ok(res, true, 'Attribute updated.');
  });
  router.patch('/product-management/attributes/:id/status', (req, res) => {
    const a = db.attributes.find((x) => x.id === req.params.id);
    if (!a) return fail(res, 404, 'Attribute not found.');
    a.isActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : !a.isActive;
    return ok(res, true, 'Attribute status updated.');
  });
  router.delete('/product-management/attributes/:id', (req, res) => {
    const exists = db.attributes.some((a) => a.id === req.params.id);
    if (!exists) return fail(res, 404, 'Attribute not found.');
    db.attributes = db.attributes.filter((a) => a.id !== req.params.id);
    return ok(res, true, 'Attribute deleted.');
  });
  router.get('/product-management/attributes/:attributeId/values', (req, res) => {
    const attr = db.attributes.find((a) => a.id === req.params.attributeId);
    if (!attr) return fail(res, 404, 'Attribute not found.');
    return ok(res, attr.values || []);
  });
  router.post('/product-management/attributes/:attributeId/values', (req, res) => {
    const attr = db.attributes.find((a) => a.id === req.params.attributeId);
    if (!attr) return fail(res, 404, 'Attribute not found.');
    const value = String(req.body?.value || '').trim();
    if (!value) return fail(res, 400, 'Attribute value is required.');
    attr.values = attr.values || [];
    if (attr.values.some((v: any) => String(v.value || '').toLowerCase() === value.toLowerCase())) {
      return fail(res, 400, `Attribute value "${value}" already exists.`);
    }
    const id = crypto.randomUUID();
    attr.values.push({
      id,
      attributeId: attr.id,
      value,
      hexColor: req.body?.hexColor || '',
      isActive: req.body?.isActive ?? true,
    });
    return ok(res, id, 'Attribute value added.');
  });
  router.put('/product-management/attributes/:attributeId/values/:valueId', (req, res) => {
    const attr = db.attributes.find((a) => a.id === req.params.attributeId);
    if (!attr) return fail(res, 404, 'Attribute not found.');
    const idx = (attr.values || []).findIndex((v: any) => v.id === req.params.valueId);
    if (idx < 0) return fail(res, 404, 'Attribute value not found.');
    const nextVal = req.body?.value !== undefined ? String(req.body.value).trim() : attr.values[idx].value;
    if (!nextVal) return fail(res, 400, 'Attribute value cannot be empty.');
    attr.values[idx] = { ...attr.values[idx], ...req.body, value: nextVal };
    return ok(res, true, 'Attribute value updated.');
  });
  router.delete('/product-management/attributes/:attributeId/values/:valueId', (req, res) => {
    const attr = db.attributes.find((a) => a.id === req.params.attributeId);
    if (!attr) return fail(res, 404, 'Attribute not found.');
    const exists = (attr.values || []).some((v: any) => v.id === req.params.valueId);
    if (!exists) return fail(res, 404, 'Attribute value not found.');
    attr.values = attr.values.filter((v: any) => v.id !== req.params.valueId);
    return ok(res, true, 'Attribute value deleted.');
  });

  // --- UNITS OF MEASURE ---
  router.get('/product-management/units/dropdown', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const list = db.units.filter((u) => {
      if (u.isActive === false) return false;
      if (!search) return true;
      return (
        String(u.name || '').toLowerCase().includes(search) ||
        String(u.symbol || '').toLowerCase().includes(search)
      );
    });
    return ok(
      res,
      list.map((u) => ({
        id: u.id,
        name: u.name,
        symbol: u.symbol,
        baseUnitId: u.baseUnitId || null,
        conversionFactor: u.conversionFactor,
        conversionOperator: u.conversionOperator,
      }))
    );
  });
  router.get('/product-management/units', (req, res) =>
    ok(res, paginate(db.units, req, ['name', 'symbol', 'baseUnitName']))
  );
  router.get('/product-management/units/:id', (req, res) => {
    const u = db.units.find((x) => x.id === req.params.id);
    return u ? ok(res, u) : fail(res, 404, 'Unit not found.');
  });
  router.post('/product-management/units', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const symbol = String(req.body?.symbol || '').trim();
    if (!name || !symbol) return fail(res, 400, 'Unit name and symbol are required.');
    const id = crypto.randomUUID();
    const baseUnit = req.body?.baseUnitId ? db.units.find((u) => u.id === req.body.baseUnitId) : null;
    if (req.body?.baseUnitId && !baseUnit) return fail(res, 400, 'Selected base unit does not exist.');
    db.units.unshift({
      id,
      name,
      symbol,
      baseUnitId: req.body?.baseUnitId || undefined,
      baseUnitName: baseUnit ? `${baseUnit.name} (${baseUnit.symbol})` : undefined,
      conversionFactor: Number(req.body?.conversionFactor ?? 1) || 1,
      conversionOperator: req.body?.conversionOperator === '/' ? '/' : '*',
      isActive: req.body?.isActive ?? true,
      createdAt: new Date().toISOString(),
    });
    return ok(res, id, 'Unit created.');
  });
  router.put('/product-management/units/:id', (req, res) => {
    const idx = db.units.findIndex((u) => u.id === req.params.id);
    if (idx < 0) return fail(res, 404, 'Unit not found.');
    const nextName = req.body?.name !== undefined ? String(req.body.name).trim() : db.units[idx].name;
    const nextSymbol = req.body?.symbol !== undefined ? String(req.body.symbol).trim() : db.units[idx].symbol;
    if (!nextName || !nextSymbol) return fail(res, 400, 'Unit name and symbol cannot be empty.');
    const baseUnitId =
      req.body?.baseUnitId !== undefined ? req.body.baseUnitId || undefined : db.units[idx].baseUnitId;
    if (baseUnitId === req.params.id) return fail(res, 400, 'Unit cannot reference itself as base unit.');
    const baseUnit = baseUnitId ? db.units.find((u) => u.id === baseUnitId) : null;
    if (baseUnitId && !baseUnit) return fail(res, 400, 'Base unit not found.');
    db.units[idx] = {
      ...db.units[idx],
      ...req.body,
      name: nextName,
      symbol: nextSymbol,
      baseUnitId,
      baseUnitName: baseUnit ? `${baseUnit.name} (${baseUnit.symbol})` : undefined,
    };
    return ok(res, true, 'Unit updated.');
  });
  router.patch('/product-management/units/:id/status', (req, res) => {
    const u = db.units.find((x) => x.id === req.params.id);
    if (!u) return fail(res, 404, 'Unit not found.');
    u.isActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : !u.isActive;
    return ok(res, true, 'Unit status updated.');
  });
  router.delete('/product-management/units/:id', (req, res) => {
    const exists = db.units.some((u) => u.id === req.params.id);
    if (!exists) return fail(res, 404, 'Unit not found.');
    db.units = db.units.filter((u) => u.id !== req.params.id);
    return ok(res, true, 'Unit deleted.');
  });

  // --- PRODUCTS HELPERS ---
  const enrichProductRelations = (prod: any) => {
    const cat = prod.categoryId ? db.categories.find((c) => c.id === prod.categoryId) : null;
    const brand = prod.brandId ? db.brands.find((b) => b.id === prod.brandId) : null;
    const unit = prod.unitId ? db.units.find((u) => u.id === prod.unitId) : null;
    const pUnit = prod.purchaseUnitId ? db.units.find((u) => u.id === prod.purchaseUnitId) : null;
    const normalizedVariants = (Array.isArray(prod.variants) ? prod.variants : []).map((v: any) => ({
      id: v.id || crypto.randomUUID(),
      productId: prod.id,
      variantName: String(v.variantName || 'Variant').trim(),
      sku: String(v.sku || '').trim().toUpperCase(),
      barcode: String(v.barcode || '').trim(),
      price: Number(v.price ?? prod.salePrice ?? 0),
      costPrice: Number(v.costPrice ?? prod.purchasePrice ?? 0),
      currentStock: Number(v.currentStock ?? 0),
      isActive: v.isActive ?? true,
    }));
    const galleryUrls = Array.isArray(prod.galleryUrls)
      ? prod.galleryUrls.map((u: any) => String(u || '').trim()).filter(Boolean)
      : typeof prod.galleryUrls === 'string'
      ? prod.galleryUrls
          .split(/\n|,/)
          .map((u: string) => u.trim())
          .filter(Boolean)
      : [];
    return {
      ...prod,
      slug: String(prod.slug || '').trim() || slugify(prod.name || prod.sku || prod.id),
      imageUrl: String(prod.imageUrl || '').trim(),
      galleryUrls,
      qrCode: prod.qrCode || prod.sku || prod.barcode || '',
      specificationsJson:
        typeof prod.specificationsJson === 'string'
          ? prod.specificationsJson
          : JSON.stringify(prod.specificationsJson || []),
      documentsJson:
        typeof prod.documentsJson === 'string'
          ? prod.documentsJson
          : JSON.stringify(prod.documentsJson || []),
      categoryName: cat?.name ?? prod.categoryName,
      brandName: brand?.name ?? prod.brandName,
      unitSymbol: unit?.symbol ?? prod.unitSymbol,
      purchaseUnitSymbol: pUnit?.symbol ?? prod.purchaseUnitSymbol,
      variants: normalizedVariants,
    };
  };

  const syncProductToBranchPricing = (prod: any) => {
    Object.keys(db.branchPricing).forEach((branchId) => {
      const list = db.branchPricing[branchId];
      const existing = list.find((x) => x.productId === prod.id);
      const variants = (prod.variants || []).map((v: any) => {
        const oldVar = existing?.variants?.find((ov: any) => ov.variantId === v.id || ov.sku === v.sku);
        const customPrice = oldVar?.customPrice ?? null;
        return {
          variantId: v.id,
          productId: prod.id,
          variantName: v.variantName,
          sku: v.sku,
          barcode: v.barcode,
          basePrice: Number(v.price ?? prod.salePrice ?? 0),
          costPrice: Number(v.costPrice ?? prod.purchasePrice ?? 0),
          customPrice,
          effectivePrice: customPrice ?? Number(v.price ?? prod.salePrice ?? 0),
          isAvailable: oldVar?.isAvailable ?? true,
          isHidden: oldVar?.isHidden ?? false,
          isOverridden: customPrice !== null && customPrice !== undefined,
          currentStock: Number(v.currentStock ?? 0),
        };
      });
      if (existing) {
        existing.productName = prod.name;
        existing.productCode = prod.code;
        existing.sku = prod.sku;
        existing.barcode = prod.barcode;
        existing.categoryId = prod.categoryId || '';
        existing.categoryName = prod.categoryName || 'General';
        existing.unitName = prod.unitSymbol || 'PCS';
        existing.baseSalePrice = Number(prod.salePrice || 0);
        existing.purchasePrice = Number(prod.purchasePrice || 0);
        existing.effectivePrice = existing.customPrice ?? Number(prod.salePrice || 0);
        existing.stockOnHand = Number(prod.quantity || 0);
        existing.imageUrl = prod.imageUrl;
        existing.variants = variants;
      } else {
        list.unshift({
          productId: prod.id,
          productName: prod.name,
          productCode: prod.code,
          sku: prod.sku,
          barcode: prod.barcode,
          categoryId: prod.categoryId || '',
          categoryName: prod.categoryName || 'General',
          unitName: prod.unitSymbol || 'PCS',
          baseSalePrice: Number(prod.salePrice || 0),
          purchasePrice: Number(prod.purchasePrice || 0),
          customPrice: null,
          effectivePrice: Number(prod.salePrice || 0),
          isAvailable: true,
          isHidden: false,
          isOverridden: false,
          stockOnHand: Number(prod.quantity || 0),
          imageUrl: prod.imageUrl,
          variants,
        });
      }
    });
  };

  // --- PRODUCTS ---
  router.get('/product-management/products/dropdown', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const productType = String(req.query.productType || '').trim();
    const filtered = db.products.filter((p) => {
      if (productType && p.productType !== productType) return false;
      if (!search) return true;
      return (
        String(p.name || '').toLowerCase().includes(search) ||
        String(p.sku || '').toLowerCase().includes(search) ||
        String(p.code || '').toLowerCase().includes(search) ||
        String(p.barcode || '').toLowerCase().includes(search)
      );
    });
    return ok(
      res,
      filtered.map((p: any) => ({
        id: p.id,
        name: p.name,
        code: p.code,
        sku: p.sku,
        barcode: p.barcode || '',
        price: p.salePrice,
        salePrice: p.salePrice,
        costPrice: p.purchasePrice,
        taxRate: p.taxRate,
        unitId: p.unitId,
        unitSymbol: p.unitSymbol,
        productType: p.productType,
        isSerialProduct: Boolean(p.isSerialProduct),
        quantity: Number(p.quantity ?? 0),
        warrantyMonths: Number(p.warrantyMonths ?? 0),
        variants: Array.isArray(p.variants) ? p.variants : [],
      }))
    );
  });
  router.get('/product-management/products/types', (_req, res) =>
    ok(res, ['unmanufactured', 'manufactured'])
  );
  router.get('/product-management/products/barcode/:barcode', (req, res) => {
    const token = String(req.params.barcode || '').trim().toLowerCase();
    const found = db.products.find(
      (p: any) =>
        String(p.barcode || '').toLowerCase() === token ||
        String(p.sku || '').toLowerCase() === token ||
        (Array.isArray(p.variants) &&
          p.variants.some(
            (v: any) =>
              String(v.barcode || '').toLowerCase() === token ||
              String(v.sku || '').toLowerCase() === token
          ))
    );
    return found ? ok(res, enrichProductRelations(found)) : fail(res, 404, 'Product not found for barcode.');
  });
  router.get('/product-management/products', (req, res) => {
    const status = String(req.query.status || '').trim().toLowerCase();
    const categoryId = String(req.query.categoryId || '').trim();
    const brandId = String(req.query.brandId || '').trim();
    const productType = String(req.query.productType || '').trim();
    const filtered = db.products.filter((p) => {
      if (status && status !== 'all' && String(p.publishStatus || '').toLowerCase() !== status) return false;
      if (categoryId && p.categoryId !== categoryId) return false;
      if (brandId && p.brandId !== brandId) return false;
      if (productType && p.productType !== productType) return false;
      return true;
    });
    return ok(
      res,
      paginate(filtered, req, ['name', 'code', 'sku', 'barcode', 'slug', 'categoryName', 'brandName'])
    );
  });
  router.get('/product-management/products/:id', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.id);
    return p ? ok(res, enrichProductRelations(p)) : fail(res, 404, 'Product not found');
  });

  // --- PRODUCT VARIANTS ---
  router.get('/product-management/products/:productId/variants', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.productId);
    if (!p) return fail(res, 404, 'Product not found.');
    return ok(res, p.variants || []);
  });
  router.post('/product-management/products/:productId/variants', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.productId);
    if (!p) return fail(res, 404, 'Product not found.');
    const variantName = String(req.body?.variantName || '').trim();
    if (!variantName) return fail(res, 400, 'Variant name is required.');
    const sku = String(req.body?.sku || `${p.sku}-V${(p.variants?.length || 0) + 1}`)
      .trim()
      .toUpperCase();
    if ((p.variants || []).some((v: any) => String(v.sku || '').toUpperCase() === sku)) {
      return fail(res, 400, `Variant SKU "${sku}" already exists on this product.`);
    }
    const variant = {
      id: crypto.randomUUID(),
      productId: p.id,
      variantName,
      sku,
      barcode: String(req.body?.barcode || '').trim(),
      price: Number(req.body?.price ?? p.salePrice ?? 0),
      costPrice: Number(req.body?.costPrice ?? p.purchasePrice ?? 0),
      currentStock: Number(req.body?.currentStock ?? 0),
      isActive: req.body?.isActive ?? true,
    };
    p.variants = [...(p.variants || []), variant];
    syncProductToBranchPricing(p);
    return ok(res, variant, 'Variant added.');
  });
  router.put('/product-management/products/:productId/variants/:variantId', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.productId);
    if (!p) return fail(res, 404, 'Product not found.');
    const idx = (p.variants || []).findIndex((v: any) => v.id === req.params.variantId);
    if (idx < 0) return fail(res, 404, 'Variant not found.');
    const prev = p.variants[idx];
    const nextName =
      req.body?.variantName !== undefined ? String(req.body.variantName).trim() : prev.variantName;
    if (!nextName) return fail(res, 400, 'Variant name cannot be empty.');
    const nextSku = req.body?.sku !== undefined ? String(req.body.sku).trim().toUpperCase() : prev.sku;
    if (!nextSku) return fail(res, 400, 'Variant SKU cannot be empty.');
    if (
      (p.variants || []).some(
        (v: any, i: number) => i !== idx && String(v.sku || '').toUpperCase() === nextSku
      )
    ) {
      return fail(res, 400, `Variant SKU "${nextSku}" already exists.`);
    }
    p.variants[idx] = {
      ...prev,
      ...req.body,
      variantName: nextName,
      sku: nextSku,
      price: req.body?.price !== undefined ? Number(req.body.price) : prev.price,
      costPrice: req.body?.costPrice !== undefined ? Number(req.body.costPrice) : prev.costPrice,
      currentStock:
        req.body?.currentStock !== undefined ? Number(req.body.currentStock) : prev.currentStock,
    };
    syncProductToBranchPricing(p);
    return ok(res, p.variants[idx], 'Variant updated.');
  });
  router.patch('/product-management/products/:productId/variants/:variantId/status', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.productId);
    if (!p) return fail(res, 404, 'Product not found.');
    const v = (p.variants || []).find((x: any) => x.id === req.params.variantId);
    if (!v) return fail(res, 404, 'Variant not found.');
    v.isActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : !v.isActive;
    syncProductToBranchPricing(p);
    return ok(res, true, 'Variant status updated.');
  });
  router.delete('/product-management/products/:productId/variants/:variantId', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.productId);
    if (!p) return fail(res, 404, 'Product not found.');
    const exists = (p.variants || []).some((v: any) => v.id === req.params.variantId);
    if (!exists) return fail(res, 404, 'Variant not found.');
    p.variants = (p.variants || []).filter((v: any) => v.id !== req.params.variantId);
    syncProductToBranchPricing(p);
    return ok(res, true, 'Variant deleted.');
  });

  // --- BULK IMPORT ---
  router.post('/product-management/products/bulk', (req, res) => {
    const list = Array.isArray(req.body?.products) ? req.body.products : null;
    if (!list || list.length === 0) {
      return fail(res, 400, 'Products list is required and cannot be empty.');
    }
    const existingSkus = new Set(db.products.map((p) => String(p.sku || '').toUpperCase()));
    const ids: string[] = [];
    const errors: string[] = [];

    list.forEach((raw: any, rowIdx: number) => {
      const name = String(raw?.name || '').trim();
      const sku = String(raw?.sku || '').trim().toUpperCase();
      if (!name || !sku) {
        errors.push(`Row ${rowIdx + 1}: Name and SKU are required.`);
        return;
      }
      if (existingSkus.has(sku)) {
        errors.push(`Row ${rowIdx + 1}: Duplicate SKU "${sku}".`);
        return;
      }
      existingSkus.add(sku);

      // Resolve categoryId, brandId, unitId from names/codes if IDs not explicitly given
      const resolvedCategoryId =
        raw.categoryId ||
        db.categories.find(
          (c) =>
            (raw.categoryName && c.name.toLowerCase() === String(raw.categoryName).trim().toLowerCase()) ||
            (raw.categoryCode && c.code?.toLowerCase() === String(raw.categoryCode).trim().toLowerCase())
        )?.id;
      const resolvedBrandId =
        raw.brandId ||
        db.brands.find(
          (b) =>
            (raw.brandName && b.name.toLowerCase() === String(raw.brandName).trim().toLowerCase()) ||
            (raw.brandCode && b.code?.toLowerCase() === String(raw.brandCode).trim().toLowerCase())
        )?.id;
      const resolvedUnitId =
        raw.unitId ||
        db.units.find(
          (u) =>
            (raw.unitSymbol && u.symbol.toLowerCase() === String(raw.unitSymbol).trim().toLowerCase()) ||
            (raw.unitName && u.name.toLowerCase() === String(raw.unitName).trim().toLowerCase())
        )?.id ||
        db.units[0]?.id;

      const id = crypto.randomUUID();
      const enriched = enrichProductRelations({
        ...raw,
        id,
        name,
        code: String(raw.code || '').trim() || `PRD-${db.products.length + ids.length + 1}`,
        sku,
        slug: String(raw.slug || '').trim() || slugify(name),
        categoryId: resolvedCategoryId,
        brandId: resolvedBrandId,
        unitId: resolvedUnitId,
        purchasePrice: Number(raw.purchasePrice ?? 0),
        salePrice: Number(raw.salePrice ?? 0),
        standardCost: Number(raw.standardCost ?? raw.purchasePrice ?? 0),
        minStock: Number(raw.minStock ?? 5),
        maxStock: Number(raw.maxStock ?? 500),
        reorderPoint: Number(raw.reorderPoint ?? 10),
        isActive: raw.isActive ?? true,
        publishStatus: raw.publishStatus || 'publish',
        manageStock: raw.manageStock ?? true,
        soldIndividually: raw.soldIndividually ?? false,
        lowStockThreshold: Number(raw.lowStockThreshold ?? 5),
        quantity: Number(raw.quantity ?? 0),
        taxRate: Number(raw.taxRate ?? 15),
        warrantyMonths: Number(raw.warrantyMonths ?? 0),
        isSerialProduct: Boolean(raw.isSerialProduct),
        productType: raw.productType === 'manufactured' ? 'manufactured' : 'unmanufactured',
        variants: Array.isArray(raw.variants) ? raw.variants : [],
        createdAt: new Date().toISOString(),
      });
      db.products.unshift(enriched);
      syncProductToBranchPricing(enriched);
      ids.push(id);
    });

    if (ids.length === 0) {
      return fail(res, 400, errors[0] || 'No valid products found to import.');
    }
    return ok(
      res,
      ids,
      errors.length > 0
        ? `${ids.length} products imported (${errors.length} skipped: ${errors[0]}).`
        : `${ids.length} products imported.`
    );
  });

  router.post('/product-management/products', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const sku = String(req.body?.sku || '').trim().toUpperCase();
    if (!name || !sku) return fail(res, 400, 'Product name and SKU are required.');
    if (db.products.some((p) => String(p.sku || '').toUpperCase() === sku)) {
      return fail(res, 400, `Product SKU "${sku}" already exists.`);
    }

    const id = crypto.randomUUID();
    const { serialNumbers, ...productBody } = req.body;
    const enriched = enrichProductRelations({
      id,
      code: String(productBody.code || '').trim() || `PRD-${db.products.length + 1}`,
      isActive: true,
      publishStatus: productBody.publishStatus || 'publish',
      manageStock: true,
      soldIndividually: false,
      lowStockThreshold: 5,
      quantity: Number(productBody.quantity || 0),
      taxRate: Number(productBody.taxRate ?? 15),
      warrantyMonths: Number(productBody.warrantyMonths ?? 0),
      variants: productBody.variants || [],
      createdAt: new Date().toISOString(),
      ...productBody,
      name,
      sku,
      slug: String(productBody.slug || '').trim() || slugify(name),
    });
    db.products.unshift(enriched);
    syncProductToBranchPricing(enriched);
    if (Array.isArray(serialNumbers) && serialNumbers.length > 0) {
      serialNumbers.forEach((sn: any) => {
        const val = String(sn.serialNumber || '').trim();
        if (!val) return;
        const exists = db.productSerials.some(
          (x) => x.productId === id && x.serialNumber.toLowerCase() === val.toLowerCase()
        );
        if (!exists) {
          db.productSerials.unshift({
            id: sn.id || crypto.randomUUID(),
            productId: id,
            variantId: sn.variantId || '',
            variantName: sn.variantName || '',
            serialNumber: val,
            imei: sn.imei || '',
            batchNumber: sn.batchNumber || '',
            status: sn.status || 'InStock',
            warrantyMonths: Number(sn.warrantyMonths ?? enriched.warrantyMonths ?? 0),
            notes: sn.notes || '',
            createdAt: new Date().toISOString(),
          });
        }
      });
    }
    return ok(res, id, 'Product created.');
  });

  router.put('/product-management/products/:id', (req, res) => {
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx < 0) return fail(res, 404, 'Product not found.');
    const { serialNumbers, ...productBody } = req.body;
    const nextName =
      productBody.name !== undefined ? String(productBody.name).trim() : db.products[idx].name;
    const nextSku =
      productBody.sku !== undefined ? String(productBody.sku).trim().toUpperCase() : db.products[idx].sku;
    if (!nextName || !nextSku) return fail(res, 400, 'Product name and SKU cannot be empty.');
    if (
      db.products.some(
        (p, i) => i !== idx && String(p.sku || '').toUpperCase() === nextSku
      )
    ) {
      return fail(res, 400, `Another product already uses SKU "${nextSku}".`);
    }
    const enriched = enrichProductRelations({
      ...db.products[idx],
      ...productBody,
      id: req.params.id,
      name: nextName,
      sku: nextSku,
      slug:
        productBody.slug !== undefined
          ? String(productBody.slug).trim() || slugify(nextName)
          : db.products[idx].slug || slugify(nextName),
    });
    db.products[idx] = enriched;
    syncProductToBranchPricing(enriched);
    if (Array.isArray(serialNumbers)) {
      db.productSerials = db.productSerials.filter((s) => s.productId !== req.params.id);
      serialNumbers.forEach((sn: any) => {
        const val = String(sn.serialNumber || '').trim();
        if (!val) return;
        db.productSerials.unshift({
          id: sn.id || crypto.randomUUID(),
          productId: req.params.id,
          variantId: sn.variantId || '',
          variantName: sn.variantName || '',
          serialNumber: val,
          imei: sn.imei || '',
          batchNumber: sn.batchNumber || '',
          status: sn.status || 'InStock',
          warrantyMonths: Number(sn.warrantyMonths ?? enriched.warrantyMonths ?? 0),
          notes: sn.notes || '',
          createdAt: sn.createdAt || new Date().toISOString(),
        });
      });
    }
    return ok(res, true, 'Product updated.');
  });

  router.patch('/product-management/products/:id/status', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.id);
    if (!p) return fail(res, 404, 'Product not found.');
    if (req.body?.publishStatus !== undefined) {
      const nextStatus = String(req.body.publishStatus).toLowerCase();
      if (!['publish', 'draft', 'archived'].includes(nextStatus)) {
        return fail(res, 400, 'Invalid publishStatus. Expected publish, draft, or archived.');
      }
      p.publishStatus = nextStatus;
    }
    if (req.body?.isActive !== undefined) p.isActive = Boolean(req.body.isActive);
    return ok(res, true, 'Product status updated.');
  });

  router.delete('/product-management/products/:id', (req, res) => {
    const exists = db.products.some((p) => p.id === req.params.id);
    if (!exists) return fail(res, 404, 'Product not found.');
    db.products = db.products.filter((p) => p.id !== req.params.id);
    db.productSerials = db.productSerials.filter((s) => s.productId !== req.params.id);
    Object.keys(db.branchPricing).forEach((branchId) => {
      db.branchPricing[branchId] = db.branchPricing[branchId].filter((bp) => bp.productId !== req.params.id);
    });
    return ok(res, true, 'Product deleted.');
  });

  // Product Extras (QR Code, Structured Specs, Documents)
  router.get('/product-management/products/:id/extras', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.id) as any;
    if (!p) return fail(res, 404, 'Product not found.');
    return ok(res, {
      id: p.id,
      qrCode: p.qrCode || p.sku || p.barcode || '',
      specificationsJson: p.specificationsJson || '[]',
      documentsJson: p.documentsJson || '[]',
    });
  });
  router.put('/product-management/products/:id/extras', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.id) as any;
    if (!p) return fail(res, 404, 'Product not found.');
    if (req.body?.qrCode !== undefined) p.qrCode = String(req.body.qrCode || '').trim();
    if (req.body?.specificationsJson !== undefined) {
      p.specificationsJson =
        typeof req.body.specificationsJson === 'string'
          ? req.body.specificationsJson
          : JSON.stringify(req.body.specificationsJson || []);
    }
    if (req.body?.documentsJson !== undefined) {
      p.documentsJson =
        typeof req.body.documentsJson === 'string'
          ? req.body.documentsJson
          : JSON.stringify(req.body.documentsJson || []);
    }
    return ok(res, true, 'Product extras saved.');
  });

  // Product Serial Numbers / IMEI Registry
  router.get('/product-management/products/:productId/serials', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.productId);
    if (!p) return fail(res, 404, 'Product not found.');
    const rows = db.productSerials.filter((s) => s.productId === req.params.productId);
    return ok(res, rows);
  });
  router.post('/product-management/products/:productId/serials', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.productId) as any;
    if (!p) return fail(res, 404, 'Product not found.');
    const incoming = Array.isArray(req.body.serialNumbers)
      ? req.body.serialNumbers
      : req.body?.serialNumber
      ? [
          {
            serialNumber: req.body.serialNumber,
            imei: req.body.imei,
            variantId: req.body.variantId,
            variantName: req.body.variantName,
            batchNumber: req.body.batchNumber,
            status: req.body.status,
            warrantyMonths: req.body.warrantyMonths,
            notes: req.body.notes,
          },
        ]
      : [];
    if (incoming.length === 0) return fail(res, 400, 'At least one serial number is required.');
    const added: any[] = [];
    incoming.forEach((raw: any) => {
      const sn = String(typeof raw === 'string' ? raw : raw.serialNumber || '').trim();
      if (!sn) return;
      const dup = db.productSerials.some(
        (x) => x.productId === p.id && x.serialNumber.toLowerCase() === sn.toLowerCase()
      );
      if (dup) return;
      const isObj = typeof raw === 'object' && raw !== null;
      const vId = (isObj ? raw.variantId : undefined) || req.body.variantId || '';
      const matchedVariant = vId ? p.variants?.find((v: any) => v.id === vId) : null;
      const rawWarranty = isObj ? raw.warrantyMonths : undefined;
      const record = {
        id: crypto.randomUUID(),
        productId: p.id,
        variantId: vId,
        variantName: (isObj && raw.variantName) || matchedVariant?.variantName || '',
        serialNumber: sn,
        imei: (isObj ? raw.imei : undefined) || req.body.imei || '',
        batchNumber: (isObj ? raw.batchNumber : undefined) || req.body.batchNumber || '',
        status: (isObj && raw.status) || req.body.status || 'InStock',
        warrantyMonths: Number(rawWarranty ?? req.body.warrantyMonths ?? p.warrantyMonths ?? 12),
        notes: (isObj ? raw.notes : undefined) || req.body.notes || '',
        createdAt: new Date().toISOString(),
      };
      db.productSerials.unshift(record);
      added.push(record);
    });
    return ok(res, added, `${added.length} serial number(s) added.`);
  });
  router.patch('/product-management/products/:productId/serials/:serialId', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.productId);
    if (!p) return fail(res, 404, 'Product not found.');
    const idx = db.productSerials.findIndex(
      (s) => s.productId === req.params.productId && s.id === req.params.serialId
    );
    if (idx < 0) return fail(res, 404, 'Serial number not found.');
    db.productSerials[idx] = { ...db.productSerials[idx], ...req.body };
    return ok(res, db.productSerials[idx]);
  });
  router.delete('/product-management/products/:productId/serials/:serialId', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.productId);
    if (!p) return fail(res, 404, 'Product not found.');
    const exists = db.productSerials.some(
      (s) => s.productId === req.params.productId && s.id === req.params.serialId
    );
    if (!exists) return fail(res, 404, 'Serial number not found.');
    db.productSerials = db.productSerials.filter(
      (s) => !(s.productId === req.params.productId && s.id === req.params.serialId)
    );
    return ok(res, true, 'Serial number deleted.');
  });

  // --- PRODUCT BUNDLES / KITS ---
  const normalizeBundleItems = (rawItems: any[] = []) =>
    rawItems.map((it: any) => {
      const prod = db.products.find((p) => p.id === it.productId) as any;
      const matchedVariant =
        it.variantId && prod?.variants
          ? prod.variants.find((v: any) => v.id === it.variantId)
          : null;
      const unitObj = it.unitId
        ? db.units.find((u: any) => u.id === it.unitId)
        : db.units.find((u: any) => u.id === prod?.unitId);
      const conversionFactor =
        Number(it.conversionFactor ?? unitObj?.conversionFactor ?? 1) || 1;
      const unitSymbol =
        it.unitSymbol || unitObj?.symbol || prod?.unitSymbol || 'PCS';
      const defaultUnitPrice = Number(
        matchedVariant?.price ?? prod?.salePrice ?? 0
      );
      const defaultCostPrice = Number(
        matchedVariant?.costPrice ?? prod?.purchasePrice ?? 0
      );
      const cleanSerials = Array.isArray(it.serialNumbers)
        ? it.serialNumbers.map((s: any) => String(s || '').trim()).filter(Boolean)
        : [];
      return {
        id: it.id || crypto.randomUUID(),
        productId: it.productId,
        productName: it.productName || prod?.name || 'Product',
        sku: it.sku || matchedVariant?.sku || prod?.sku || '',
        barcode: it.barcode || matchedVariant?.barcode || prod?.barcode || '',
        variantId: it.variantId || matchedVariant?.id || '',
        variantName: it.variantName || matchedVariant?.variantName || '',
        unitId: it.unitId || unitObj?.id || prod?.unitId || '',
        unitSymbol,
        conversionFactor,
        quantity: Math.max(1, Number(it.quantity) || 1),
        unitPrice: Number(it.unitPrice ?? defaultUnitPrice),
        costPrice: Number(it.costPrice ?? defaultCostPrice * conversionFactor),
        isSerialProduct: Boolean(it.isSerialProduct ?? prod?.isSerialProduct),
        serialNumbers: cleanSerials,
      };
    });

  const enrichBundle = (b: any) => {
    const items = normalizeBundleItems(b.items || []);
    const unitObj = b.unitId ? db.units.find((u: any) => u.id === b.unitId) : null;
    const catObj = b.categoryId
      ? db.categories.find((c: any) => c.id === b.categoryId)
      : null;
    const brandObj = b.brandId
      ? db.brands.find((br: any) => br.id === b.brandId)
      : null;
    const totalCost = items.reduce(
      (sum: number, it: any) => sum + (Number(it.costPrice) || 0) * (Number(it.quantity) || 1),
      0
    );
    const componentsTotal = items.reduce(
      (sum: number, it: any) => sum + (Number(it.unitPrice) || 0) * (Number(it.quantity) || 1),
      0
    );
    const assignedSerialCount = items.reduce(
      (sum: number, it: any) => sum + (Array.isArray(it.serialNumbers) ? it.serialNumbers.length : 0),
      0
    );
    const kitSerialNumbers = Array.isArray(b.kitSerialNumbers) ? b.kitSerialNumbers : [];
    return {
      ...b,
      sku: b.sku || b.bundleCode || '',
      barcode: b.barcode || '',
      unitId: b.unitId || unitObj?.id || 'uom-5',
      unitSymbol: b.unitSymbol || unitObj?.symbol || 'KIT',
      categoryId: b.categoryId || '',
      categoryName: b.categoryName || catObj?.name || '',
      brandId: b.brandId || '',
      brandName: b.brandName || brandObj?.name || '',
      taxRate: Number(b.taxRate ?? 0),
      warrantyMonths: Number(b.warrantyMonths ?? 0),
      stockQuantity: Number(b.stockQuantity ?? 0),
      isSerialProduct: Boolean(b.isSerialProduct),
      kitSerialNumbers,
      imageUrl: b.imageUrl || '',
      validFrom: b.validFrom || '',
      validTo: b.validTo || '',
      notes: b.notes || '',
      itemCount: items.length,
      componentsTotal,
      totalCost,
      hasVariants: items.some((it: any) => Boolean(it.variantId)),
      hasSerials:
        Boolean(b.isSerialProduct) ||
        items.some((it: any) => Boolean(it.isSerialProduct) || (it.serialNumbers?.length || 0) > 0),
      assignedSerialCount,
      items,
    };
  };

  router.get('/product-management/bundles', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const rows = db.bundles
      .filter((b: any) => {
        if (!search) return true;
        return (
          String(b.name || '').toLowerCase().includes(search) ||
          String(b.bundleCode || '').toLowerCase().includes(search) ||
          String(b.sku || '').toLowerCase().includes(search) ||
          String(b.barcode || '').toLowerCase().includes(search) ||
          String(b.categoryName || '').toLowerCase().includes(search)
        );
      })
      .map(enrichBundle);
    return ok(res, rows);
  });
  router.get('/product-management/bundles/:id', (req, res) => {
    const bundle = db.bundles.find((b) => b.id === req.params.id);
    if (!bundle) return fail(res, 404, 'Bundle not found.');
    const enriched = enrichBundle(bundle);
    return ok(res, {
      ...enriched,
      bundle: enriched,
      items: enriched.items,
    });
  });
  router.post('/product-management/bundles', (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name) return fail(res, 400, 'Bundle name is required.');
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (rawItems.length === 0) return fail(res, 400, 'At least one component product is required.');

    const bundleCode =
      String(req.body.bundleCode || '').trim().toUpperCase() ||
      `KIT-${Math.floor(1000 + Math.random() * 9000)}`;
    if (db.bundles.some((b: any) => String(b.bundleCode || '').toUpperCase() === bundleCode)) {
      return fail(res, 400, `Bundle code "${bundleCode}" already exists.`);
    }

    const id = crypto.randomUUID();
    const items = normalizeBundleItems(rawItems);
    const unitObj = req.body.unitId
      ? db.units.find((u: any) => u.id === req.body.unitId)
      : db.units.find((u: any) => u.symbol === 'KIT');
    const catObj = req.body.categoryId
      ? db.categories.find((c: any) => c.id === req.body.categoryId)
      : null;
    const brandObj = req.body.brandId
      ? db.brands.find((br: any) => br.id === req.body.brandId)
      : null;
    const kitSerialNumbers = Array.isArray(req.body.kitSerialNumbers)
      ? req.body.kitSerialNumbers
          .map((ks: any) =>
            typeof ks === 'string'
              ? {
                  id: crypto.randomUUID(),
                  serialNumber: ks.trim(),
                  batchNumber: '',
                  status: 'InStock',
                  notes: '',
                }
              : {
                  id: ks.id || crypto.randomUUID(),
                  serialNumber: String(ks.serialNumber || '').trim(),
                  batchNumber: String(ks.batchNumber || '').trim(),
                  status: ks.status || 'InStock',
                  notes: String(ks.notes || '').trim(),
                }
          )
          .filter((ks: any) => Boolean(ks.serialNumber))
      : [];
    const created = {
      id,
      bundleCode,
      sku: String(req.body.sku || bundleCode).trim().toUpperCase(),
      barcode: String(req.body.barcode || '').trim(),
      name,
      description: req.body.description || '',
      unitId: req.body.unitId || unitObj?.id || 'uom-5',
      unitSymbol: req.body.unitSymbol || unitObj?.symbol || 'KIT',
      categoryId: req.body.categoryId || '',
      categoryName: req.body.categoryName || catObj?.name || '',
      brandId: req.body.brandId || '',
      brandName: req.body.brandName || brandObj?.name || '',
      bundlePrice: Number(req.body.bundlePrice || 0),
      discountPercent: Number(req.body.discountPercent || 0),
      taxRate: Number(req.body.taxRate ?? 0),
      warrantyMonths: Number(req.body.warrantyMonths ?? 0),
      stockQuantity: Number(req.body.stockQuantity ?? 0),
      isSerialProduct: Boolean(req.body.isSerialProduct),
      kitSerialNumbers,
      imageUrl: String(req.body.imageUrl || '').trim(),
      validFrom: String(req.body.validFrom || '').trim(),
      validTo: String(req.body.validTo || '').trim(),
      notes: String(req.body.notes || '').trim(),
      isActive: req.body.isActive ?? true,
      itemCount: items.length,
      createdAt: new Date().toISOString(),
      items,
    };
    db.bundles.unshift(created);
    return ok(res, id, `Bundle ${bundleCode} created.`);
  });
  router.put('/product-management/bundles/:id', (req, res) => {
    const idx = db.bundles.findIndex((b) => b.id === req.params.id);
    if (idx < 0) return fail(res, 404, 'Bundle not found.');
    const prev = db.bundles[idx] as any;
    const nextName = req.body?.name !== undefined ? String(req.body.name).trim() : prev.name;
    if (!nextName) return fail(res, 400, 'Bundle name cannot be empty.');
    const items = normalizeBundleItems(req.body.items ?? prev.items ?? []);
    const nextUnitId = req.body.unitId ?? prev.unitId;
    const unitObj = nextUnitId ? db.units.find((u: any) => u.id === nextUnitId) : null;
    const nextCatId = req.body.categoryId ?? prev.categoryId;
    const catObj = nextCatId ? db.categories.find((c: any) => c.id === nextCatId) : null;
    const nextBrandId = req.body.brandId ?? prev.brandId;
    const brandObj = nextBrandId ? db.brands.find((br: any) => br.id === nextBrandId) : null;
    const kitSerialNumbers = Array.isArray(req.body.kitSerialNumbers)
      ? req.body.kitSerialNumbers
          .map((ks: any) =>
            typeof ks === 'string'
              ? {
                  id: crypto.randomUUID(),
                  serialNumber: ks.trim(),
                  batchNumber: '',
                  status: 'InStock',
                  notes: '',
                }
              : {
                  id: ks.id || crypto.randomUUID(),
                  serialNumber: String(ks.serialNumber || '').trim(),
                  batchNumber: String(ks.batchNumber || '').trim(),
                  status: ks.status || 'InStock',
                  notes: String(ks.notes || '').trim(),
                }
          )
          .filter((ks: any) => Boolean(ks.serialNumber))
      : prev.kitSerialNumbers || [];
    db.bundles[idx] = {
      ...prev,
      bundleCode: req.body.bundleCode ?? prev.bundleCode,
      sku: req.body.sku ?? prev.sku ?? prev.bundleCode,
      barcode: req.body.barcode ?? prev.barcode ?? '',
      name: nextName,
      description: req.body.description ?? prev.description,
      unitId: nextUnitId || 'uom-5',
      unitSymbol: req.body.unitSymbol ?? unitObj?.symbol ?? prev.unitSymbol ?? 'KIT',
      categoryId: nextCatId || '',
      categoryName: req.body.categoryName ?? catObj?.name ?? '',
      brandId: nextBrandId || '',
      brandName: req.body.brandName ?? brandObj?.name ?? '',
      bundlePrice:
        req.body.bundlePrice !== undefined
          ? Number(req.body.bundlePrice)
          : prev.bundlePrice,
      discountPercent:
        req.body.discountPercent !== undefined
          ? Number(req.body.discountPercent)
          : prev.discountPercent,
      taxRate: req.body.taxRate !== undefined ? Number(req.body.taxRate) : prev.taxRate ?? 0,
      warrantyMonths:
        req.body.warrantyMonths !== undefined
          ? Number(req.body.warrantyMonths)
          : prev.warrantyMonths ?? 0,
      stockQuantity:
        req.body.stockQuantity !== undefined
          ? Number(req.body.stockQuantity)
          : prev.stockQuantity ?? 0,
      isSerialProduct: req.body.isSerialProduct ?? prev.isSerialProduct ?? false,
      kitSerialNumbers,
      imageUrl: req.body.imageUrl ?? prev.imageUrl ?? '',
      validFrom: req.body.validFrom ?? prev.validFrom ?? '',
      validTo: req.body.validTo ?? prev.validTo ?? '',
      notes: req.body.notes ?? prev.notes ?? '',
      isActive: req.body.isActive ?? prev.isActive,
      itemCount: items.length,
      items,
    };
    return ok(res, true, 'Bundle updated.');
  });
  router.patch('/product-management/bundles/:id/status', (req, res) => {
    const b = db.bundles.find((x) => x.id === req.params.id);
    if (!b) return fail(res, 404, 'Bundle not found.');
    b.isActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : !b.isActive;
    return ok(res, true, 'Bundle status updated.');
  });
  router.delete('/product-management/bundles/:id', (req, res) => {
    const exists = db.bundles.some((b) => b.id === req.params.id);
    if (!exists) return fail(res, 404, 'Bundle not found.');
    db.bundles = db.bundles.filter((b) => b.id !== req.params.id);
    return ok(res, true, 'Bundle deleted.');
  });

  // --- WORKFLOW METRICS ---
  router.get('/product-management/workflow/metrics', (_req, res) =>
    ok(res, {
      categories: db.categories.length,
      brands: db.brands.length,
      units: db.units.length,
      attributes: db.attributes.length,
      products: db.products.length,
      bundles: db.bundles.length,
      stockItems: db.stockBalances.length,
      serials: db.productSerials.length,
    })
  );

  // --- BRANCH PRICING ---
  const getBranchPricingList = (branchId: string) => {
    const branchExists = db.branches.some((b) => b.id === branchId);
    if (!branchExists) return null;
    if (!db.branchPricing[branchId]) {
      db.branchPricing[branchId] = (db.branchPricing[HQ_BRANCH_ID] || []).map((item) => ({
        ...item,
        customPrice: null,
        effectivePrice: item.baseSalePrice,
        isOverridden: false,
        variants: (item.variants || []).map((v: any) => ({
          ...v,
          customPrice: null,
          effectivePrice: v.basePrice,
          isOverridden: false,
        })),
      }));
    }
    return db.branchPricing[branchId];
  };

  router.get('/branch-pricing/:branchId', (req, res) => {
    const list = getBranchPricingList(req.params.branchId);
    if (!list) return fail(res, 404, 'Branch not found.');
    const categoryId = String(req.query.categoryId || '').trim();
    const statusFilter = String(req.query.statusFilter || 'ALL').trim().toUpperCase();
    const search = String(req.query.search || '').trim().toLowerCase();
    const filtered = list.filter((item) => {
      if (categoryId && item.categoryId !== categoryId) return false;
      if (statusFilter === 'AVAILABLE' && !item.isAvailable) return false;
      if (statusFilter === 'SOLDOUT' && item.isAvailable) return false;
      if (statusFilter === 'OVERRIDDEN' && !item.isOverridden) return false;
      if (statusFilter === 'HIDDEN' && !item.isHidden) return false;
      if (search) {
        const hit =
          String(item.productName || '').toLowerCase().includes(search) ||
          String(item.sku || '').toLowerCase().includes(search) ||
          String(item.productCode || '').toLowerCase().includes(search) ||
          String(item.barcode || '').toLowerCase().includes(search);
        if (!hit) return false;
      }
      return true;
    });
    return ok(res, filtered);
  });
  router.post('/branch-pricing/:branchId/override-price', (req, res) => {
    const list = getBranchPricingList(req.params.branchId);
    if (!list) return fail(res, 404, 'Branch not found.');
    const item = list.find((x) => x.productId === req.body?.productId);
    if (!item) return fail(res, 404, 'Product not found in branch catalog.');
    const price = req.body.customPrice ?? req.body.overridePrice ?? null;
    if (price !== null && price !== undefined && (Number.isNaN(Number(price)) || Number(price) < 0)) {
      return fail(res, 400, 'Override price cannot be negative.');
    }
    item.customPrice = price !== null && price !== undefined ? Number(price) : null;
    item.effectivePrice = item.customPrice ?? item.baseSalePrice;
    item.isOverridden = item.customPrice !== null;
    item.overrideUpdatedAt = new Date().toISOString();
    return ok(res, true, 'Branch price updated.');
  });
  router.post('/branch-pricing/:branchId/toggle-availability', (req, res) => {
    const list = getBranchPricingList(req.params.branchId);
    if (!list) return fail(res, 404, 'Branch not found.');
    const item = list.find((x) => x.productId === req.body?.productId);
    if (!item) return fail(res, 404, 'Product not found in branch catalog.');
    item.isAvailable =
      req.body.isAvailable !== undefined ? Boolean(req.body.isAvailable) : !item.isAvailable;
    item.overrideUpdatedAt = new Date().toISOString();
    return ok(res, true, 'Branch availability updated.');
  });
  router.post('/branch-pricing/:branchId/toggle-visibility', (req, res) => {
    const list = getBranchPricingList(req.params.branchId);
    if (!list) return fail(res, 404, 'Branch not found.');
    const item = list.find((x) => x.productId === req.body?.productId);
    if (!item) return fail(res, 404, 'Product not found in branch catalog.');
    item.isHidden = req.body.isHidden !== undefined ? Boolean(req.body.isHidden) : !item.isHidden;
    item.overrideUpdatedAt = new Date().toISOString();
    return ok(res, true, 'Branch visibility updated.');
  });
  router.delete('/branch-pricing/:branchId/reset/:productId', (req, res) => {
    const list = getBranchPricingList(req.params.branchId);
    if (!list) return fail(res, 404, 'Branch not found.');
    const item = list.find((x) => x.productId === req.params.productId);
    if (!item) return fail(res, 404, 'Product not found in branch catalog.');
    item.customPrice = null;
    item.effectivePrice = item.baseSalePrice;
    item.isOverridden = false;
    item.overrideUpdatedAt = new Date().toISOString();
    return ok(res, true, 'Branch price reset to global price.');
  });
  router.post('/branch-pricing/:branchId/variants/:variantId/override-price', (req, res) => {
    const list = getBranchPricingList(req.params.branchId);
    if (!list) return fail(res, 404, 'Branch not found.');
    const price = req.body?.customPrice ?? req.body?.overridePrice ?? null;
    if (price !== null && price !== undefined && (Number.isNaN(Number(price)) || Number(price) < 0)) {
      return fail(res, 400, 'Override price cannot be negative.');
    }
    let found = false;
    list.forEach((item) => {
      const v = item.variants?.find((x: any) => x.variantId === req.params.variantId);
      if (v) {
        found = true;
        v.customPrice = price !== null && price !== undefined ? Number(price) : null;
        v.effectivePrice = v.customPrice ?? v.basePrice;
        v.isOverridden = v.customPrice !== null;
        v.overrideUpdatedAt = new Date().toISOString();
      }
    });
    if (!found) return fail(res, 404, 'Variant not found in branch catalog.');
    return ok(res, true, 'Variant branch price updated.');
  });
  router.post('/branch-pricing/:branchId/variants/:variantId/toggle-availability', (req, res) => {
    const list = getBranchPricingList(req.params.branchId);
    if (!list) return fail(res, 404, 'Branch not found.');
    let found = false;
    list.forEach((item) => {
      const v = item.variants?.find((x: any) => x.variantId === req.params.variantId);
      if (v) {
        found = true;
        v.isAvailable = req.body.isAvailable !== undefined ? Boolean(req.body.isAvailable) : !v.isAvailable;
      }
    });
    if (!found) return fail(res, 404, 'Variant not found in branch catalog.');
    return ok(res, true, 'Variant availability updated.');
  });
  router.post('/branch-pricing/:branchId/variants/:variantId/toggle-visibility', (req, res) => {
    const list = getBranchPricingList(req.params.branchId);
    if (!list) return fail(res, 404, 'Branch not found.');
    let found = false;
    list.forEach((item) => {
      const v = item.variants?.find((x: any) => x.variantId === req.params.variantId);
      if (v) {
        found = true;
        v.isHidden = req.body.isHidden !== undefined ? Boolean(req.body.isHidden) : !v.isHidden;
      }
    });
    if (!found) return fail(res, 404, 'Variant not found in branch catalog.');
    return ok(res, true, 'Variant visibility updated.');
  });
  router.delete('/branch-pricing/:branchId/variants/:variantId/reset', (req, res) => {
    const list = getBranchPricingList(req.params.branchId);
    if (!list) return fail(res, 404, 'Branch not found.');
    let found = false;
    list.forEach((item) => {
      const v = item.variants?.find((x: any) => x.variantId === req.params.variantId);
      if (v) {
        found = true;
        v.customPrice = null;
        v.effectivePrice = v.basePrice;
        v.isOverridden = false;
      }
    });
    if (!found) return fail(res, 404, 'Variant not found in branch catalog.');
    return ok(res, true, 'Variant price reset.');
  });
  router.post('/branch-pricing/:branchId/batch', (req, res) => {
    const list = getBranchPricingList(req.params.branchId);
    if (!list) return fail(res, 404, 'Branch not found.');
    const updates = Array.isArray(req.body?.items) ? req.body.items : [];
    for (const u of updates) {
      if (u.customPrice !== undefined && u.customPrice !== null && Number(u.customPrice) < 0) {
        return fail(res, 400, 'Override price cannot be negative.');
      }
    }
    updates.forEach((u: any) => {
      const item = list.find((x) => x.productId === u.productId);
      if (!item) return;
      if (u.customPrice !== undefined) {
        item.customPrice = u.customPrice !== null ? Number(u.customPrice) : null;
        item.effectivePrice = item.customPrice ?? item.baseSalePrice;
        item.isOverridden = item.customPrice !== null;
      }
      if (u.isAvailable !== undefined) item.isAvailable = Boolean(u.isAvailable);
      if (u.isHidden !== undefined) item.isHidden = Boolean(u.isHidden);
      item.overrideUpdatedAt = new Date().toISOString();
    });
    return ok(res, true, 'Batch pricing overrides updated.');
  });

  // --- LEGACY & CATALOG CONTROLLER ALIASES ---
  const mapLegacyProduct = (p: any) => ({
    ...enrichProductRelations(p),
    category: p.categoryName || 'General',
    brand: p.brandName || 'Generic',
    currentStock: Number(p.quantity ?? 0),
    status: p.isActive ? 'Active' : 'Discontinued',
  });

  router.get('/products', (_req, res) => ok(res, db.products.map(mapLegacyProduct)));
  router.get('/products/:id', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.id);
    return p ? ok(res, mapLegacyProduct(p)) : fail(res, 404, 'Product not found.');
  });
  router.post('/products', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const sku = String(req.body?.sku || '').trim().toUpperCase();
    if (!name || !sku) return fail(res, 400, 'Product name and SKU are required.');
    if (db.products.some((p) => String(p.sku || '').toUpperCase() === sku)) {
      return fail(res, 400, `Product SKU "${sku}" already exists.`);
    }
    const id = crypto.randomUUID();
    const enriched = enrichProductRelations({
      id,
      code: req.body.code || `PRD-${db.products.length + 1}`,
      sku,
      name,
      purchasePrice: Number(req.body.purchasePrice || 0),
      salePrice: Number(req.body.salePrice || 0),
      standardCost: Number(req.body.standardCost ?? req.body.purchasePrice ?? 0),
      minStock: Number(req.body.minStock || 5),
      maxStock: Number(req.body.maxStock || 500),
      reorderPoint: Number(req.body.reorderPoint || 10),
      quantity: Number(req.body.currentStock ?? req.body.quantity ?? 0),
      lowStockThreshold: Number(req.body.lowStockThreshold ?? 5),
      publishStatus: 'publish',
      manageStock: true,
      soldIndividually: false,
      isActive: true,
      createdAt: new Date().toISOString(),
      variants: [],
    });
    db.products.unshift(enriched);
    syncProductToBranchPricing(enriched);
    return ok(res, id, 'Product created successfully.');
  });
  router.put('/products/:id', (req, res) => {
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx < 0) return fail(res, 404, 'Product not found.');
    const enriched = enrichProductRelations({
      ...db.products[idx],
      ...req.body,
      id: req.params.id,
      quantity: req.body.quantity ?? req.body.currentStock ?? db.products[idx].quantity,
    });
    db.products[idx] = enriched;
    syncProductToBranchPricing(enriched);
    return ok(res, true, 'Product updated successfully.');
  });
  router.delete('/products/:id', (req, res) => {
    const exists = db.products.some((p) => p.id === req.params.id);
    if (!exists) return fail(res, 404, 'Product not found.');
    db.products = db.products.filter((p) => p.id !== req.params.id);
    db.productSerials = db.productSerials.filter((s) => s.productId !== req.params.id);
    Object.keys(db.branchPricing).forEach((branchId) => {
      db.branchPricing[branchId] = db.branchPricing[branchId].filter((bp) => bp.productId !== req.params.id);
    });
    return ok(res, true, 'Product deleted successfully.');
  });

  router.get('/masters/categories', (_req, res) => ok(res, db.categories));
  router.get('/masters/uom', (_req, res) => ok(res, db.units));

  router.get('/catalog/brands', (_req, res) => ok(res, db.brands));
  router.post('/catalog/brands', (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name) return fail(res, 400, 'Brand name is required.');
    const id = crypto.randomUUID();
    db.brands.unshift({
      id,
      name,
      code: req.body?.code ? String(req.body.code).trim().toUpperCase() : undefined,
      slug: req.body?.slug || slugify(name),
      logoUrl: req.body?.logoUrl || undefined,
      isActive: true,
      createdAt: new Date().toISOString(),
    });
    return ok(res, id, 'Product brand created successfully.');
  });
  router.get('/catalog/attributes', (_req, res) => ok(res, db.attributes));
  router.post('/catalog/attributes', (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name) return fail(res, 400, 'Attribute name is required.');
    const id = crypto.randomUUID();
    db.attributes.unshift({
      id,
      name,
      code: req.body?.code ? String(req.body.code).trim().toUpperCase() : name.slice(0, 4).toUpperCase(),
      isActive: true,
      values: [],
      createdAt: new Date().toISOString(),
    });
    return ok(res, id, 'Attribute defined successfully.');
  });
  router.post('/catalog/attributes/:id/values', (req, res) => {
    const attr = db.attributes.find((a) => a.id === req.params.id);
    if (!attr) return fail(res, 404, 'Attribute not found.');
    const value = String(req.body?.value || '').trim();
    if (!value) return fail(res, 400, 'Attribute value is required.');
    const id = crypto.randomUUID();
    attr.values = attr.values || [];
    attr.values.push({ id, attributeId: attr.id, value, hexColor: req.body?.hexColor || '', isActive: true });
    return ok(res, id, 'Attribute value added successfully.');
  });
  router.get('/catalog/groups', (_req, res) => ok(res, db.productGroups));
  router.post('/catalog/groups', (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name) return fail(res, 400, 'Product group name is required.');
    const id = crypto.randomUUID();
    db.productGroups.unshift({
      id,
      name,
      code: req.body?.code ? String(req.body.code).trim().toUpperCase() : `GRP-${db.productGroups.length + 1}`,
      slug: req.body?.slug || slugify(name),
      description: req.body?.description || '',
      isActive: true,
      createdAt: new Date().toISOString(),
    });
    return ok(res, id, 'Product group created successfully.');
  });
  router.get('/catalog/tax-rates', (_req, res) => ok(res, db.taxRates));
  router.post('/catalog/tax-rates', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const rate = Number(req.body?.rate ?? 0);
    if (!name) return fail(res, 400, 'Tax rate name is required.');
    if (Number.isNaN(rate) || rate < 0) return fail(res, 400, 'Tax rate must be non-negative.');
    const id = crypto.randomUUID();
    db.taxRates.unshift({
      id,
      name,
      rate,
      taxType: req.body?.taxType || 'percentage',
      isInclusive: Boolean(req.body?.isInclusive),
      isActive: true,
      createdAt: new Date().toISOString(),
    });
    return ok(res, id, 'Tax rate registered successfully.');
  });
  router.get('/catalog/products/:productId/variants', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.productId);
    if (!p) return fail(res, 404, 'Product not found.');
    return ok(res, p.variants || []);
  });
  router.post('/catalog/products/:productId/variants', (req, res) => {
    const p = db.products.find((x) => x.id === req.params.productId);
    if (!p) return fail(res, 404, 'Product not found.');
    const variantName = String(req.body?.variantName || '').trim();
    if (!variantName) return fail(res, 400, 'Variant name is required.');
    const sku = String(req.body?.sku || `${p.sku}-V${(p.variants?.length || 0) + 1}`)
      .trim()
      .toUpperCase();
    const variant = {
      id: crypto.randomUUID(),
      productId: p.id,
      variantName,
      sku,
      barcode: String(req.body?.barcode || '').trim(),
      price: Number(req.body?.price ?? p.salePrice ?? 0),
      costPrice: Number(req.body?.costPrice ?? p.purchasePrice ?? 0),
      currentStock: Number(req.body?.currentStock ?? 0),
      isActive: true,
    };
    p.variants = [...(p.variants || []), variant];
    syncProductToBranchPricing(p);
    return ok(res, variant.id, 'Product variant created successfully.');
  });

  // =========================================================================
  // PURCHASING & PROCUREMENT (P2P)
  // =========================================================================
  const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;
  const dateOnlyStr = (d: any) => (d ? String(d).slice(0, 10) : new Date().toISOString().slice(0, 10));
  const inDateWindow = (val: any, fromDate?: any, toDate?: any) => {
    const f = String(fromDate || '').trim();
    const t = String(toDate || '').trim();
    if (!f && !t) return true;
    const d = dateOnlyStr(val);
    if (f && d < f.slice(0, 10)) return false;
    if (t && d > t.slice(0, 10)) return false;
    return true;
  };

  class HttpValidationError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  }

  const runPurchasingTransaction = <T>(fn: () => T): T => {
    const snap = {
      suppliers: structuredClone(db.suppliers),
      products: structuredClone(db.products),
      productSerials: structuredClone(db.productSerials),
      stockBalances: structuredClone(db.stockBalances),
      purchaseOrders: structuredClone(db.purchaseOrders),
      grns: structuredClone(db.grns),
      purchases: structuredClone(db.purchases),
      purchasePayments: structuredClone(db.purchasePayments),
      purchaseReturns: structuredClone(db.purchaseReturns),
      threeWayMatches: structuredClone(db.threeWayMatches),
      comparativeStatements: structuredClone(db.comparativeStatements),
      approvalsPending: structuredClone(db.approvalsPending),
      approvalsHistory: structuredClone(db.approvalsHistory),
      purchaseAuditLogs: structuredClone(db.purchaseAuditLogs),
    };
    try {
      return fn();
    } catch (err) {
      db.suppliers = snap.suppliers;
      db.products = snap.products;
      db.productSerials = snap.productSerials;
      db.stockBalances = snap.stockBalances;
      db.purchaseOrders = snap.purchaseOrders;
      db.grns = snap.grns;
      db.purchases = snap.purchases;
      db.purchasePayments = snap.purchasePayments;
      db.purchaseReturns = snap.purchaseReturns;
      db.threeWayMatches = snap.threeWayMatches;
      db.comparativeStatements = snap.comparativeStatements;
      db.approvalsPending = snap.approvalsPending;
      db.approvalsHistory = snap.approvalsHistory;
      db.purchaseAuditLogs = snap.purchaseAuditLogs;
      throw err;
    }
  };

  const addAuditLog = (entityType: string, entityId: string, documentNumber: string, action: string, details: string, performedByName = 'Tariqul Islam') => {
    db.purchaseAuditLogs.unshift({
      id: crypto.randomUUID(),
      entityType,
      entityId,
      documentNumber,
      action,
      performedByName,
      details,
      createdAt: new Date().toISOString(),
    });
  };

  const syncSupplierOutstanding = (supplierId: string, delta: number) => {
    const sup = db.suppliers.find((s: any) => s.id === supplierId);
    if (!sup) return;
    const next = Math.max(0, round2(Number(sup.outstandingBalance ?? sup.balance ?? 0) + delta));
    sup.outstandingBalance = next;
    (sup as any).balance = next;
  };

  const adjustWarehouseStock = (productId: string, warehouseId: string, deltaQty: number) => {
    if (!productId || !deltaQty) return;
    const prod = db.products.find((p: any) => p.id === productId);
    const wh = db.warehouses.find((w: any) => w.id === warehouseId) || db.warehouses[0];
    const targetWhId = wh?.id || WAREHOUSE_1_ID;

    let sb = db.stockBalances.find((s: any) => s.productId === productId && s.warehouseId === targetWhId);
    if (deltaQty < 0 && sb && Number(sb.quantityOnHand || 0) + deltaQty < 0) {
      throw new HttpValidationError(400, `Insufficient stock in ${wh?.name || 'warehouse'} for ${prod?.name || productId}. Available: ${sb.quantityOnHand}, requested reduction: ${Math.abs(deltaQty)}.`);
    }
    if (!sb) {
      if (deltaQty < 0) {
        if (prod && Number(prod.quantity || 0) + deltaQty < 0) {
          throw new HttpValidationError(400, `Insufficient global stock for ${prod.name}. Available: ${prod.quantity}.`);
        }
      }
      sb = {
        id: crypto.randomUUID(),
        productId,
        productCode: prod?.code || '',
        sku: prod?.sku || '',
        productName: prod?.name || 'Product',
        warehouseId: targetWhId,
        warehouseName: wh?.name || 'Central Dhaka Main Warehouse',
        quantityOnHand: 0,
        unitOfMeasure: prod?.unitSymbol || 'Pcs',
        safetyStock: prod?.minStock || 5,
      };
      db.stockBalances.push(sb);
    }
    sb.quantityOnHand = Math.max(0, round2(Number(sb.quantityOnHand || 0) + deltaQty));
    if (prod) {
      prod.quantity = Math.max(0, round2(Number(prod.quantity || 0) + deltaQty));
      (prod as any).stockQuantity = prod.quantity;
    }
  };

  const registerSerialBatch = (productId: string, warehouseId: string, serialNumbers: string[] | undefined, sourceRef: string) => {
    if (!Array.isArray(serialNumbers) || serialNumbers.length === 0) return;
    const seenBatch = new Set<string>();
    for (const rawSn of serialNumbers) {
      const sn = String(rawSn || '').trim();
      if (!sn) continue;
      if (seenBatch.has(sn.toLowerCase())) {
        throw new HttpValidationError(400, `Duplicate serial number '${sn}' within submission.`);
      }
      seenBatch.add(sn.toLowerCase());
      const existing = db.productSerials.find((s: any) => String(s.serialNumber || '').toLowerCase() === sn.toLowerCase() && s.status !== 'Returned');
      if (existing) {
        throw new HttpValidationError(400, `Serial number '${sn}' already exists in inventory.`);
      }
      db.productSerials.unshift({
        id: crypto.randomUUID(),
        productId,
        serialNumber: sn,
        warehouseId: warehouseId || WAREHOUSE_1_ID,
        status: 'InStock',
        notes: `Received via ${sourceRef}`,
        createdAt: new Date().toISOString(),
      });
    }
  };

  const getWorkflowConfig = (transactionType: string, amount: number) => {
    const matchingWorkflows = (db.workflows || []).filter(
      (w: any) =>
        w.isActive &&
        (w.transactionType === transactionType || w.documentType === transactionType)
    );
    const wf = matchingWorkflows.find(
      (w: any) =>
        amount >= Number(w.minAmount ?? w.thresholdAmount ?? 0) &&
        amount <= Number(w.maxAmount ?? Number.MAX_SAFE_INTEGER)
    ) || matchingWorkflows[0];

    const steps = wf?.steps || [];
    if (steps.length === 0) {
      return {
        totalSteps: 1,
        firstRole: 'PurchaseManager',
        steps: [
          {
            id: crypto.randomUUID(),
            stepNumber: 1,
            approverRole: 'PurchaseManager',
            timeoutHours: 24,
            isMandatory: true,
          },
        ],
      };
    }
    return {
      totalSteps: Math.max(1, steps.length),
      firstRole: steps[0]?.approverRole || 'PurchaseManager',
      steps,
    };
  };

  const upsertPendingApproval = (docType: string, docId: string, docNumber: string, title: string, requestedBy: string, amount: number) => {
    const existing = db.approvalsPending.find((a: any) => a.documentId === docId && a.documentType === docType);
    if (existing) {
      existing.title = title;
      existing.amount = amount;
      return;
    }
    db.approvalsPending.unshift({
      id: crypto.randomUUID(),
      documentType: docType,
      documentId: docId,
      documentNumber: docNumber,
      title,
      requestedBy,
      amount,
      submittedAt: new Date().toISOString(),
      status: 'Pending',
    });
  };

  const resolveApprovalDecision = (docType: string, docId: string, docNumber: string, action: 'Approved' | 'Rejected', comments: string) => {
    db.approvalsPending = db.approvalsPending.filter((a: any) => !(a.documentId === docId && a.documentType === docType));
    db.approvalsHistory.unshift({
      id: crypto.randomUUID(),
      documentType: docType,
      documentId: docId,
      documentNumber: docNumber,
      action,
      actionByName: 'Tariqul Islam',
      actionAt: new Date().toISOString(),
      comments,
    });
  };

  const syncPoTotals = (po: any) => {
    const lines = po.lines || po.items || [];
    const totalOrdered = lines.reduce((s: number, l: any) => s + Number(l.quantity ?? l.orderedQuantity ?? 0), 0);
    const totalReceived = lines.reduce((s: number, l: any) => s + Number(l.receivedQuantity ?? 0), 0);
    lines.forEach((l: any) => {
      const q = Number(l.quantity ?? l.orderedQuantity ?? 0);
      const r = Number(l.receivedQuantity ?? 0);
      l.quantity = q;
      l.orderedQuantity = q;
      l.receivedQuantity = r;
      l.remainingQuantity = Math.max(0, q - r);
    });
    po.lines = lines;
    po.items = lines;
    po.itemsCount = lines.length;
    po.totalOrderedQty = totalOrdered;
    po.totalReceivedQty = totalReceived;
    po.poQty = totalOrdered;
    po.grnQty = totalReceived;
  };

  const mapSupplier = (s: any) => ({
    tenantId: TENANT_ID,
    companyId: COMPANY_ID,
    creditDays: 30,
    ...s,
    outstandingBalance: Number(s.outstandingBalance ?? s.balance ?? 0),
    balance: Number(s.outstandingBalance ?? s.balance ?? 0),
  });

  // --- SUPPLIERS ---
  const listSuppliersHandler = (req: Request, res: Response) => {
    const q = String(req.query.search || '').trim().toLowerCase();
    const list = db.suppliers
      .filter((s: any) => !s.isDeleted)
      .filter((s: any) =>
        !q ||
        [s.code, s.name, s.email, s.phone, s.taxNumber, s.contactPerson].some((v) =>
          String(v || '').toLowerCase().includes(q)
        )
      )
      .map(mapSupplier);
    return ok(res, list);
  };
  router.get('/suppliers', listSuppliersHandler);
  router.get('/purchasing/suppliers', listSuppliersHandler);

  router.get('/purchasing/suppliers/evaluations', (_req, res) => ok(res, db.supplierEvaluations));
  router.post('/purchasing/suppliers/evaluations', (req, res) => {
    const supplier = db.suppliers.find((s: any) => s.id === req.body?.supplierId);
    if (!supplier) return fail(res, 400, 'Valid supplierId is required for evaluation.');
    const qScore = Math.max(0, Math.min(100, Number(req.body?.qualityScore ?? 90)));
    const dScore = Math.max(0, Math.min(100, Number(req.body?.deliveryScore ?? 90)));
    const pScore = Math.max(0, Math.min(100, Number(req.body?.pricingScore ?? 90)));
    const cScore = Math.max(0, Math.min(100, Number(req.body?.complianceScore ?? 90)));
    const avgPct = (qScore + dScore + pScore + cScore) / 4;
    const rating = round2((avgPct / 100) * 5);
    const id = crypto.randomUUID();
    const item = {
      id,
      tenantId: TENANT_ID,
      companyId: COMPANY_ID,
      supplierId: supplier.id,
      supplierName: supplier.name,
      supplierCode: supplier.code,
      evaluationPeriod: req.body?.evaluationPeriod || 'Q4 2026',
      qualityScore: qScore,
      deliveryScore: dScore,
      pricingScore: pScore,
      complianceScore: cScore,
      overallRating: rating,
      status: 'Approved',
      evaluatorName: req.body?.evaluatorName || 'Tariqul Islam',
      remarks: req.body?.remarks || '',
      createdAt: new Date().toISOString(),
    };
    db.supplierEvaluations.unshift(item);
    supplier.rating = rating;
    addAuditLog('SupplierEvaluation', id, supplier.code, 'Create', `Evaluated ${supplier.name}: ${rating}/5`);
    return ok(res, id, 'Supplier evaluation saved.');
  });

  router.post('/suppliers', (req, res) => {
    const code = String(req.body?.code || '').trim();
    const name = String(req.body?.name || '').trim();
    if (!code || !name) return fail(res, 400, 'Supplier code and name are required.');
    const dup = db.suppliers.find(
      (s: any) => !s.isDeleted && (String(s.code).toLowerCase() === code.toLowerCase() || String(s.name).toLowerCase() === name.toLowerCase())
    );
    if (dup) return fail(res, 400, `Supplier with code '${code}' or name '${name}' already exists.`);
    const id = crypto.randomUUID();
    const record = {
      id,
      tenantId: TENANT_ID,
      companyId: req.body?.companyId || COMPANY_ID,
      code,
      name,
      contactPerson: req.body?.contactPerson || '',
      email: req.body?.email || '',
      phone: req.body?.phone || '',
      address: req.body?.address || '',
      city: req.body?.city || '',
      taxNumber: req.body?.taxNumber || '',
      paymentTerms: req.body?.paymentTerms || 'Net 30',
      creditLimit: Math.max(0, Number(req.body?.creditLimit || 0)),
      creditDays: Math.max(0, Number(req.body?.creditDays || 30)),
      outstandingBalance: 0,
      balance: 0,
      rating: 4.5,
      isActive: req.body?.isActive !== false,
      createdAt: new Date().toISOString(),
    };
    db.suppliers.unshift(record);
    return ok(res, id, 'Supplier created successfully.');
  });

  router.get('/suppliers/:id', (req, res) => {
    const s = db.suppliers.find((x: any) => x.id === req.params.id && !x.isDeleted);
    if (!s) return fail(res, 404, 'Supplier not found.');
    return ok(res, mapSupplier(s));
  });
  router.get('/purchasing/suppliers/:id', (req, res) => {
    const s = db.suppliers.find((x: any) => x.id === req.params.id && !x.isDeleted);
    if (!s) return fail(res, 404, 'Supplier not found.');
    return ok(res, mapSupplier(s));
  });

  router.put('/suppliers/:id', (req, res) => {
    const idx = db.suppliers.findIndex((s: any) => s.id === req.params.id && !s.isDeleted);
    if (idx < 0) return fail(res, 404, 'Supplier not found.');
    const nextName = String(req.body?.name ?? db.suppliers[idx].name).trim();
    if (!nextName) return fail(res, 400, 'Supplier name cannot be empty.');
    db.suppliers[idx] = {
      ...db.suppliers[idx],
      ...req.body,
      name: nextName,
      outstandingBalance: Number(db.suppliers[idx].outstandingBalance ?? 0),
      balance: Number(db.suppliers[idx].outstandingBalance ?? 0),
    };
    return ok(res, true, 'Supplier updated successfully.');
  });

  router.delete('/suppliers/:id', (req, res) => {
    const idx = db.suppliers.findIndex((s: any) => s.id === req.params.id);
    if (idx < 0) return fail(res, 404, 'Supplier not found.');
    const bal = Number(db.suppliers[idx].outstandingBalance ?? db.suppliers[idx].balance ?? 0);
    if (bal > 0) {
      return fail(res, 400, `Cannot delete supplier with outstanding payable balance of ৳${bal.toLocaleString()}.`);
    }
    db.suppliers.splice(idx, 1);
    return ok(res, true, 'Supplier deleted successfully.');
  });

  // --- PURCHASE REQUISITIONS ---
  const buildRequisitionItems = (reqId: string, rawItems: any[]) =>
    (rawItems || []).map((it: any) => {
      const prod = db.products.find((p: any) => p.id === it.productId);
      const unit = db.units.find((u: any) => u.id === it.unitId);
      const qty = Number(it.quantity || 0);
      const estPrice = Number(it.estimatedPrice ?? it.estimatedUnitPrice ?? prod?.purchasePrice ?? 0);
      const lineTotal = round2(qty * estPrice);
      return {
        id: it.id || crypto.randomUUID(),
        requisitionId: reqId,
        productId: it.productId || prod?.id || '',
        productVariantId: it.productVariantId,
        variantName: it.variantName,
        productName: it.productName || prod?.name || 'Product Item',
        productCode: it.productCode || prod?.code || '',
        sku: it.sku || prod?.sku || '',
        quantity: qty,
        unitId: it.unitId || prod?.unitId || UNIT_PCS_ID,
        unitName: it.unitName || unit?.name || prod?.unitName || 'Pcs',
        uom: it.uom || unit?.symbol || prod?.unitSymbol || 'PCS',
        estimatedPrice: estPrice,
        estimatedUnitPrice: estPrice,
        totalEstimated: lineTotal,
        estimatedTotal: lineTotal,
        note: it.note || '',
      };
    });

  const filterRequisitions = (req: Request) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const priority = String(req.query.priority || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toLowerCase();
    const departmentId = String(req.query.departmentId || '').trim();
    const warehouseId = String(req.query.warehouseId || '').trim();
    const branchId = String(req.query.branchId || '').trim();
    return db.purchaseRequisitions.filter((r: any) => {
      if (r.isDeleted) return false;
      if (!inDateWindow(r.requisitionDate || r.createdAt, req.query.fromDate, req.query.toDate)) return false;
      if (priority && priority !== 'all' && String(r.priority || '').toLowerCase() !== priority) return false;
      if (status && status !== 'all' && String(r.status || '').toLowerCase() !== status) return false;
      if (departmentId && r.departmentId !== departmentId) return false;
      if (warehouseId && r.warehouseId !== warehouseId) return false;
      if (branchId && r.branchId !== branchId) return false;
      if (search) {
        const hay = `${r.requisitionNo} ${r.requisitionNumber} ${r.departmentName || r.department} ${r.requesterName || ''} ${r.office || ''} ${r.note || r.purpose || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });
  };

  router.get('/purchasing/requisitions/dropdown', (_req, res) =>
    ok(
      res,
      db.purchaseRequisitions
        .filter((r: any) => !r.isDeleted)
        .map((r: any) => ({
          id: r.id,
          requisitionNo: r.requisitionNo || r.requisitionNumber,
          requisitionNumber: r.requisitionNo || r.requisitionNumber,
          department: r.departmentName || r.department || 'General',
          requiredDate: r.requiredDate || r.requiredByDate,
          totalEstimated: Number(r.totalEstimated ?? r.estimatedTotal ?? 0),
          office: r.office,
          status: r.status,
        }))
    )
  );

  router.get('/purchasing/requisitions/import-template', (_req, res) => {
    const buf = exportRowsToBuffer(
      [
        { key: 'RequisitionNo', label: 'RequisitionNo' },
        { key: 'Department', label: 'Department' },
        { key: 'ProductCodeOrName', label: 'ProductCodeOrName' },
        { key: 'Quantity', label: 'Quantity' },
        { key: 'EstimatedUnitPrice', label: 'EstimatedUnitPrice' },
        { key: 'Priority', label: 'Priority' },
        { key: 'Notes', label: 'Notes' },
      ],
      [
        {
          RequisitionNo: 'PR-IMPORT-001',
          Department: 'IT & Infrastructure',
          ProductCodeOrName: 'SKU-DELL-5520',
          Quantity: 5,
          EstimatedUnitPrice: 112000,
          Priority: 'High',
          Notes: 'Quarterly developer laptop replacement',
        },
      ],
      'Requisition_Template',
      'xlsx'
    );
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="purchase_requisitions_import_template.xlsx"');
    return res.send(buf);
  });

  router.get('/purchasing/requisitions/export', (req, res) => {
    const format = String(req.query.format || 'xlsx').toLowerCase() === 'csv' ? 'csv' : 'xlsx';
    const list = filterRequisitions(req);
    const buf = exportRowsToBuffer(
      [
        { key: 'requisitionNo', label: 'Requisition No' },
        { key: 'requisitionDate', label: 'Date' },
        { key: 'departmentName', label: 'Department' },
        { key: 'warehouseName', label: 'Warehouse' },
        { key: 'requesterName', label: 'Requester' },
        { key: 'priority', label: 'Priority' },
        { key: 'totalQty', label: 'Total Qty' },
        { key: 'totalEstimated', label: 'Estimated Total (BDT)' },
        { key: 'status', label: 'Status' },
      ],
      list,
      'Purchase_Requisitions',
      format
    );
    res.setHeader('Content-Type', format === 'csv' ? 'text/csv; charset=utf-8' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="purchase_requisitions.${format}"`);
    return res.send(buf);
  });

  const importRequisitionRows = (rows: any[]) => {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new HttpValidationError(400, 'No requisition rows found to import.');
    }
    const groups = new Map<string, any[]>();
    rows.forEach((raw, idx) => {
      const reqNo = String(raw.RequisitionNo || raw.requisitionNo || `PR-IMP-${Date.now().toString().slice(-4)}-${idx + 1}`).trim();
      if (!groups.has(reqNo)) groups.set(reqNo, []);
      groups.get(reqNo)!.push(raw);
    });

    const createdIds: string[] = [];
    groups.forEach((groupRows, reqNo) => {
      const id = crypto.randomUUID();
      const first = groupRows[0];
      const deptName = String(first.Department || first.department || 'General Operations').trim();
      const items = groupRows.map((row) => {
        const query = String(row.ProductCodeOrName || row.productCodeOrName || row.ProductName || '').trim().toLowerCase();
        const prod = db.products.find(
          (p: any) =>
            p.code?.toLowerCase() === query ||
            p.sku?.toLowerCase() === query ||
            p.name?.toLowerCase() === query ||
            p.name?.toLowerCase().includes(query)
        );
        const qty = Math.max(1, Number(row.Quantity ?? row.quantity ?? 1));
        const price = Math.max(0, Number(row.EstimatedUnitPrice ?? row.estimatedPrice ?? prod?.purchasePrice ?? 0));
        return {
          productId: prod?.id || db.products[0]?.id || '',
          productName: prod?.name || String(row.ProductCodeOrName || 'Imported Item'),
          productCode: prod?.code || 'IMP-ITEM',
          sku: prod?.sku || 'IMP-SKU',
          quantity: qty,
          estimatedPrice: price,
          note: String(row.Notes || row.notes || ''),
        };
      });
      const builtItems = buildRequisitionItems(id, items);
      const totalEstimated = round2(builtItems.reduce((s, i) => s + i.totalEstimated, 0));
      const totalQty = builtItems.reduce((s, i) => s + i.quantity, 0);
      const wf = getWorkflowConfig('PurchaseRequisition', totalEstimated);
      const pr = {
        id,
        tenantId: TENANT_ID,
        companyId: COMPANY_ID,
        branchId: HQ_BRANCH_ID,
        branchName: 'Dhaka Corporate HQ & Showroom',
        departmentId: 'dep-it',
        departmentName: deptName,
        department: deptName,
        warehouseId: WAREHOUSE_1_ID,
        warehouseName: 'Central Dhaka Main Warehouse',
        requisitionNumber: reqNo,
        requisitionNo: reqNo,
        requisitionDate: dateOnlyStr(new Date()),
        requiredDate: dateOnlyStr(new Date(Date.now() + 7 * 86400000)),
        requiredByDate: dateOnlyStr(new Date(Date.now() + 7 * 86400000)),
        requestedBy: 'usr-admin',
        requesterName: 'Tariqul Islam',
        requestedByName: 'Tariqul Islam',
        priority: String(first.Priority || first.priority || 'Medium'),
        referenceNumber: 'BULK-IMPORT',
        status: 'Pending',
        approvalStatus: 'Pending',
        currentApprovalStep: 1,
        totalApprovalSteps: wf.totalSteps,
        currentApproverRole: wf.firstRole,
        totalEstimated,
        estimatedTotal: totalEstimated,
        totalQty,
        note: String(first.Notes || first.notes || 'Imported via Bulk Upload'),
        purpose: String(first.Notes || first.notes || 'Imported via Bulk Upload'),
        office: 'Dhaka Corporate HQ & Showroom',
        itemsCount: builtItems.length,
        isDeleted: false,
        createdAt: new Date().toISOString(),
        items: builtItems,
      };
      db.purchaseRequisitions.unshift(pr);
      upsertPendingApproval('PurchaseRequisition', id, reqNo, pr.note, pr.requesterName, totalEstimated);
      addAuditLog('PurchaseRequisition', id, reqNo, 'Create', `Imported PR ${reqNo} (${totalQty} units)`);
      createdIds.push(id);
    });
    return createdIds;
  };

  router.post('/purchasing/requisitions/import', (req, res) => {
    try {
      const rows = req.body?.flatItems || req.body?.requisitions || [];
      const createdIds = runPurchasingTransaction(() => importRequisitionRows(rows));
      return ok(res, { importedCount: createdIds.length, ids: createdIds }, `Successfully imported ${createdIds.length} requisition(s).`);
    } catch (err: any) {
      return fail(res, err?.status || 400, err?.message || 'Failed to import requisitions.');
    }
  });

  router.post('/purchasing/requisitions/import-excel', uploadSpreadsheet.single('file'), (req, res) => {
    try {
      if (!req.file) return fail(res, 400, 'Please upload a valid .xlsx, .xls, or .csv file.');
      const wb = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = wb.SheetNames[0];
      if (!sheetName) return fail(res, 400, 'Uploaded workbook contains no sheets.');
      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(wb.Sheets[sheetName]);
      const createdIds = runPurchasingTransaction(() => importRequisitionRows(rows));
      return ok(res, { importedCount: createdIds.length, ids: createdIds }, `Successfully imported ${createdIds.length} requisition(s) from Excel.`);
    } catch (err: any) {
      return fail(res, err?.status || 400, err?.message || 'Failed to parse Excel file.');
    }
  });

  router.get('/purchasing/requisitions', (req, res) => {
    const filtered = filterRequisitions(req);
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.max(1, Math.min(200, Number(req.query.pageSize || req.query.limit || 25)));
    const totalCount = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const items = filtered.slice((page - 1) * pageSize, page * pageSize);

    const allActive = db.purchaseRequisitions.filter((r: any) => !r.isDeleted);
    return ok(res, {
      items,
      totalCount,
      page,
      pageSize,
      totalPages,
      kpi: {
        totalRequisitions: allActive.length,
        totalEstimated: round2(allActive.reduce((s: number, r: any) => s + Number(r.totalEstimated ?? r.estimatedTotal ?? 0), 0)),
        urgentCount: allActive.filter((r: any) => String(r.priority).toLowerCase() === 'urgent').length,
        highCount: allActive.filter((r: any) => String(r.priority).toLowerCase() === 'high').length,
        pendingCount: allActive.filter((r: any) => ['Pending', 'PendingApproval', 'UnderReview'].includes(r.status)).length,
        approvedCount: allActive.filter((r: any) => r.status === 'Approved').length,
      },
    });
  });

  router.get('/purchasing/requisitions/:id/print', (req, res) => {
    const pr = db.purchaseRequisitions.find((r: any) => r.id === req.params.id && !r.isDeleted);
    if (!pr) return fail(res, 404, 'Purchase requisition not found.');
    return ok(res, { voucherTitle: 'PURCHASE REQUISITION VOUCHER', ...pr });
  });

  router.get('/purchasing/requisitions/:id', (req, res) => {
    const pr = db.purchaseRequisitions.find((r: any) => r.id === req.params.id && !r.isDeleted);
    if (!pr) return fail(res, 404, 'Purchase requisition not found.');
    return ok(res, pr);
  });

  router.post('/purchasing/requisitions', (req, res) => {
    const rawItems = req.body?.items || [];
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return fail(res, 400, 'At least one requisition line item is required.');
    }
    for (const it of rawItems) {
      if (Number(it.quantity || 0) <= 0) return fail(res, 400, 'Item quantity must be greater than zero.');
      if (Number(it.estimatedPrice ?? 0) < 0) return fail(res, 400, 'Estimated price cannot be negative.');
    }
    const id = crypto.randomUUID();
    const num = String(req.body?.requisitionNo || '').trim() || `PR-2026-${String(db.purchaseRequisitions.length + 1).padStart(4, '0')}`;
    const items = buildRequisitionItems(id, rawItems);
    const totalQty = items.reduce((s, i) => s + i.quantity, 0);
    const totalEstimated = round2(items.reduce((s, i) => s + i.totalEstimated, 0));
    const branch = db.branches.find((b: any) => b.id === req.body?.branchId) || db.branches[0];
    const wh = db.warehouses.find((w: any) => w.id === req.body?.warehouseId) || db.warehouses[0];
    const dept = db.departments.find((d: any) => d.id === req.body?.departmentId);
    const deptName = dept?.name || req.body?.department || req.body?.departmentName || 'General Operations';
    const wf = getWorkflowConfig('PurchaseRequisition', totalEstimated);
    const initStatus = req.body?.status === 'Draft' ? 'Draft' : 'Pending';

    const record = {
      id,
      tenantId: TENANT_ID,
      companyId: req.body?.companyId || COMPANY_ID,
      branchId: branch?.id || HQ_BRANCH_ID,
      branchName: branch?.name || 'Dhaka Corporate HQ & Showroom',
      departmentId: req.body?.departmentId || dept?.id || 'dep-it',
      departmentName: deptName,
      department: deptName,
      warehouseId: wh?.id || WAREHOUSE_1_ID,
      warehouseName: wh?.name || 'Central Dhaka Main Warehouse',
      requisitionNumber: num,
      requisitionNo: num,
      requisitionDate: dateOnlyStr(req.body?.requisitionDate),
      requiredDate: dateOnlyStr(req.body?.requiredDate || new Date(Date.now() + 7 * 86400000)),
      requiredByDate: dateOnlyStr(req.body?.requiredDate || new Date(Date.now() + 7 * 86400000)),
      requestedBy: 'usr-admin',
      requesterName: req.body?.requesterName || 'Tariqul Islam',
      requestedByName: req.body?.requesterName || 'Tariqul Islam',
      priority: req.body?.priority || 'Medium',
      referenceNumber: req.body?.referenceNumber || '',
      status: initStatus,
      approvalStatus: initStatus,
      currentApprovalStep: 1,
      totalApprovalSteps: wf.totalSteps,
      currentApproverRole: wf.firstRole,
      totalEstimated,
      estimatedTotal: totalEstimated,
      totalQty,
      note: req.body?.note || '',
      purpose: req.body?.note || '',
      office: branch?.name || 'Dhaka Corporate HQ & Showroom',
      itemsCount: items.length,
      isDeleted: false,
      createdAt: new Date().toISOString(),
      items,
    };
    db.purchaseRequisitions.unshift(record);
    if (initStatus !== 'Draft') {
      upsertPendingApproval('PurchaseRequisition', id, num, record.note || `PR ${num}`, record.requesterName, totalEstimated);
    }
    addAuditLog('PurchaseRequisition', id, num, 'Create', `Created PR ${num} (৳${totalEstimated.toLocaleString()})`);
    return ok(res, id, 'Requisition created successfully.');
  });

  router.put('/purchasing/requisitions/:id', (req, res) => {
    const idx = db.purchaseRequisitions.findIndex((r: any) => r.id === req.params.id && !r.isDeleted);
    if (idx < 0) return fail(res, 404, 'Purchase requisition not found.');
    const existing = db.purchaseRequisitions[idx];
    const items = req.body?.items ? buildRequisitionItems(existing.id, req.body.items) : existing.items;
    const totalQty = items.reduce((s: number, i: any) => s + Number(i.quantity || 0), 0);
    const totalEstimated = round2(items.reduce((s: number, i: any) => s + Number(i.totalEstimated || 0), 0));
    const branch = db.branches.find((b: any) => b.id === (req.body?.branchId || existing.branchId));
    const wh = db.warehouses.find((w: any) => w.id === (req.body?.warehouseId || existing.warehouseId));
    const dept = db.departments.find((d: any) => d.id === (req.body?.departmentId || existing.departmentId));
    const deptName = dept?.name || req.body?.department || existing.departmentName;

    db.purchaseRequisitions[idx] = {
      ...existing,
      ...req.body,
      branchName: branch?.name || existing.branchName,
      office: branch?.name || existing.office,
      warehouseName: wh?.name || existing.warehouseName,
      departmentName: deptName,
      department: deptName,
      items,
      itemsCount: items.length,
      totalQty,
      totalEstimated,
      estimatedTotal: totalEstimated,
    };
    addAuditLog('PurchaseRequisition', existing.id, existing.requisitionNo, 'Update', `Updated PR ${existing.requisitionNo}`);
    return ok(res, true, 'Purchase requisition updated.');
  });

  router.post('/purchasing/requisitions/:id/approve', (req, res) => {
    const pr: any = db.purchaseRequisitions.find((r: any) => r.id === req.params.id && !r.isDeleted);
    if (!pr) return fail(res, 404, 'Purchase requisition not found.');
    const curStep = Number(pr.currentApprovalStep || 1);
    const totalSteps = Number(pr.totalApprovalSteps || 1);
    const wf = getWorkflowConfig('PurchaseRequisition', Number(pr.totalEstimated || 0));
    if (curStep < totalSteps) {
      pr.currentApprovalStep = curStep + 1;
      pr.status = 'UnderReview';
      pr.approvalStatus = 'UnderReview';
      pr.currentApproverRole = wf.steps[curStep]?.approverRole || 'PurchaseManager';
      addAuditLog('PurchaseRequisition', pr.id, pr.requisitionNo, 'ApproveStep', `Approved step ${curStep}/${totalSteps}`);
      return ok(res, true, `Step ${curStep}/${totalSteps} approved; forwarded to ${pr.currentApproverRole}.`);
    }
    pr.status = 'Approved';
    pr.approvalStatus = 'Approved';
    pr.currentApprovalStep = totalSteps;
    pr.currentApproverRole = 'Completed';
    resolveApprovalDecision('PurchaseRequisition', pr.id, pr.requisitionNo, 'Approved', 'Approved via Requisition Workflow');
    addAuditLog('PurchaseRequisition', pr.id, pr.requisitionNo, 'Approve', `Fully approved PR ${pr.requisitionNo}`);
    return ok(res, true, 'Purchase requisition approved.');
  });

  router.post('/purchasing/requisitions/:id/reject', (req, res) => {
    const pr: any = db.purchaseRequisitions.find((r: any) => r.id === req.params.id && !r.isDeleted);
    if (!pr) return fail(res, 404, 'Purchase requisition not found.');
    const reason = String(req.body?.reason || 'Rejected by approver');
    pr.status = 'Rejected';
    pr.approvalStatus = 'Rejected';
    pr.rejectionReason = reason;
    resolveApprovalDecision('PurchaseRequisition', pr.id, pr.requisitionNo, 'Rejected', reason);
    addAuditLog('PurchaseRequisition', pr.id, pr.requisitionNo, 'Reject', `Rejected PR ${pr.requisitionNo}: ${reason}`);
    return ok(res, true, 'Purchase requisition rejected.');
  });

  router.delete('/purchasing/requisitions/:id', (req, res) => {
    const pr: any = db.purchaseRequisitions.find((r: any) => r.id === req.params.id && !r.isDeleted);
    if (!pr) return fail(res, 404, 'Purchase requisition not found.');
    pr.isDeleted = true;
    pr.deletedAt = new Date().toISOString();
    db.approvalsPending = db.approvalsPending.filter((a: any) => a.documentId !== pr.id);
    addAuditLog('PurchaseRequisition', pr.id, pr.requisitionNo, 'Delete', `Soft-deleted PR ${pr.requisitionNo}`);
    return ok(res, true, 'Requisition deleted.');
  });

  router.delete('/purchasing/requisitions/:id/permanent', (req, res) => {
    const idx = db.purchaseRequisitions.findIndex((r: any) => r.id === req.params.id);
    if (idx < 0) return fail(res, 404, 'Purchase requisition not found.');
    const [removed] = db.purchaseRequisitions.splice(idx, 1);
    db.approvalsPending = db.approvalsPending.filter((a: any) => a.documentId !== removed.id);
    addAuditLog('PurchaseRequisition', removed.id, removed.requisitionNo, 'HardDelete', `Permanently purged PR ${removed.requisitionNo}`);
    return ok(res, true, 'Requisition permanently deleted.');
  });

  // --- RFQs ---
  router.get('/purchasing/rfqs/dropdown', (_req, res) =>
    ok(
      res,
      db.rfqs
        .filter((r: any) => !r.isDeleted)
        .map((r: any) => ({
          id: r.id,
          rfqCode: r.rfqCode,
          office: r.office,
          itemType: r.itemType,
          rfqType: r.rfqType,
          rfqDate: r.rfqDate,
          expectedDate: r.expectedDate,
          itemsCount: r.itemsCount || (r.items || []).length,
        }))
    )
  );

  router.get('/purchasing/rfqs', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const itemType = String(req.query.itemType || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toLowerCase();
    const list = db.rfqs.filter((r: any) => {
      if (r.isDeleted) return false;
      if (!inDateWindow(r.rfqDate || r.createdAt, req.query.fromDate, req.query.toDate)) return false;
      if (itemType && itemType !== 'all' && String(r.itemType || '').toLowerCase() !== itemType) return false;
      if (status && status !== 'all' && String(r.status || '').toLowerCase() !== status) return false;
      if (search && !`${r.rfqCode} ${r.office} ${r.purpose || ''} ${r.requisitionNo || ''}`.toLowerCase().includes(search)) return false;
      return true;
    });
    return ok(res, list);
  });

  router.get('/purchasing/rfqs/:id', (req, res) => {
    const rfq = db.rfqs.find((r: any) => r.id === req.params.id && !r.isDeleted);
    if (!rfq) return fail(res, 404, 'RFQ tender not found.');
    return ok(res, rfq);
  });

  const buildRfqRelations = (rfqId: string, body: any) => {
    const items = (body.items || []).map((it: any) => {
      const prod = db.products.find((p: any) => p.id === it.productId);
      return {
        id: it.id || crypto.randomUUID(),
        rfqId,
        productId: it.productId || prod?.id || '',
        productVariantId: it.productVariantId,
        variantName: it.variantName,
        productName: it.productName || prod?.name || 'Product Item',
        productCode: it.productCode || prod?.code || '',
        sku: it.sku || prod?.sku || '',
        quantity: Number(it.quantity || 1),
        uom: it.uom || prod?.unitSymbol || 'PCS',
        brand: it.brand || prod?.brandName || '',
        specification: it.specification || '',
        description: it.description || '',
      };
    });
    const supplierIds: string[] = Array.isArray(body.supplierIds) ? body.supplierIds : [];
    const suppliers = supplierIds
      .map((sid) => db.suppliers.find((s: any) => s.id === sid))
      .filter(Boolean)
      .map((s: any) => ({
        id: crypto.randomUUID(),
        supplierId: s.id,
        supplierName: s.name,
        email: s.email,
        phone: s.phone,
        address: s.address,
        responseStatus: 'Invited',
      }));
    const pr = body.requisitionId ? db.purchaseRequisitions.find((p: any) => p.id === body.requisitionId) : null;
    const branch = body.branchId ? db.branches.find((b: any) => b.id === body.branchId) : null;
    return { items, suppliers, requisitionNo: pr?.requisitionNo, office: body.office || branch?.name || 'Dhaka Corporate HQ & Showroom' };
  };

  router.post('/purchasing/rfqs', (req, res) => {
    const id = crypto.randomUUID();
    const rfqCode = String(req.body?.rfqCode || '').trim() || `RFQ-2026-${String(db.rfqs.length + 1).padStart(4, '0')}`;
    const rel = buildRfqRelations(id, req.body || {});
    if (rel.items.length === 0) return fail(res, 400, 'At least one item is required for RFQ.');
    const rfq: any = {
      id,
      tenantId: TENANT_ID,
      companyId: req.body?.companyId || COMPANY_ID,
      branchId: req.body?.branchId || HQ_BRANCH_ID,
      rfqCode,
      requisitionId: req.body?.requisitionId,
      requisitionNo: rel.requisitionNo,
      rfqType: req.body?.rfqType || 'Standard',
      rfqDate: dateOnlyStr(req.body?.rfqDate),
      expectedDate: req.body?.expectedDate,
      tenderOpenDateTime: req.body?.tenderOpenDateTime,
      submissionDateTime: req.body?.submissionDateTime,
      urgency: req.body?.urgency || 'Medium',
      currency: req.body?.currency || 'BDT',
      minimumSupplier: Number(req.body?.minimumSupplier || 1),
      shippingAddress: req.body?.shippingAddress || '',
      purpose: req.body?.purpose || '',
      termsAndConditions: req.body?.termsAndConditions || '',
      acceptanceCriteria: req.body?.acceptanceCriteria || '',
      status: 'Published',
      currentApprovalStep: 1,
      totalApprovalSteps: 1,
      office: rel.office,
      itemType: req.body?.itemType || 'Inventory Goods',
      itemsCount: rel.items.length,
      suppliersCount: rel.suppliers.length,
      isDeleted: false,
      createdAt: new Date().toISOString(),
      items: rel.items,
      suppliers: rel.suppliers,
    };
    db.rfqs.unshift(rfq);
    addAuditLog('RFQ', id, rfqCode, 'Create', `Created RFQ ${rfqCode} with ${rel.suppliers.length} invited suppliers`);
    return ok(res, id, 'RFQ created successfully.');
  });

  router.put('/purchasing/rfqs/:id', (req, res) => {
    const idx = db.rfqs.findIndex((r: any) => r.id === req.params.id && !r.isDeleted);
    if (idx < 0) return fail(res, 404, 'RFQ tender not found.');
    const existing = db.rfqs[idx];
    const rel = buildRfqRelations(existing.id, { ...existing, ...req.body });
    db.rfqs[idx] = {
      ...existing,
      ...req.body,
      requisitionNo: rel.requisitionNo || existing.requisitionNo,
      office: rel.office,
      items: req.body?.items ? rel.items : existing.items,
      suppliers: req.body?.supplierIds ? rel.suppliers : existing.suppliers,
      itemsCount: req.body?.items ? rel.items.length : existing.itemsCount,
      suppliersCount: req.body?.supplierIds ? rel.suppliers.length : existing.suppliersCount,
    };
    addAuditLog('RFQ', existing.id, existing.rfqCode, 'Update', `Updated RFQ ${existing.rfqCode}`);
    return ok(res, true, 'RFQ updated successfully.');
  });

  router.post('/purchasing/rfqs/:id/approve', (req, res) => {
    const rfq: any = db.rfqs.find((r: any) => r.id === req.params.id && !r.isDeleted);
    if (!rfq) return fail(res, 404, 'RFQ tender not found.');
    rfq.status = 'Approved';
    addAuditLog('RFQ', rfq.id, rfq.rfqCode, 'Approve', `Approved RFQ ${rfq.rfqCode}`);
    return ok(res, true, 'RFQ approved and published.');
  });

  router.post('/purchasing/rfqs/:id/reject', (req, res) => {
    const rfq: any = db.rfqs.find((r: any) => r.id === req.params.id && !r.isDeleted);
    if (!rfq) return fail(res, 404, 'RFQ tender not found.');
    rfq.status = 'Rejected';
    rfq.rejectionReason = String(req.body?.reason || 'Rejected');
    addAuditLog('RFQ', rfq.id, rfq.rfqCode, 'Reject', `Rejected RFQ ${rfq.rfqCode}: ${rfq.rejectionReason}`);
    return ok(res, true, 'RFQ rejected.');
  });

  router.post('/purchasing/rfqs/:id/close', (req, res) => {
    const rfq: any = db.rfqs.find((r: any) => r.id === req.params.id && !r.isDeleted);
    if (!rfq) return fail(res, 404, 'RFQ tender not found.');
    rfq.status = 'Closed';
    addAuditLog('RFQ', rfq.id, rfq.rfqCode, 'Close', `Closed RFQ ${rfq.rfqCode}`);
    return ok(res, true, 'RFQ closed.');
  });

  router.delete('/purchasing/rfqs/:id', (req, res) => {
    const rfq: any = db.rfqs.find((r: any) => r.id === req.params.id && !r.isDeleted);
    if (!rfq) return fail(res, 404, 'RFQ tender not found.');
    rfq.isDeleted = true;
    rfq.deletedAt = new Date().toISOString();
    addAuditLog('RFQ', rfq.id, rfq.rfqCode, 'Delete', `Deleted RFQ ${rfq.rfqCode}`);
    return ok(res, true, 'RFQ deleted.');
  });

  // --- SUPPLIER QUOTATIONS ---
  const buildQuotationItems = (quotationId: string, rawItems: any[]) =>
    (rawItems || []).map((it: any) => {
      const prod = db.products.find((p: any) => p.id === it.productId);
      const unit = db.units.find((u: any) => u.id === it.unitId);
      const qty = Number(it.quantity || 1);
      const price = Number(it.unitPrice || 0);
      const discRate = Number(it.discountRate || 0);
      const discAmt = Number(it.discountAmount ?? round2((qty * price * discRate) / 100));
      const taxRate = Number(it.taxRate ?? 0);
      const netBase = Math.max(0, qty * price - discAmt);
      const taxAmt = Number(it.taxAmount ?? round2((netBase * taxRate) / 100));
      const total = Number(it.totalPrice ?? round2(netBase + taxAmt));
      return {
        id: it.id || crypto.randomUUID(),
        quotationId,
        productId: it.productId || prod?.id || '',
        productVariantId: it.productVariantId,
        variantName: it.variantName,
        quantity: qty,
        unitPrice: price,
        taxRate,
        taxAmount: taxAmt,
        discountRate: discRate,
        discountAmount: discAmt,
        totalPrice: total,
        remarks: it.remarks || '',
        productName: it.productName || prod?.name || 'Item',
        productCode: it.productCode || prod?.code || '',
        sku: it.sku || prod?.sku || '',
        unitId: it.unitId || prod?.unitId || UNIT_PCS_ID,
        unitName: it.unitName || unit?.name || prod?.unitName || 'Pcs',
      };
    });

  const filterQuotations = (req: Request) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toLowerCase();
    const supplierId = String(req.query.supplierId || '').trim();
    const requisitionId = String(req.query.requisitionId || '').trim();
    const rfqId = String(req.query.rfqId || '').trim();
    return db.supplierQuotations.filter((q: any) => {
      if (q.isDeleted) return false;
      if (!inDateWindow(q.quotationDate || q.createdAt, req.query.fromDate, req.query.toDate)) return false;
      if (status && status !== 'all' && String(q.status || '').toLowerCase() !== status) return false;
      if (supplierId && q.supplierId !== supplierId) return false;
      if (requisitionId && q.requisitionId !== requisitionId) return false;
      if (rfqId && q.rfqId !== rfqId) return false;
      if (search && !`${q.quotationNo || q.quotationNumber} ${q.supplierName} ${q.rfqCode || ''} ${q.requisitionNo || ''}`.toLowerCase().includes(search)) return false;
      return true;
    });
  };

  router.get('/purchasing/quotations/dropdown', (_req, res) =>
    ok(res, db.supplierQuotations.filter((q: any) => !q.isDeleted))
  );

  router.get('/purchasing/quotations/import-template', (_req, res) => {
    const buf = exportRowsToBuffer(
      [
        { key: 'QuotationNo', label: 'QuotationNo' },
        { key: 'SupplierName', label: 'SupplierName' },
        { key: 'ProductCodeOrName', label: 'ProductCodeOrName' },
        { key: 'Quantity', label: 'Quantity' },
        { key: 'UnitPrice', label: 'UnitPrice' },
        { key: 'LeadTimeDays', label: 'LeadTimeDays' },
        { key: 'Notes', label: 'Notes' },
      ],
      [
        {
          QuotationNo: 'SQ-IMP-001',
          SupplierName: 'Global Tech Distributors Ltd.',
          ProductCodeOrName: 'SKU-DELL-5520',
          Quantity: 10,
          UnitPrice: 109000,
          LeadTimeDays: 5,
          Notes: 'Competitive bid imported via template',
        },
      ],
      'Quotation_Template',
      'xlsx'
    );
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="supplier_quotations_import_template.xlsx"');
    return res.send(buf);
  });

  router.get('/purchasing/quotations/export', (req, res) => {
    const format = String(req.query.format || 'xlsx').toLowerCase() === 'csv' ? 'csv' : 'xlsx';
    const list = filterQuotations(req);
    const buf = exportRowsToBuffer(
      [
        { key: 'quotationNo', label: 'Quotation No' },
        { key: 'quotationDate', label: 'Quotation Date' },
        { key: 'rfqCode', label: 'RFQ Code' },
        { key: 'supplierName', label: 'Supplier' },
        { key: 'leadTimeDays', label: 'Lead Time (Days)' },
        { key: 'totalQty', label: 'Qty' },
        { key: 'totalAmount', label: 'Grand Total (BDT)' },
        { key: 'status', label: 'Status' },
      ],
      list,
      'Supplier_Quotations',
      format
    );
    res.setHeader('Content-Type', format === 'csv' ? 'text/csv; charset=utf-8' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="supplier_quotations.${format}"`);
    return res.send(buf);
  });

  router.post('/purchasing/quotations/import-excel', uploadSpreadsheet.single('file'), (req, res) => {
    try {
      if (!req.file) return fail(res, 400, 'Please upload a valid .xlsx, .xls, or .csv file.');
      const wb = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = wb.SheetNames[0];
      if (!sheetName) return fail(res, 400, 'Uploaded workbook contains no sheets.');
      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(wb.Sheets[sheetName]);
      if (rows.length === 0) return fail(res, 400, 'Uploaded spreadsheet is empty.');

      const groups = new Map<string, any[]>();
      rows.forEach((r, idx) => {
        const qNo = String(r.QuotationNo || r.quotationNo || `SQ-IMP-${Date.now().toString().slice(-4)}-${idx + 1}`).trim();
        if (!groups.has(qNo)) groups.set(qNo, []);
        groups.get(qNo)!.push(r);
      });

      const createdIds: string[] = [];
      groups.forEach((groupRows, qNo) => {
        const first = groupRows[0];
        const supNameQuery = String(first.SupplierName || first.supplierName || '').trim().toLowerCase();
        const sup =
          db.suppliers.find((s: any) => s.name?.toLowerCase() === supNameQuery || s.code?.toLowerCase() === supNameQuery || s.name?.toLowerCase().includes(supNameQuery)) ||
          db.suppliers[0];
        if (!sup) throw new HttpValidationError(400, 'No valid supplier found to attach quotation.');

        const id = crypto.randomUUID();
        const rawItems = groupRows.map((row) => {
          const pQuery = String(row.ProductCodeOrName || row.productCodeOrName || '').trim().toLowerCase();
          const prod = db.products.find((p: any) => p.code?.toLowerCase() === pQuery || p.sku?.toLowerCase() === pQuery || p.name?.toLowerCase().includes(pQuery)) || db.products[0];
          const qty = Math.max(1, Number(row.Quantity ?? 1));
          const unitPrice = Math.max(0, Number(row.UnitPrice ?? prod?.purchasePrice ?? 0));
          return {
            productId: prod?.id || '',
            productName: prod?.name || String(row.ProductCodeOrName || 'Imported Item'),
            quantity: qty,
            unitPrice,
            taxRate: 0,
            discountRate: 0,
          };
        });
        const items = buildQuotationItems(id, rawItems);
        const subTotal = round2(items.reduce((s, i) => s + i.totalPrice, 0));
        const totalQty = items.reduce((s, i) => s + i.quantity, 0);
        const sq = {
          id,
          tenantId: TENANT_ID,
          companyId: COMPANY_ID,
          quotationNo: qNo,
          quotationNumber: qNo,
          supplierId: sup.id,
          supplierName: sup.name,
          supplierPhone: sup.phone,
          supplierEmail: sup.email,
          supplierAddress: sup.address,
          quotationDate: dateOnlyStr(new Date()),
          validUntil: dateOnlyStr(new Date(Date.now() + 30 * 86400000)),
          currency: 'BDT',
          leadTimeDays: Math.max(1, Number(first.LeadTimeDays ?? 5)),
          subTotal,
          shippingCharges: 0,
          freightCharges: 0,
          vatAmount: 0,
          taxAmount: 0,
          otherCharges: 0,
          totalAmount: subTotal,
          grandTotal: subTotal,
          totalQty,
          status: 'Pending',
          supplierNotes: String(first.Notes || 'Imported via Excel'),
          itemsCount: items.length,
          isDeleted: false,
          createdAt: new Date().toISOString(),
          items,
        };
        db.supplierQuotations.unshift(sq);
        createdIds.push(id);
      });
      return ok(res, { importedCount: createdIds.length, ids: createdIds }, `Imported ${createdIds.length} supplier quotation(s).`);
    } catch (err: any) {
      return fail(res, err?.status || 400, err?.message || 'Failed to import supplier quotations.');
    }
  });

  router.get('/purchasing/quotations', (req, res) => {
    const items = filterQuotations(req);
    const allActive = db.supplierQuotations.filter((q: any) => !q.isDeleted);
    return ok(res, {
      items,
      kpi: {
        totalQuotations: allActive.length,
        totalAmount: round2(allActive.reduce((s: number, q: any) => s + Number(q.totalAmount ?? q.grandTotal ?? 0), 0)),
        pendingQuotations: allActive.filter((q: any) => q.status === 'Pending' || q.status === 'UnderReview').length,
        selectedQuotations: allActive.filter((q: any) => q.status === 'Selected').length,
      },
    });
  });

  router.get('/purchasing/quotations/:id/print', (req, res) => {
    const sq = db.supplierQuotations.find((q: any) => q.id === req.params.id && !q.isDeleted);
    if (!sq) return fail(res, 404, 'Supplier quotation not found.');
    return ok(res, { voucherTitle: 'SUPPLIER QUOTATION VOUCHER', ...sq });
  });

  router.get('/purchasing/quotations/:id', (req, res) => {
    const sq = db.supplierQuotations.find((q: any) => q.id === req.params.id && !q.isDeleted);
    if (!sq) return fail(res, 404, 'Supplier quotation not found.');
    return ok(res, sq);
  });

  router.post('/purchasing/quotations', (req, res) => {
    const sup = db.suppliers.find((s: any) => s.id === req.body?.supplierId);
    if (!sup) return fail(res, 400, 'Valid supplierId is required.');
    const id = crypto.randomUUID();
    const quotationNo = String(req.body?.quotationNo || '').trim() || `SQ-2026-${String(db.supplierQuotations.length + 1).padStart(4, '0')}`;
    const items = buildQuotationItems(id, req.body?.items || []);
    const rfq = req.body?.rfqId ? db.rfqs.find((r: any) => r.id === req.body.rfqId) : null;
    const pr = req.body?.requisitionId ? db.purchaseRequisitions.find((p: any) => p.id === req.body.requisitionId) : null;
    const totalQty = items.reduce((s, i) => s + i.quantity, 0);
    const totalAmount = Number(req.body?.totalAmount ?? req.body?.grandTotal ?? items.reduce((s, i) => s + i.totalPrice, 0));

    const sq = {
      id,
      tenantId: TENANT_ID,
      companyId: req.body?.companyId || COMPANY_ID,
      quotationNo,
      quotationNumber: quotationNo,
      rfqId: rfq?.id || req.body?.rfqId,
      rfqCode: rfq?.rfqCode,
      requisitionId: pr?.id || req.body?.requisitionId || rfq?.requisitionId,
      requisitionNo: pr?.requisitionNo || rfq?.requisitionNo,
      supplierId: sup.id,
      supplierName: sup.name,
      supplierPhone: sup.phone,
      supplierEmail: sup.email,
      supplierAddress: sup.address,
      quotationDate: dateOnlyStr(req.body?.quotationDate),
      validUntil: req.body?.validUntil,
      currency: req.body?.currency || 'BDT',
      paymentTerms: req.body?.paymentTerms || sup.paymentTerms || 'Net 30',
      deliveryTerms: req.body?.deliveryTerms || '',
      deliveryLocation: req.body?.deliveryLocation || '',
      leadTimeDays: Number(req.body?.leadTimeDays || 5),
      subTotal: Number(req.body?.subTotal ?? totalAmount),
      shippingCharges: Number(req.body?.shippingCharges || 0),
      freightCharges: Number(req.body?.freightCharges || 0),
      vatAmount: Number(req.body?.vatAmount || 0),
      taxAmount: Number(req.body?.vatAmount || 0),
      otherCharges: Number(req.body?.otherCharges || 0),
      totalAmount,
      grandTotal: totalAmount,
      totalQty,
      status: 'Pending',
      supplierNotes: req.body?.supplierNotes || '',
      itemsCount: items.length,
      isDeleted: false,
      createdAt: new Date().toISOString(),
      items,
    };
    db.supplierQuotations.unshift(sq);
    addAuditLog('SupplierQuotation', id, quotationNo, 'Create', `Recorded quotation ${quotationNo} from ${sup.name} (৳${totalAmount.toLocaleString()})`);
    return ok(res, id, 'Supplier quotation created.');
  });

  router.put('/purchasing/quotations/:id', (req, res) => {
    const idx = db.supplierQuotations.findIndex((q: any) => q.id === req.params.id && !q.isDeleted);
    if (idx < 0) return fail(res, 404, 'Supplier quotation not found.');
    const existing = db.supplierQuotations[idx];
    const sup = req.body?.supplierId ? db.suppliers.find((s: any) => s.id === req.body.supplierId) : null;
    const items = req.body?.items ? buildQuotationItems(existing.id, req.body.items) : existing.items;
    const totalQty = items.reduce((s: number, i: any) => s + Number(i.quantity || 0), 0);
    const totalAmount = Number(req.body?.totalAmount ?? req.body?.grandTotal ?? existing.totalAmount);
    db.supplierQuotations[idx] = {
      ...existing,
      ...req.body,
      supplierName: sup?.name || existing.supplierName,
      totalAmount,
      grandTotal: totalAmount,
      totalQty,
      items,
      itemsCount: items.length,
    };
    return ok(res, true, 'Supplier quotation updated.');
  });

  router.post('/purchasing/quotations/:id/select', (req, res) => {
    const sq: any = db.supplierQuotations.find((q: any) => q.id === req.params.id && !q.isDeleted);
    if (!sq) return fail(res, 404, 'Supplier quotation not found.');
    sq.status = 'Selected';
    addAuditLog('SupplierQuotation', sq.id, sq.quotationNo, 'Award', `Selected quotation ${sq.quotationNo} (${sq.supplierName})`);
    return ok(res, true, 'Quotation marked as Selected.');
  });

  router.post('/purchasing/quotations/:id/reject', (req, res) => {
    const sq: any = db.supplierQuotations.find((q: any) => q.id === req.params.id && !q.isDeleted);
    if (!sq) return fail(res, 404, 'Supplier quotation not found.');
    sq.status = 'Rejected';
    return ok(res, true, 'Quotation marked as Rejected.');
  });

  router.delete('/purchasing/quotations/:id', (req, res) => {
    const sq: any = db.supplierQuotations.find((q: any) => q.id === req.params.id && !q.isDeleted);
    if (!sq) return fail(res, 404, 'Supplier quotation not found.');
    sq.isDeleted = true;
    sq.deletedAt = new Date().toISOString();
    return ok(res, true, 'Quotation deleted.');
  });

  router.delete('/purchasing/quotations/:id/permanent', (req, res) => {
    const idx = db.supplierQuotations.findIndex((q: any) => q.id === req.params.id);
    if (idx < 0) return fail(res, 404, 'Supplier quotation not found.');
    db.supplierQuotations.splice(idx, 1);
    return ok(res, true, 'Quotation permanently deleted.');
  });

  // --- ADVANCE COMPARATIVE STATEMENT (ACS) & CS ---
  router.get('/purchasing/advance-comparative-statement', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const office = String(req.query.office || '').trim();
    const rfqStatus = String(req.query.rfqStatus || '').trim().toLowerCase();
    const csStatus = String(req.query.csStatus || '').trim().toLowerCase();

    const rows = db.rfqs
      .filter((r: any) => !r.isDeleted)
      .map((r: any) => {
        const cs = db.comparativeStatements.find((c: any) => c.rfqId === r.id);
        const quotes = db.supplierQuotations.filter((q: any) => !q.isDeleted && q.rfqId === r.id);
        return {
          rfqId: r.id,
          rfqCode: r.rfqCode,
          office: r.office,
          rfqDate: r.rfqDate,
          expectedReceiveDate: r.expectedDate || r.rfqDate,
          rfqStatus: r.status,
          csStatus: cs?.status || (quotes.some((q: any) => q.status === 'Selected') ? 'Approved' : 'Pending Review'),
          currentApprovalStep: cs?.currentApprovalStep || 1,
          totalApprovalSteps: cs?.totalApprovalSteps || 1,
          currentApproverRole: cs?.currentApproverRole || 'PurchaseManager',
          reviewComment: cs?.reviewComment || r.purpose || '',
          quotationsCount: quotes.length,
          itemsCount: r.itemsCount || (r.items || []).length,
          requestedBy: 'Nasrin Akter',
        };
      })
      .filter((st: any) => {
        if (!inDateWindow(st.rfqDate, req.query.fromDate, req.query.toDate)) return false;
        if (office && st.office !== office) return false;
        if (rfqStatus && rfqStatus !== 'all' && String(st.rfqStatus).toLowerCase() !== rfqStatus) return false;
        if (csStatus && csStatus !== 'all' && String(st.csStatus).toLowerCase() !== csStatus) return false;
        if (search && !`${st.rfqCode} ${st.reviewComment} ${st.office}`.toLowerCase().includes(search)) return false;
        return true;
      });
    return ok(res, rows);
  });

  router.get('/purchasing/advance-comparative-statement/:rfqId', (req, res) => {
    const rfq = db.rfqs.find((r: any) => r.id === req.params.rfqId && !r.isDeleted);
    if (!rfq) return fail(res, 404, 'RFQ not found for Comparative Statement matrix.');
    const quotes = db.supplierQuotations.filter((q: any) => !q.isDeleted && q.rfqId === rfq.id);
    const savedCs = db.comparativeStatements.find((c: any) => c.rfqId === rfq.id);
    const savedItems: any[] = savedCs?.items || [];

    const items = (rfq.items || []).map((item: any) => {
      const product = db.products.find((p: any) => p.id === item.productId);
      const bidsRaw = quotes.map((q: any) => {
        const qItem = (q.items || []).find((qi: any) => qi.productId === item.productId) || q.items?.[0];
        const qItemId = qItem?.id || `${q.id}-${item.id}`;
        const unitPrice = Number(qItem?.unitPrice || 0);
        const saved = savedItems.find((si: any) => si.quotationItemId === qItemId);
        const negotiatedRate = Number(saved?.negotiatedRate ?? unitPrice);
        const totalPrice = Number(qItem?.totalPrice ?? round2(unitPrice * Number(item.quantity || 1)));
        const negotiatedTotal = Number(saved?.negotiatedTotal ?? round2(negotiatedRate * Number(item.quantity || 1)));
        return {
          supplierId: q.supplierId,
          supplierName: q.supplierName,
          quotationId: q.id,
          quotationItemId: qItemId,
          unitPrice,
          discountRate: Number(qItem?.discountRate || 0),
          discountAmount: Number(qItem?.discountAmount || 0),
          isDiscountFixedTk: false,
          taxRate: Number(qItem?.taxRate ?? 15),
          taxAmount: Number(qItem?.taxAmount ?? 0),
          totalPrice,
          negotiatedRate,
          negotiatedTotal,
          isAwarded: saved ? Boolean(saved.isAwarded) : q.status === 'Selected',
          isLowestPrice: false,
          deliveryTerms: q.deliveryTerms || '',
          leadTimeDays: Number(q.leadTimeDays || 5),
        };
      });
      const minRate = bidsRaw.length > 0 ? Math.min(...bidsRaw.map((b: any) => b.unitPrice)) : 0;
      bidsRaw.forEach((b: any) => {
        b.isLowestPrice = bidsRaw.length > 0 && b.unitPrice === minRate;
      });
      return {
        productId: item.productId,
        productName: item.productName,
        productCode: item.productCode || product?.code || '',
        imageUrl: product?.imageUrl,
        variantName: item.variantName,
        uom: item.uom || 'PCS',
        quantity: Number(item.quantity || 1),
        description: item.description || item.specification || '',
        bids: bidsRaw,
      };
    });

    return ok(res, {
      rfqId: rfq.id,
      csId: savedCs?.id,
      rfqCode: rfq.rfqCode,
      rfqDate: rfq.rfqDate,
      office: rfq.office,
      requestedBy: 'Nasrin Akter',
      csStatus: savedCs?.status || (quotes.some((q: any) => q.status === 'Selected') ? 'Approved' : 'Pending Review'),
      currentApprovalStep: savedCs?.currentApprovalStep || 1,
      totalApprovalSteps: savedCs?.totalApprovalSteps || 1,
      currentApproverRole: savedCs?.currentApproverRole || 'PurchaseManager',
      rejectionReason: savedCs?.rejectionReason,
      reviewComment: savedCs?.reviewComment || '',
      currency: rfq.currency || 'BDT',
      purpose: rfq.purpose,
      suppliers: quotes.map((q: any) => ({
        supplierId: q.supplierId,
        supplierName: q.supplierName,
        quotationId: q.id,
        quotationNo: q.quotationNo || q.quotationNumber,
        quotationDate: q.quotationDate,
        deliveryTerms: q.deliveryTerms,
        leadTimeDays: q.leadTimeDays,
        totalAmount: q.totalAmount ?? q.grandTotal,
      })),
      items,
    });
  });

  router.post('/purchasing/advance-comparative-statement/save', (req, res) => {
    const rfqId = req.body?.rfqId;
    const rfq = db.rfqs.find((r: any) => r.id === rfqId && !r.isDeleted);
    if (!rfq) return fail(res, 404, 'RFQ not found.');
    let cs: any = db.comparativeStatements.find((c: any) => c.rfqId === rfqId);
    const quotesCount = db.supplierQuotations.filter((q: any) => !q.isDeleted && q.rfqId === rfqId).length;
    if (!cs) {
      cs = {
        id: crypto.randomUUID(),
        tenantId: TENANT_ID,
        companyId: COMPANY_ID,
        rfqId,
        csNumber: `CS-2026-${String(db.comparativeStatements.length + 1).padStart(4, '0')}`,
        rfqCode: rfq.rfqCode,
        office: rfq.office,
        status: req.body?.csStatus || 'Under Review',
        currentApprovalStep: 1,
        totalApprovalSteps: 1,
        currentApproverRole: 'PurchaseManager',
        reviewComment: req.body?.reviewComment || '',
        approvedByName: '',
        createdAt: new Date().toISOString(),
        suppliersCount: quotesCount,
        itemsCount: rfq.itemsCount || (rfq.items || []).length,
        items: [],
      };
      db.comparativeStatements.unshift(cs);
    }
    cs.status = req.body?.csStatus || cs.status || 'Under Review';
    cs.reviewComment = req.body?.reviewComment ?? cs.reviewComment;
    if (Array.isArray(req.body?.items)) {
      cs.items = req.body.items;
    }
    upsertPendingApproval('ComparativeStatement', cs.id, cs.csNumber, cs.reviewComment || `CS for ${rfq.rfqCode}`, 'Nasrin Akter', 0);
    addAuditLog('ComparativeStatement', cs.id, cs.csNumber, 'Save', `Saved ACS bids & awards for ${rfq.rfqCode}`);
    return ok(res, cs.id, 'Comparative statement saved.');
  });

  router.post('/purchasing/advance-comparative-statement/create-po', (req, res) => {
    try {
      const { rfqId, supplierId } = req.body || {};
      const rfq = db.rfqs.find((r: any) => r.id === rfqId && !r.isDeleted);
      const supplier = db.suppliers.find((s: any) => s.id === supplierId);
      if (!rfq || !supplier) return fail(res, 404, 'RFQ or Supplier not found.');

      const cs = db.comparativeStatements.find((c: any) => c.rfqId === rfqId);
      const quote = db.supplierQuotations.find((q: any) => !q.isDeleted && q.rfqId === rfqId && q.supplierId === supplierId);
      if (!quote) return fail(res, 400, `No quotation found for ${supplier.name} under ${rfq.rfqCode}.`);

      const awardedItemSet = new Set(
        (cs?.items || []).filter((i: any) => i.isAwarded).map((i: any) => i.quotationItemId)
      );
      const poLinesSource =
        awardedItemSet.size > 0
          ? (quote.items || []).filter((qi: any) => awardedItemSet.has(qi.id))
          : quote.items || [];
      if (poLinesSource.length === 0) {
        return fail(res, 400, `No awarded items selected for ${supplier.name}.`);
      }

      const poId = crypto.randomUUID();
      const poNumber = `PO-2026-${String(db.purchaseOrders.length + 1).padStart(4, '0')}`;
      const lines = poLinesSource.map((qi: any) => {
        const savedBid = (cs?.items || []).find((si: any) => si.quotationItemId === qi.id);
        const unitPrice = Number(savedBid?.negotiatedRate ?? qi.unitPrice ?? 0);
        const qty = Number(qi.quantity || 1);
        const taxPercent = Number(qi.taxRate ?? 15);
        const sub = round2(unitPrice * qty);
        const taxAmt = round2((sub * taxPercent) / 100);
        return {
          id: crypto.randomUUID(),
          purchaseOrderId: poId,
          productId: qi.productId,
          productName: qi.productName,
          sku: qi.sku || '',
          unitId: qi.unitId || UNIT_PCS_ID,
          unitName: qi.unitName || 'Pcs',
          quantity: qty,
          orderedQuantity: qty,
          receivedQuantity: 0,
          remainingQuantity: qty,
          unitPrice,
          discountAmount: Number(qi.discountAmount || 0),
          taxPercent,
          taxAmount: taxAmt,
          totalLineAmount: round2(sub + taxAmt),
          totalPrice: sub,
        };
      });
      const subTotal = round2(lines.reduce((s: number, l: any) => s + l.totalPrice, 0));
      const taxAmount = round2(lines.reduce((s: number, l: any) => s + l.taxAmount, 0));
      const totalAmount = round2(subTotal + taxAmount);

      const newPo = {
        id: poId,
        tenantId: TENANT_ID,
        companyId: COMPANY_ID,
        branchId: rfq.branchId || HQ_BRANCH_ID,
        branchName: rfq.office || 'Dhaka Corporate HQ & Showroom',
        warehouseId: WAREHOUSE_1_ID,
        warehouseName: 'Central Dhaka Main Warehouse',
        createdBy: 'usr-admin',
        createdByName: 'Tariqul Islam',
        supplierId: supplier.id,
        supplierName: supplier.name,
        supplierPhone: supplier.phone,
        supplierEmail: supplier.email,
        supplierAddress: supplier.address,
        poNumber,
        rfqId: rfq.id,
        rfqCode: rfq.rfqCode,
        csId: cs?.id,
        csNumber: cs?.csNumber,
        requisitionId: rfq.requisitionId,
        requisitionNo: rfq.requisitionNo,
        orderDate: dateOnlyStr(new Date()),
        expectedDate: dateOnlyStr(rfq.expectedDate || new Date(Date.now() + 7 * 86400000)),
        expectedDeliveryDate: dateOnlyStr(rfq.expectedDate || new Date(Date.now() + 7 * 86400000)),
        subTotal,
        discountAmount: 0,
        taxAmount,
        shippingCost: 0,
        totalAmount,
        status: 'Approved',
        currentApprovalStep: 1,
        totalApprovalSteps: 1,
        currentApproverRole: 'Completed',
        matchStatus: 'PendingGRN',
        poQty: lines.reduce((s: number, l: any) => s + l.quantity, 0),
        grnQty: 0,
        billAmount: 0,
        itemsCount: lines.length,
        totalOrderedQty: lines.reduce((s: number, l: any) => s + l.quantity, 0),
        totalReceivedQty: 0,
        notes: `Generated from ACS ${cs?.csNumber || rfq.rfqCode}`,
        isDeleted: false,
        createdAt: new Date().toISOString(),
        lines,
        items: lines,
      };
      db.purchaseOrders.unshift(newPo);
      quote.status = 'Selected';
      if (cs) {
        cs.status = 'Approved';
        cs.approvedByName = 'Tariqul Islam';
        cs.approvedAt = new Date().toISOString();
      }
      addAuditLog('PurchaseOrder', poId, poNumber, 'CreateFromCS', `Generated PO ${poNumber} for ${supplier.name} from ${rfq.rfqCode}`);
      return ok(res, poId, `Purchase Order ${poNumber} generated successfully!`);
    } catch (err: any) {
      return fail(res, err?.status || 400, err?.message || 'Failed to create PO from CS.');
    }
  });

  router.delete('/purchasing/advance-comparative-statement/:rfqId', (req, res) => {
    const idx = db.comparativeStatements.findIndex((c: any) => c.rfqId === req.params.rfqId);
    if (idx < 0) return fail(res, 404, 'Comparative statement not found for this RFQ.');
    db.comparativeStatements.splice(idx, 1);
    return ok(res, true, 'Comparative statement reset/deleted.');
  });

  router.get('/purchasing/comparative-statements', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const list = db.comparativeStatements.filter((c: any) => {
      if (!inDateWindow(c.createdAt, req.query.fromDate, req.query.toDate)) return false;
      if (search && !`${c.csNumber} ${c.rfqCode} ${c.office} ${c.reviewComment || ''}`.toLowerCase().includes(search)) return false;
      return true;
    });
    return ok(res, list);
  });

  router.post('/purchasing/comparative-statements/:id/approve', (req, res) => {
    const cs: any = db.comparativeStatements.find((c: any) => c.id === req.params.id);
    if (!cs) return fail(res, 404, 'Comparative statement not found.');
    cs.status = 'Approved';
    cs.approvedByName = 'Tariqul Islam';
    cs.approvedAt = new Date().toISOString();
    cs.currentApproverRole = 'Completed';
    resolveApprovalDecision('ComparativeStatement', cs.id, cs.csNumber, 'Approved', cs.reviewComment || 'Approved CS');
    addAuditLog('ComparativeStatement', cs.id, cs.csNumber, 'Approve', `Approved CS ${cs.csNumber}`);
    return ok(res, true, 'Comparative Statement approved.');
  });

  router.post('/purchasing/comparative-statements/:id/reject', (req, res) => {
    const cs: any = db.comparativeStatements.find((c: any) => c.id === req.params.id);
    if (!cs) return fail(res, 404, 'Comparative statement not found.');
    cs.status = 'Rejected';
    cs.rejectionReason = String(req.body?.reason || 'Rejected');
    resolveApprovalDecision('ComparativeStatement', cs.id, cs.csNumber, 'Rejected', cs.rejectionReason);
    addAuditLog('ComparativeStatement', cs.id, cs.csNumber, 'Reject', `Rejected CS ${cs.csNumber}: ${cs.rejectionReason}`);
    return ok(res, true, 'Comparative Statement rejected.');
  });

  // --- PURCHASE ORDERS ---
  const filterOrders = (req: Request) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toLowerCase();
    const supplierId = String(req.query.supplierId || '').trim();
    const branchId = String(req.query.branchId || '').trim();
    const createdBy = String(req.query.createdBy || '').trim();
    return db.purchaseOrders.filter((o: any) => {
      if (o.isDeleted) return false;
      if (!inDateWindow(o.orderDate || o.createdAt, req.query.fromDate, req.query.toDate)) return false;
      if (status && status !== 'all' && String(o.status || '').toLowerCase() !== status) return false;
      if (supplierId && o.supplierId !== supplierId) return false;
      if (branchId && o.branchId !== branchId) return false;
      if (createdBy && o.createdBy !== createdBy && o.createdByName !== createdBy) return false;
      if (search && !`${o.poNumber} ${o.supplierName} ${o.notes || ''} ${o.rfqCode || ''}`.toLowerCase().includes(search)) return false;
      return true;
    });
  };

  router.get('/purchasing/orders/export', (req, res) => {
    const format = String(req.query.format || 'xlsx').toLowerCase() === 'csv' ? 'csv' : 'xlsx';
    const list = filterOrders(req);
    const buf = exportRowsToBuffer(
      [
        { key: 'poNumber', label: 'PO Number' },
        { key: 'orderDate', label: 'Order Date' },
        { key: 'supplierName', label: 'Supplier' },
        { key: 'branchName', label: 'Branch' },
        { key: 'totalOrderedQty', label: 'Ordered Qty' },
        { key: 'totalReceivedQty', label: 'Received Qty' },
        { key: 'totalAmount', label: 'Total Value (BDT)' },
        { key: 'status', label: 'Status' },
      ],
      list,
      'Purchase_Orders',
      format
    );
    res.setHeader('Content-Type', format === 'csv' ? 'text/csv; charset=utf-8' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="purchase_orders.${format}"`);
    return res.send(buf);
  });

  router.get('/purchasing/orders', (req, res) => {
    const items = filterOrders(req);
    const allActive = db.purchaseOrders.filter((o: any) => !o.isDeleted);
    return ok(res, {
      items,
      kpi: {
        totalOrders: allActive.length,
        draftCount: allActive.filter((o: any) => ['Draft', 'PendingApproval', 'UnderReview'].includes(o.status)).length,
        sentCount: allActive.filter((o: any) => ['Sent', 'Approved'].includes(o.status)).length,
        partialCount: allActive.filter((o: any) => o.status === 'Partial').length,
        completedCount: allActive.filter((o: any) => o.status === 'Completed').length,
        cancelledCount: allActive.filter((o: any) => ['Cancelled', 'Rejected'].includes(o.status)).length,
        totalValue: round2(allActive.reduce((s: number, o: any) => s + Number(o.totalAmount || 0), 0)),
      },
    });
  });

  router.get('/purchasing/orders/:id/remaining-lines', (req, res) => {
    const po: any = db.purchaseOrders.find((p: any) => p.id === req.params.id && !p.isDeleted);
    if (!po) return fail(res, 404, 'Purchase order not found.');
    syncPoTotals(po);
    return ok(res, (po.lines || []).filter((l: any) => Number(l.remainingQuantity || 0) > 0));
  });

  router.get('/purchasing/orders/:id/three-way-match', (req, res) => {
    const po: any = db.purchaseOrders.find((p: any) => p.id === req.params.id && !p.isDeleted);
    if (!po) return fail(res, 404, 'Purchase order not found.');
    const linkedGrns = db.grns.filter((g: any) => !g.isDeleted && g.purchaseOrderId === po.id);
    const linkedBills = db.purchases.filter((b: any) => !b.isDeleted && b.purchaseOrderId === po.id);
    const matches = db.threeWayMatches.filter((m: any) => m.purchaseOrderId === po.id);
    return ok(res, { purchaseOrder: po, grns: linkedGrns, bills: linkedBills, matches });
  });

  router.get('/purchasing/orders/:id/print', (req, res) => {
    const po: any = db.purchaseOrders.find((p: any) => p.id === req.params.id && !p.isDeleted);
    if (!po) return fail(res, 404, 'Purchase order not found.');
    syncPoTotals(po);
    return ok(res, { voucherTitle: 'PURCHASE ORDER VOUCHER', ...po });
  });

  router.get('/purchasing/orders/:id', (req, res) => {
    const po: any = db.purchaseOrders.find((p: any) => p.id === req.params.id && !p.isDeleted);
    if (!po) return fail(res, 404, 'Purchase order not found.');
    syncPoTotals(po);
    return ok(res, po);
  });

  const buildPoLines = (poId: string, rawLines: any[]) =>
    (rawLines || []).map((ln: any) => {
      const prod = db.products.find((p: any) => p.id === ln.productId);
      const unit = db.units.find((u: any) => u.id === ln.unitId);
      const qty = Number(ln.quantity ?? ln.orderedQuantity ?? 1);
      const unitPrice = Number(ln.unitPrice ?? prod?.purchasePrice ?? 0);
      const discAmt = Number(ln.discountAmount ?? 0);
      const taxPercent = Number(ln.taxPercent ?? 0);
      const taxAmt = Number(ln.taxAmount ?? round2(((qty * unitPrice - discAmt) * taxPercent) / 100));
      const totalLine = Number(ln.totalLineAmount ?? round2(qty * unitPrice - discAmt + taxAmt));
      const received = Number(ln.receivedQuantity || 0);
      return {
        id: ln.id || crypto.randomUUID(),
        purchaseOrderId: poId,
        productId: ln.productId || prod?.id || '',
        productVariantId: ln.productVariantId,
        variantName: ln.variantName,
        productName: ln.productName || prod?.name || 'Item',
        sku: ln.sku || prod?.sku || '',
        imageUrl: prod?.imageUrl,
        quantity: qty,
        orderedQuantity: qty,
        receivedQuantity: received,
        remainingQuantity: Math.max(0, qty - received),
        unitPrice,
        unitId: ln.unitId || prod?.unitId || UNIT_PCS_ID,
        unitName: ln.unitName || unit?.name || prod?.unitName || 'Pcs',
        discountAmount: discAmt,
        taxPercent,
        taxAmount: taxAmt,
        totalLineAmount: totalLine,
        totalPrice: round2(qty * unitPrice),
        notes: ln.notes || '',
      };
    });

  router.post('/purchasing/orders', (req, res) => {
    const sup = db.suppliers.find((s: any) => s.id === req.body?.supplierId);
    if (!sup) return fail(res, 400, 'Valid supplierId is required.');
    const rawLines = req.body?.lines || req.body?.items || [];
    if (!Array.isArray(rawLines) || rawLines.length === 0) {
      return fail(res, 400, 'At least one purchase order line is required.');
    }
    for (const ln of rawLines) {
      if (Number(ln.quantity ?? ln.orderedQuantity ?? 0) <= 0) return fail(res, 400, 'Line quantity must be greater than 0.');
      if (Number(ln.unitPrice ?? 0) < 0) return fail(res, 400, 'Unit price cannot be negative.');
    }

    const id = crypto.randomUUID();
    const poNumber = String(req.body?.poNumber || '').trim() || `PO-2026-${String(db.purchaseOrders.length + 1).padStart(4, '0')}`;
    const lines = buildPoLines(id, rawLines);
    const subTotal = Number(req.body?.subTotal ?? round2(lines.reduce((s, l) => s + l.totalPrice, 0)));
    const discountAmount = Number(req.body?.discountAmount ?? round2(lines.reduce((s, l) => s + l.discountAmount, 0)));
    const taxAmount = Number(req.body?.taxAmount ?? round2(lines.reduce((s, l) => s + l.taxAmount, 0)));
    const shippingCost = Number(req.body?.shippingCost ?? 0);
    const totalAmount = Number(req.body?.totalAmount ?? round2(subTotal - discountAmount + taxAmount + shippingCost));
    const branch = db.branches.find((b: any) => b.id === req.body?.branchId) || db.branches[0];
    const wh = db.warehouses.find((w: any) => w.id === req.body?.warehouseId) || db.warehouses[0];
    const wf = getWorkflowConfig('PurchaseOrder', totalAmount);
    const reqStatus = req.body?.status || 'PendingApproval';
    const totalOrdered = lines.reduce((s, l) => s + l.quantity, 0);

    const po = {
      id,
      tenantId: TENANT_ID,
      companyId: req.body?.companyId || COMPANY_ID,
      branchId: branch?.id || HQ_BRANCH_ID,
      branchName: branch?.name || 'Dhaka Corporate HQ & Showroom',
      warehouseId: wh?.id || WAREHOUSE_1_ID,
      warehouseName: wh?.name || 'Central Dhaka Main Warehouse',
      createdBy: 'usr-admin',
      createdByName: 'Tariqul Islam',
      supplierId: sup.id,
      supplierName: sup.name,
      supplierPhone: sup.phone,
      supplierEmail: sup.email,
      supplierAddress: sup.address,
      poNumber,
      rfqId: req.body?.rfqId,
      rfqCode: req.body?.rfqCode,
      csId: req.body?.csId,
      csNumber: req.body?.csNumber,
      requisitionId: req.body?.requisitionId,
      requisitionNo: req.body?.requisitionNo,
      orderDate: dateOnlyStr(req.body?.orderDate),
      expectedDate: req.body?.expectedDeliveryDate || req.body?.expectedDate,
      expectedDeliveryDate: req.body?.expectedDeliveryDate || req.body?.expectedDate,
      subTotal,
      discountAmount,
      taxAmount,
      shippingCost,
      totalAmount,
      status: reqStatus,
      currentApprovalStep: 1,
      totalApprovalSteps: wf.totalSteps,
      currentApproverRole: wf.firstRole,
      matchStatus: 'PendingGRN',
      poQty: totalOrdered,
      grnQty: 0,
      billAmount: 0,
      itemsCount: lines.length,
      totalOrderedQty: totalOrdered,
      totalReceivedQty: 0,
      notes: req.body?.notes || '',
      termsAndConditions: req.body?.termsAndConditions || '',
      isDeleted: false,
      createdAt: new Date().toISOString(),
      lines,
      items: lines,
    };
    db.purchaseOrders.unshift(po);
    if (reqStatus === 'PendingApproval') {
      upsertPendingApproval('PurchaseOrder', id, poNumber, `${sup.name} PO`, 'Tariqul Islam', totalAmount);
    }
    addAuditLog('PurchaseOrder', id, poNumber, 'Create', `Created PO ${poNumber} for ${sup.name} (৳${totalAmount.toLocaleString()})`);
    return ok(res, id, 'Purchase Order created successfully.');
  });

  router.put('/purchasing/orders/:id', (req, res) => {
    const idx = db.purchaseOrders.findIndex((p: any) => p.id === req.params.id && !p.isDeleted);
    if (idx < 0) return fail(res, 404, 'Purchase order not found.');
    const existing = db.purchaseOrders[idx];
    if (existing.status === 'Completed' || existing.status === 'Cancelled') {
      return fail(res, 400, `Cannot modify a ${existing.status} Purchase Order.`);
    }
    const sup = req.body?.supplierId ? db.suppliers.find((s: any) => s.id === req.body.supplierId) : null;
    const rawLines = req.body?.lines || req.body?.items;
    const lines = rawLines ? buildPoLines(existing.id, rawLines) : existing.lines;
    const updated: any = {
      ...existing,
      ...req.body,
      supplierName: sup?.name || existing.supplierName,
      lines,
      items: lines,
    };
    syncPoTotals(updated);
    db.purchaseOrders[idx] = updated;
    addAuditLog('PurchaseOrder', existing.id, existing.poNumber, 'Update', `Amended PO ${existing.poNumber}`);
    return ok(res, true, 'Purchase Order updated.');
  });

  router.post('/purchasing/orders/:id/approve', (req, res) => {
    const po: any = db.purchaseOrders.find((p: any) => p.id === req.params.id && !p.isDeleted);
    if (!po) return fail(res, 404, 'Purchase order not found.');
    const curStep = Number(po.currentApprovalStep || 1);
    const totalSteps = Number(po.totalApprovalSteps || 1);
    const wf = getWorkflowConfig('PurchaseOrder', Number(po.totalAmount || 0));
    if (curStep < totalSteps) {
      po.currentApprovalStep = curStep + 1;
      po.status = 'UnderReview';
      po.currentApproverRole = wf.steps[curStep]?.approverRole || 'FinanceDirector';
      addAuditLog('PurchaseOrder', po.id, po.poNumber, 'ApproveStep', `PO step ${curStep}/${totalSteps} approved`);
      return ok(res, true, `Step ${curStep}/${totalSteps} approved.`);
    }
    po.status = 'Approved';
    po.currentApprovalStep = totalSteps;
    po.currentApproverRole = 'Completed';
    resolveApprovalDecision('PurchaseOrder', po.id, po.poNumber, 'Approved', `Approved PO ${po.poNumber}`);
    addAuditLog('PurchaseOrder', po.id, po.poNumber, 'Approve', `Fully approved PO ${po.poNumber}`);
    return ok(res, true, 'Purchase Order approved.');
  });

  router.post('/purchasing/orders/:id/reject', (req, res) => {
    const po: any = db.purchaseOrders.find((p: any) => p.id === req.params.id && !p.isDeleted);
    if (!po) return fail(res, 404, 'Purchase order not found.');
    po.status = 'Rejected';
    po.rejectionReason = String(req.body?.reason || 'Rejected');
    resolveApprovalDecision('PurchaseOrder', po.id, po.poNumber, 'Rejected', po.rejectionReason);
    addAuditLog('PurchaseOrder', po.id, po.poNumber, 'Reject', `Rejected PO ${po.poNumber}: ${po.rejectionReason}`);
    return ok(res, true, 'Purchase Order rejected.');
  });

  router.post('/purchasing/orders/:id/send', (req, res) => {
    const po: any = db.purchaseOrders.find((p: any) => p.id === req.params.id && !p.isDeleted);
    if (!po) return fail(res, 404, 'Purchase order not found.');
    po.status = 'Sent';
    addAuditLog('PurchaseOrder', po.id, po.poNumber, 'Send', `Issued & sent PO ${po.poNumber} to ${po.supplierName}`);
    return ok(res, true, 'Purchase Order issued to supplier.');
  });

  router.post('/purchasing/orders/:id/complete', (req, res) => {
    const po: any = db.purchaseOrders.find((p: any) => p.id === req.params.id && !p.isDeleted);
    if (!po) return fail(res, 404, 'Purchase order not found.');
    po.status = 'Completed';
    addAuditLog('PurchaseOrder', po.id, po.poNumber, 'Complete', `Marked PO ${po.poNumber} Completed`);
    return ok(res, true, 'Purchase Order completed.');
  });

  router.post('/purchasing/orders/:id/cancel', (req, res) => {
    const po: any = db.purchaseOrders.find((p: any) => p.id === req.params.id && !p.isDeleted);
    if (!po) return fail(res, 404, 'Purchase order not found.');
    po.status = 'Cancelled';
    db.approvalsPending = db.approvalsPending.filter((a: any) => a.documentId !== po.id);
    addAuditLog('PurchaseOrder', po.id, po.poNumber, 'Cancel', `Cancelled PO ${po.poNumber}`);
    return ok(res, true, 'Purchase Order cancelled.');
  });

  router.delete('/purchasing/orders/:id', (req, res) => {
    const po: any = db.purchaseOrders.find((p: any) => p.id === req.params.id && !p.isDeleted);
    if (!po) return fail(res, 404, 'Purchase order not found.');
    po.isDeleted = true;
    po.deletedAt = new Date().toISOString();
    db.approvalsPending = db.approvalsPending.filter((a: any) => a.documentId !== po.id);
    addAuditLog('PurchaseOrder', po.id, po.poNumber, 'Delete', `Soft-deleted PO ${po.poNumber}`);
    return ok(res, true, 'Purchase Order deleted.');
  });

  router.delete('/purchasing/orders/:id/permanent', (req, res) => {
    const idx = db.purchaseOrders.findIndex((p: any) => p.id === req.params.id);
    if (idx < 0) return fail(res, 404, 'Purchase order not found.');
    const [removed] = db.purchaseOrders.splice(idx, 1);
    db.approvalsPending = db.approvalsPending.filter((a: any) => a.documentId !== removed.id);
    return ok(res, true, 'Purchase Order permanently deleted.');
  });

  // --- GOODS RECEIVED NOTES (GRN) ---
  const applyGrnInventoryAndPo = (grn: any) => {
    if (grn.stockApplied) return; // Idempotent guard
    const po: any = grn.purchaseOrderId
      ? db.purchaseOrders.find((o: any) => o.id === grn.purchaseOrderId && !o.isDeleted)
      : null;

    for (const ln of grn.lines || []) {
      const accepted = Number(ln.acceptedQuantity || 0);
      if (accepted > 0) {
        adjustWarehouseStock(ln.productId, grn.warehouseId, accepted);
      }
      if (Array.isArray(ln.serialNumbers) && ln.serialNumbers.length > 0) {
        registerSerialBatch(ln.productId, grn.warehouseId, ln.serialNumbers, grn.grnNumber);
      }
      if (po) {
        const poLine = (po.lines || []).find(
          (pl: any) => pl.id === ln.purchaseOrderItemId || pl.productId === ln.productId
        );
        if (poLine) {
          poLine.receivedQuantity = Number(poLine.receivedQuantity || 0) + accepted;
          poLine.remainingQuantity = Math.max(0, Number(poLine.quantity || 0) - poLine.receivedQuantity);
        }
      }
    }

    if (po) {
      syncPoTotals(po);
      po.status =
        po.totalReceivedQty >= po.totalOrderedQty
          ? 'Completed'
          : po.totalReceivedQty > 0
          ? 'Partial'
          : po.status;
    }
    grn.stockApplied = true;
  };

  const filterGrns = (req: Request) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toLowerCase();
    const inspectionStatus = String(req.query.inspectionStatus || '').trim().toLowerCase();
    const supplierId = String(req.query.supplierId || '').trim();
    const warehouseId = String(req.query.warehouseId || '').trim();
    return db.grns.filter((g: any) => {
      if (g.isDeleted) return false;
      if (!inDateWindow(g.receivedDate || g.createdAt, req.query.fromDate, req.query.toDate)) return false;
      if (status && status !== 'all' && String(g.status || '').toLowerCase() !== status) return false;
      if (inspectionStatus && inspectionStatus !== 'all' && String(g.inspectionStatus || '').toLowerCase() !== inspectionStatus) return false;
      if (supplierId && g.supplierId !== supplierId) return false;
      if (warehouseId && g.warehouseId !== warehouseId) return false;
      if (search && !`${g.grnNumber} ${g.poNumber || ''} ${g.supplierName || ''} ${g.challanNumber || ''}`.toLowerCase().includes(search)) return false;
      return true;
    });
  };

  router.get('/purchasing/grn/export', (req, res) => {
    const format = String(req.query.format || 'xlsx').toLowerCase() === 'csv' ? 'csv' : 'xlsx';
    const list = filterGrns(req);
    const buf = exportRowsToBuffer(
      [
        { key: 'grnNumber', label: 'GRN Number' },
        { key: 'receivedDate', label: 'Received Date' },
        { key: 'poNumber', label: 'PO Number' },
        { key: 'supplierName', label: 'Supplier' },
        { key: 'warehouseName', label: 'Warehouse' },
        { key: 'totalReceivedQty', label: 'Received Qty' },
        { key: 'totalAcceptedQty', label: 'Accepted Qty' },
        { key: 'totalRejectedQty', label: 'Rejected Qty' },
        { key: 'inspectionStatus', label: 'QC Status' },
        { key: 'status', label: 'Status' },
      ],
      list,
      'Goods_Received_Notes',
      format
    );
    res.setHeader('Content-Type', format === 'csv' ? 'text/csv; charset=utf-8' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="goods_received_notes.${format}"`);
    return res.send(buf);
  });

  router.get('/purchasing/grn', (req, res) => ok(res, filterGrns(req)));

  router.get('/purchasing/grn/:id', (req, res) => {
    const grn = db.grns.find((g: any) => g.id === req.params.id && !g.isDeleted);
    if (!grn) return fail(res, 404, 'Goods Received Note not found.');
    return ok(res, grn);
  });

  const buildGrnLines = (grnId: string, rawLines: any[]) =>
    (rawLines || []).map((ln: any) => {
      const prod = db.products.find((p: any) => p.id === ln.productId);
      const unit = db.units.find((u: any) => u.id === ln.unitId);
      const delivered = Number(ln.deliveredQuantity ?? ln.receivedQty ?? ln.acceptedQuantity ?? 0);
      const accepted = Number(ln.acceptedQuantity ?? ln.acceptedQty ?? delivered);
      const rejected = Number(ln.rejectedQuantity ?? ln.rejectedQty ?? Math.max(0, delivered - accepted));
      const damaged = Number(ln.damagedQuantity || 0);
      const unitCost = Number(ln.unitCost ?? prod?.purchasePrice ?? 0);
      return {
        id: ln.id || crypto.randomUUID(),
        tenantId: TENANT_ID,
        goodsReceivedNoteId: grnId,
        purchaseOrderItemId: ln.purchaseOrderItemId,
        productId: ln.productId || prod?.id || '',
        productVariantId: ln.productVariantId,
        variantName: ln.variantName,
        productName: ln.productName || prod?.name || 'Item',
        sku: ln.sku || prod?.sku || '',
        isSerialProduct: Boolean(prod?.hasSerialNumber || ln.isSerialProduct || (ln.serialNumbers || []).length > 0),
        unitId: ln.unitId || prod?.unitId || UNIT_PCS_ID,
        unitName: ln.unitName || unit?.name || prod?.unitName || 'Pcs',
        orderedQuantity: Number(ln.orderedQuantity ?? ln.orderedQty ?? delivered),
        deliveredQuantity: delivered,
        acceptedQuantity: accepted,
        rejectedQuantity: rejected,
        damagedQuantity: damaged,
        unitCost,
        discountType: ln.discountType || 'fixed',
        discountValue: Number(ln.discountValue || 0),
        taxType: ln.taxType || 'percentage',
        taxValue: Number(ln.taxValue || 0),
        lineTotal: Number(ln.lineTotal ?? round2(accepted * unitCost)),
        batchNumber: ln.batchNumber,
        lotNumber: ln.lotNumber,
        manufacturingDate: ln.manufacturingDate,
        expiryDate: ln.expiryDate,
        serialNumbers: Array.isArray(ln.serialNumbers) ? ln.serialNumbers : [],
        storageLocation: ln.storageLocation,
        remarks: ln.remarks || '',
        createdAt: new Date().toISOString(),
      };
    });

  router.post('/purchasing/grn', (req, res) => {
    try {
      const id = runPurchasingTransaction(() => {
        const rawLines = req.body?.lines || req.body?.items || [];
        if (!Array.isArray(rawLines) || rawLines.length === 0) {
          throw new HttpValidationError(400, 'At least one received item line is required.');
        }
        const po: any = req.body?.purchaseOrderId
          ? db.purchaseOrders.find((o: any) => o.id === req.body.purchaseOrderId && !o.isDeleted)
          : null;
        if (req.body?.purchaseOrderId && !po) {
          throw new HttpValidationError(404, 'Linked Purchase Order not found.');
        }
        if (po && ['Cancelled', 'Rejected'].includes(po.status)) {
          throw new HttpValidationError(400, `Cannot receive goods against a ${po.status} Purchase Order.`);
        }
        const supplier =
          db.suppliers.find((s: any) => s.id === (req.body?.supplierId || po?.supplierId)) || db.suppliers[0];
        const wh = db.warehouses.find((w: any) => w.id === (req.body?.warehouseId || po?.warehouseId)) || db.warehouses[0];

        const grnId = crypto.randomUUID();
        const grnNumber = String(req.body?.grnNumber || '').trim() || `GRN-2026-${String(db.grns.length + 1).padStart(4, '0')}`;
        const lines = buildGrnLines(grnId, rawLines);
        for (const l of lines) {
          if (l.deliveredQuantity <= 0) throw new HttpValidationError(400, `Delivered quantity for ${l.productName} must be greater than zero.`);
          if (l.acceptedQuantity < 0 || l.rejectedQuantity < 0) throw new HttpValidationError(400, 'Accepted/Rejected quantities cannot be negative.');
          if (l.acceptedQuantity + l.rejectedQuantity > l.deliveredQuantity) {
            throw new HttpValidationError(400, `Accepted + Rejected qty cannot exceed Delivered qty for ${l.productName}.`);
          }
        }

        const totalReceivedQty = lines.reduce((s, l) => s + l.deliveredQuantity, 0);
        const totalAcceptedQty = lines.reduce((s, l) => s + l.acceptedQuantity, 0);
        const totalRejectedQty = lines.reduce((s, l) => s + l.rejectedQuantity, 0);
        const inspectionStatus =
          req.body?.inspectionStatus ||
          (totalRejectedQty === 0 ? 'Passed' : totalAcceptedQty > 0 ? 'PartialPass' : 'Failed');
        const status = req.body?.status || 'Approved';
        const subTotal = Number(req.body?.subTotal ?? round2(lines.reduce((s, l) => s + l.acceptedQuantity * l.unitCost, 0)));
        const grandTotal = Number(req.body?.grandTotal ?? subTotal);

        const grn: any = {
          id: grnId,
          tenantId: TENANT_ID,
          companyId: req.body?.companyId || COMPANY_ID,
          branchId: req.body?.branchId || po?.branchId || HQ_BRANCH_ID,
          warehouseId: wh?.id || WAREHOUSE_1_ID,
          warehouseName: wh?.name || 'Central Dhaka Main Warehouse',
          supplierId: supplier?.id,
          supplierName: supplier?.name || 'Supplier',
          purchaseOrderId: po?.id,
          poNumber: po?.poNumber || req.body?.poNumber || '',
          rfqId: po?.rfqId,
          rfqCode: po?.rfqCode,
          csId: po?.csId,
          csNumber: po?.csNumber,
          requisitionId: po?.requisitionId,
          requisitionNo: po?.requisitionNo,
          grnNumber,
          challanNumber: req.body?.challanNumber || '',
          supplierInvoiceNo: req.body?.supplierInvoiceNo || '',
          receivedDate: dateOnlyStr(req.body?.receivedDate),
          receivedBy: req.body?.receivedBy || 'usr-admin',
          receivedByName: req.body?.receivedByName || 'Tariqul Islam',
          totalReceivedQty,
          totalAcceptedQty,
          totalRejectedQty,
          inspectionStatus,
          status,
          subTotal,
          totalDiscount: Number(req.body?.totalDiscount || 0),
          totalTax: Number(req.body?.totalTax || 0),
          shippingCost: Number(req.body?.shippingCost || 0),
          grandTotal,
          stockApplied: false,
          notes: req.body?.notes || '',
          isDeleted: false,
          createdAt: new Date().toISOString(),
          lines,
          items: lines.map((l) => ({
            id: l.id,
            productId: l.productId,
            productName: l.productName,
            orderedQty: l.orderedQuantity,
            receivedQty: l.deliveredQuantity,
            acceptedQty: l.acceptedQuantity,
            rejectedQty: l.rejectedQuantity,
          })),
        };

        if (status === 'Approved') {
          applyGrnInventoryAndPo(grn);
        } else {
          upsertPendingApproval('GoodsReceivedNote', grnId, grnNumber, `GRN for ${grn.supplierName}`, grn.receivedByName, grandTotal);
        }

        db.grns.unshift(grn);
        addAuditLog('GoodsReceivedNote', grnId, grnNumber, 'Create', `Created GRN ${grnNumber} (${totalAcceptedQty} accepted, ${totalRejectedQty} rejected)`);
        return grnId;
      });
      return ok(res, id, 'Goods Received Note created and inventory updated.');
    } catch (err: any) {
      return fail(res, err?.status || 400, err?.message || 'Failed to create GRN.');
    }
  });

  router.put('/purchasing/grn/:id', (req, res) => {
    const idx = db.grns.findIndex((g: any) => g.id === req.params.id && !g.isDeleted);
    if (idx < 0) return fail(res, 404, 'GRN not found.');
    const existing: any = db.grns[idx];
    const lines = req.body?.lines ? buildGrnLines(existing.id, req.body.lines) : existing.lines;
    const totalReceivedQty = lines.reduce((s: number, l: any) => s + Number(l.deliveredQuantity || 0), 0);
    const totalAcceptedQty = lines.reduce((s: number, l: any) => s + Number(l.acceptedQuantity || 0), 0);
    const totalRejectedQty = lines.reduce((s: number, l: any) => s + Number(l.rejectedQuantity || 0), 0);
    db.grns[idx] = {
      ...existing,
      ...req.body,
      lines,
      totalReceivedQty,
      totalAcceptedQty,
      totalRejectedQty,
    };
    addAuditLog('GoodsReceivedNote', existing.id, existing.grnNumber, 'Update', `Updated GRN ${existing.grnNumber}`);
    return ok(res, true, 'GRN updated.');
  });

  router.post('/purchasing/grn/:id/approve', (req, res) => {
    try {
      runPurchasingTransaction(() => {
        const grn: any = db.grns.find((g: any) => g.id === req.params.id && !g.isDeleted);
        if (!grn) throw new HttpValidationError(404, 'GRN not found.');
        grn.status = 'Approved';
        applyGrnInventoryAndPo(grn);
        resolveApprovalDecision('GoodsReceivedNote', grn.id, grn.grnNumber, 'Approved', `Approved GRN ${grn.grnNumber}`);
        addAuditLog('GoodsReceivedNote', grn.id, grn.grnNumber, 'Approve', `Approved GRN ${grn.grnNumber} and updated warehouse stock`);
      });
      return ok(res, true, 'GRN approved and warehouse stock updated.');
    } catch (err: any) {
      return fail(res, err?.status || 400, err?.message || 'Failed to approve GRN.');
    }
  });

  router.delete('/purchasing/grn/:id', (req, res) => {
    const grn: any = db.grns.find((g: any) => g.id === req.params.id && !g.isDeleted);
    if (!grn) return fail(res, 404, 'GRN not found.');
    grn.isDeleted = true;
    grn.deletedAt = new Date().toISOString();
    return ok(res, true, 'GRN deleted.');
  });

  router.delete('/purchasing/grn/:id/permanent', (req, res) => {
    const idx = db.grns.findIndex((g: any) => g.id === req.params.id);
    if (idx < 0) return fail(res, 404, 'GRN not found.');
    db.grns.splice(idx, 1);
    return ok(res, true, 'GRN permanently deleted.');
  });

  // --- PURCHASE BILLS / DIRECT PURCHASES ---
  const createThreeWayMatchRecord = (purchase: any) => {
    if (!purchase.purchaseOrderId && !purchase.goodsReceivedNoteId) return;
    const po: any = purchase.purchaseOrderId
      ? db.purchaseOrders.find((o: any) => o.id === purchase.purchaseOrderId)
      : null;
    const grn: any = purchase.goodsReceivedNoteId
      ? db.grns.find((g: any) => g.id === purchase.goodsReceivedNoteId)
      : db.grns.find((g: any) => !g.isDeleted && g.purchaseOrderId === purchase.purchaseOrderId);
    const poQty = Number(po?.totalOrderedQty ?? po?.poQty ?? 0);
    const grnQty = Number(grn?.totalAcceptedQty ?? po?.totalReceivedQty ?? 0);
    const invQty = Number(purchase.totalQty || 0);
    const poTotal = Number(po?.totalAmount ?? 0);
    const invTotal = Number(purchase.grandTotal || 0);
    const variance = round2(invTotal - poTotal);
    const qtyMatched = !po || (!grn ? invQty === poQty : invQty === grnQty && grnQty <= poQty);
    const matchStatus = po && grn && qtyMatched && Math.abs(variance) <= 0.01 ? 'Matched' : !grn && po ? 'PendingGRN' : 'VarianceDetected';

    const existing = db.threeWayMatches.find((m: any) => m.purchaseBillId === purchase.id);
    const record = {
      id: existing?.id || crypto.randomUUID(),
      tenantId: TENANT_ID,
      companyId: COMPANY_ID,
      purchaseOrderId: po?.id || '',
      poNumber: po?.poNumber || purchase.poNumber || '-',
      rfqId: po?.rfqId,
      rfqCode: po?.rfqCode,
      csId: po?.csId,
      csNumber: po?.csNumber,
      requisitionId: po?.requisitionId,
      requisitionNo: po?.requisitionNo,
      goodsReceivedNoteId: grn?.id,
      grnNumber: grn?.grnNumber || purchase.grnNumber || '-',
      purchaseBillId: purchase.id,
      billNumber: purchase.invoiceNo || purchase.invoiceNumber,
      supplierName: purchase.supplierName,
      matchStatus,
      poQuantity: poQty,
      grnQuantity: grnQty,
      invoicedQuantity: invQty,
      poUnitCost: poQty > 0 ? round2(poTotal / poQty) : 0,
      invoicedUnitCost: invQty > 0 ? round2(invTotal / invQty) : 0,
      poTotalAmount: poTotal,
      invoicedTotalAmount: invTotal,
      varianceAmount: variance,
      toleranceAllowed: 0,
      isVarianceApproved: matchStatus === 'Matched',
      auditNotes: matchStatus === 'Matched' ? 'Auto-matched PO, GRN & Bill.' : `Variance detected: qty (${poQty}/${grnQty}/${invQty}), amount diff ৳${variance}`,
      createdAt: new Date().toISOString(),
    };
    if (existing) Object.assign(existing, record);
    else db.threeWayMatches.unshift(record);
    if (po) {
      po.billAmount = round2(Number(po.billAmount || 0) + invTotal);
      po.matchStatus = matchStatus;
    }
  };

  const filterPurchases = (req: Request) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toLowerCase();
    const paymentStatus = String(req.query.paymentStatus || '').trim().toLowerCase();
    const supplierId = String(req.query.supplierId || '').trim();
    const warehouseId = String(req.query.warehouseId || '').trim();
    return db.purchases.filter((p: any) => {
      if (p.isDeleted) return false;
      if (!inDateWindow(p.purchaseDate || p.createdAt, req.query.fromDate, req.query.toDate)) return false;
      if (status && status !== 'all' && String(p.purchaseStatus || p.status || '').toLowerCase() !== status) return false;
      if (paymentStatus && paymentStatus !== 'all' && String(p.paymentStatus || '').toLowerCase() !== paymentStatus) return false;
      if (supplierId && p.supplierId !== supplierId) return false;
      if (warehouseId && p.warehouseId !== warehouseId) return false;
      if (search && !`${p.invoiceNo || p.invoiceNumber} ${p.purchaseNumber} ${p.supplierName} ${p.poNumber || ''}`.toLowerCase().includes(search)) return false;
      return true;
    });
  };

  router.get('/purchasing/purchases/export', (req, res) => {
    const format = String(req.query.format || 'xlsx').toLowerCase() === 'csv' ? 'csv' : 'xlsx';
    const list = filterPurchases(req);
    const buf = exportRowsToBuffer(
      [
        { key: 'invoiceNo', label: 'Invoice No' },
        { key: 'purchaseDate', label: 'Bill Date' },
        { key: 'supplierName', label: 'Supplier' },
        { key: 'poNumber', label: 'PO Ref' },
        { key: 'totalQty', label: 'Qty' },
        { key: 'grandTotal', label: 'Grand Total' },
        { key: 'paidAmount', label: 'Paid Amount' },
        { key: 'dueAmount', label: 'Due Amount' },
        { key: 'paymentStatus', label: 'Payment Status' },
      ],
      list,
      'Purchase_Bills',
      format
    );
    res.setHeader('Content-Type', format === 'csv' ? 'text/csv; charset=utf-8' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="purchase_bills.${format}"`);
    return res.send(buf);
  });

  router.get('/purchasing/purchases', (req, res) => {
    const items = filterPurchases(req);
    const allActive = db.purchases.filter((p: any) => !p.isDeleted);
    return ok(res, {
      items,
      kpi: {
        totalPurchases: allActive.length,
        totalGrandTotal: round2(allActive.reduce((s: number, p: any) => s + Number(p.grandTotal || 0), 0)),
        totalPaid: round2(allActive.reduce((s: number, p: any) => s + Number(p.paidAmount || 0), 0)),
        totalDue: round2(allActive.reduce((s: number, p: any) => s + Number(p.dueAmount || 0), 0)),
        completedCount: allActive.filter((p: any) => String(p.purchaseStatus || p.status).toLowerCase() === 'completed').length,
        pendingCount: allActive.filter((p: any) => String(p.purchaseStatus || p.status).toLowerCase() === 'pending').length,
        inProgressCount: allActive.filter((p: any) => String(p.purchaseStatus || p.status).toLowerCase() === 'ordered').length,
      },
    });
  });

  router.get('/purchasing/purchases/:id/print', (req, res) => {
    const p: any = db.purchases.find((x: any) => x.id === req.params.id && !x.isDeleted);
    if (!p) return fail(res, 404, 'Purchase invoice not found.');
    const payments = db.purchasePayments.filter((pay: any) => !pay.isDeleted && pay.purchaseId === p.id);
    return ok(res, { voucherTitle: 'PURCHASE BILL / VOUCHER', ...p, payments });
  });

  router.get('/purchasing/purchases/:id', (req, res) => {
    const p: any = db.purchases.find((x: any) => x.id === req.params.id && !x.isDeleted);
    if (!p) return fail(res, 404, 'Purchase invoice not found.');
    const payments = db.purchasePayments.filter((pay: any) => !pay.isDeleted && pay.purchaseId === p.id);
    return ok(res, { ...p, payments });
  });

  const buildPurchaseItems = (purchaseId: string, defaultWarehouseId: string, rawItems: any[]) =>
    (rawItems || []).map((it: any) => {
      const prod = db.products.find((p: any) => p.id === it.productId);
      const unit = db.units.find((u: any) => u.id === it.unitId);
      const wh = db.warehouses.find((w: any) => w.id === (it.warehouseId || defaultWarehouseId)) || db.warehouses[0];
      const qty = Number(it.quantity || 1);
      const unitCost = Number(it.unitCost ?? prod?.purchasePrice ?? 0);
      return {
        id: it.id || crypto.randomUUID(),
        tenantId: TENANT_ID,
        purchaseId,
        warehouseId: wh?.id || WAREHOUSE_1_ID,
        warehouseName: wh?.name || 'Central Dhaka Main Warehouse',
        productId: it.productId || prod?.id || '',
        productVariantId: it.productVariantId,
        quantity: qty,
        unitCost,
        unitId: it.unitId || prod?.unitId || UNIT_PCS_ID,
        unitName: it.unitName || unit?.name || prod?.unitName || 'Pcs',
        discountType: it.discountType || 'fixed',
        discountValue: Number(it.discountValue || 0),
        totalDiscount: Number(it.totalDiscount || 0),
        taxType: it.taxType || 'percentage',
        taxValue: Number(it.taxValue || 0),
        totalTax: Number(it.totalTax || 0),
        total: Number(it.total ?? round2(qty * unitCost)),
        batchNumber: it.batchNumber,
        expiryDate: it.expiryDate,
        isWarranty: Boolean(it.isWarranty),
        warrantyMonths: Number(it.warrantyMonths || 0),
        serialNumbers: Array.isArray(it.serialNumbers) ? it.serialNumbers : [],
        productName: it.productName || prod?.name || 'Product Item',
        productCode: it.productCode || prod?.code || '',
        sku: it.sku || prod?.sku || '',
      };
    });

  router.post('/purchasing/purchases', (req, res) => {
    try {
      const id = runPurchasingTransaction(() => {
        const sup = db.suppliers.find((s: any) => s.id === req.body?.supplierId);
        if (!sup) throw new HttpValidationError(400, 'Valid supplierId is required.');
        const rawItems = req.body?.items || [];
        if (!Array.isArray(rawItems) || rawItems.length === 0) {
          throw new HttpValidationError(400, 'At least one purchase bill line item is required.');
        }

        const po: any = req.body?.purchaseOrderId
          ? db.purchaseOrders.find((o: any) => o.id === req.body.purchaseOrderId && !o.isDeleted)
          : null;
        if (req.body?.purchaseOrderId && !po) {
          throw new HttpValidationError(404, 'Linked Purchase Order not found.');
        }
        if (po && ['Cancelled', 'Rejected', 'Draft'].includes(po.status)) {
          throw new HttpValidationError(400, `Cannot bill against PO in '${po.status}' status.`);
        }
        const grn: any = req.body?.goodsReceivedNoteId
          ? db.grns.find((g: any) => g.id === req.body.goodsReceivedNoteId && !g.isDeleted)
          : null;

        const purchaseId = crypto.randomUUID();
        const invoiceNo = String(req.body?.invoiceNo || req.body?.invoiceNumber || '').trim() || `BILL-2026-${String(db.purchases.length + 1).padStart(4, '0')}`;
        const dupInv = db.purchases.find(
          (p: any) => !p.isDeleted && p.supplierId === sup.id && String(p.invoiceNo || p.invoiceNumber).toLowerCase() === invoiceNo.toLowerCase()
        );
        if (dupInv) throw new HttpValidationError(400, `Duplicate invoice '${invoiceNo}' for supplier ${sup.name}.`);

        const wh = db.warehouses.find((w: any) => w.id === (req.body?.warehouseId || grn?.warehouseId || po?.warehouseId)) || db.warehouses[0];
        const br = db.branches.find((b: any) => b.id === (req.body?.branchId || wh?.branchId || po?.branchId)) || db.branches[0];
        const items = buildPurchaseItems(purchaseId, wh?.id || WAREHOUSE_1_ID, rawItems);
        const totalQty = Number(req.body?.totalQty ?? items.reduce((s, i) => s + i.quantity, 0));
        const subTotal = Number(req.body?.subTotal ?? round2(items.reduce((s, i) => s + i.quantity * i.unitCost, 0)));
        const totalDiscount = Number(req.body?.totalDiscount ?? round2(items.reduce((s, i) => s + i.totalDiscount, 0)));
        const totalTax = Number(req.body?.totalTax ?? round2(items.reduce((s, i) => s + i.totalTax, 0)));
        const shippingCost = Number(req.body?.shippingCost ?? 0);
        const grandTotal = Number(req.body?.grandTotal ?? round2(subTotal - totalDiscount + totalTax + shippingCost));

        const initialPayments: any[] = [];
        if (req.body?.payment && Number(req.body.payment.amount || 0) > 0) initialPayments.push(req.body.payment);
        if (Array.isArray(req.body?.payments)) {
          req.body.payments.forEach((py: any) => {
            if (Number(py?.amount || 0) > 0) initialPayments.push(py);
          });
        }
        const paidAmount = round2(initialPayments.reduce((s, py) => s + Number(py.amount || 0), 0));
        if (paidAmount > grandTotal + 0.01) {
          throw new HttpValidationError(400, `Initial payment (৳${paidAmount}) cannot exceed bill grand total (৳${grandTotal}).`);
        }
        const dueAmount = Math.max(0, round2(grandTotal - paidAmount));
        const paymentStatus = dueAmount <= 0.01 ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid';
        const purchaseStatus = String(req.body?.purchaseStatus || 'completed').toLowerCase();

        // Direct stock update only when NOT referencing an already-received GRN and purchase is completed/received
        if (!grn && purchaseStatus === 'completed') {
          for (const it of items) {
            adjustWarehouseStock(it.productId, it.warehouseId, it.quantity);
            registerSerialBatch(it.productId, it.warehouseId, it.serialNumbers, invoiceNo);
          }
        }

        const purchase: any = {
          id: purchaseId,
          tenantId: TENANT_ID,
          companyId: req.body?.companyId || COMPANY_ID,
          branchId: br?.id || HQ_BRANCH_ID,
          branchName: br?.name || 'Dhaka Corporate HQ & Showroom',
          warehouseId: wh?.id || WAREHOUSE_1_ID,
          warehouseName: wh?.name || 'Central Dhaka Main Warehouse',
          supplierId: sup.id,
          supplierName: sup.name,
          supplierPhone: sup.phone,
          supplierEmail: sup.email,
          supplierAddress: sup.address,
          purchaseOrderId: po?.id,
          poNumber: po?.poNumber,
          goodsReceivedNoteId: grn?.id,
          grnNumber: grn?.grnNumber,
          invoiceNo,
          invoiceNumber: invoiceNo,
          purchaseNumber: `PUR-2026-${String(db.purchases.length + 1).padStart(4, '0')}`,
          purchaseDate: dateOnlyStr(req.body?.purchaseDate),
          dueDate: dateOnlyStr(new Date(Date.now() + Number(sup.creditDays || 30) * 86400000)),
          subTotal,
          totalDiscount,
          totalTax,
          shippingCost,
          grandTotal,
          totalQty,
          paidAmount,
          dueAmount,
          paymentStatus,
          purchaseStatus,
          status: purchaseStatus === 'completed' ? 'Completed' : 'Pending',
          notes: req.body?.notes || '',
          documentUrl: req.body?.documentUrl || '',
          itemCount: items.length,
          isDeleted: false,
          createdAt: new Date().toISOString(),
          items,
        };
        db.purchases.unshift(purchase);

        syncSupplierOutstanding(sup.id, dueAmount);

        initialPayments.forEach((py) => {
          db.purchasePayments.unshift({
            id: crypto.randomUUID(),
            tenantId: TENANT_ID,
            paymentNumber: `PAY-2026-${String(db.purchasePayments.length + 1).padStart(4, '0')}`,
            purchaseId,
            invoiceNo,
            invoiceNumber: invoiceNo,
            purchaseDate: purchase.purchaseDate,
            supplierId: sup.id,
            supplierName: sup.name,
            paymentMethod: py.paymentMethod || 'Cash',
            paymentDate: dateOnlyStr(py.paymentDate || purchase.purchaseDate),
            amount: round2(Number(py.amount)),
            referenceNo: py.referenceNo || '',
            reference: py.referenceNo || '',
            note: py.note || `Initial payment for ${invoiceNo}`,
            invoiceGrandTotal: grandTotal,
            invoicePaidAmount: paidAmount,
            invoiceDueAmount: dueAmount,
            invoicePaymentStatus: paymentStatus,
            status: 'Posted',
            isDeleted: false,
            createdAt: new Date().toISOString(),
          });
        });

        createThreeWayMatchRecord(purchase);
        addAuditLog('Purchase', purchaseId, invoiceNo, 'Create', `Created purchase bill ${invoiceNo} (৳${grandTotal.toLocaleString()})`);
        return purchaseId;
      });
      return ok(res, id, 'Purchase invoice recorded successfully.');
    } catch (err: any) {
      return fail(res, err?.status || 400, err?.message || 'Failed to record purchase invoice.');
    }
  });

  router.put('/purchasing/purchases/:id', (req, res) => {
    try {
      runPurchasingTransaction(() => {
        const idx = db.purchases.findIndex((p: any) => p.id === req.params.id && !p.isDeleted);
        if (idx < 0) throw new HttpValidationError(404, 'Purchase invoice not found.');
        const existing: any = db.purchases[idx];
        const prevDue = Number(existing.dueAmount || 0);
        const sup = req.body?.supplierId ? db.suppliers.find((s: any) => s.id === req.body.supplierId) : null;
        const items = req.body?.items ? buildPurchaseItems(existing.id, existing.warehouseId, req.body.items) : existing.items;
        const grandTotal = Number(req.body?.grandTotal ?? existing.grandTotal);
        const paidAmount = Number(existing.paidAmount || 0);
        const nextDue = Math.max(0, round2(grandTotal - paidAmount));
        const paymentStatus = nextDue <= 0.01 ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid';

        db.purchases[idx] = {
          ...existing,
          ...req.body,
          supplierName: sup?.name || existing.supplierName,
          items,
          itemCount: items.length,
          grandTotal,
          dueAmount: nextDue,
          paymentStatus,
        };
        if (existing.supplierId === (sup?.id || existing.supplierId)) {
          syncSupplierOutstanding(existing.supplierId, nextDue - prevDue);
        } else {
          syncSupplierOutstanding(existing.supplierId, -prevDue);
          if (sup) syncSupplierOutstanding(sup.id, nextDue);
        }
        createThreeWayMatchRecord(db.purchases[idx]);
        addAuditLog('Purchase', existing.id, existing.invoiceNo, 'Update', `Updated bill ${existing.invoiceNo}`);
      });
      return ok(res, true, 'Purchase invoice updated.');
    } catch (err: any) {
      return fail(res, err?.status || 400, err?.message || 'Failed to update purchase invoice.');
    }
  });

  const applyPaymentToPurchase = (purchase: any, body: any) => {
    const amount = round2(Number(body?.amount || 0));
    if (amount <= 0) throw new HttpValidationError(400, 'Payment amount must be greater than zero.');
    if (amount > Number(purchase.dueAmount || 0) + 0.01) {
      throw new HttpValidationError(400, `Payment amount (৳${amount}) exceeds invoice due balance (৳${purchase.dueAmount}).`);
    }
    const refNo = String(body?.referenceNo || '').trim();
    if (refNo) {
      const dupRef = db.purchasePayments.find(
        (p: any) => !p.isDeleted && p.purchaseId === purchase.id && String(p.referenceNo || '').toLowerCase() === refNo.toLowerCase()
      );
      if (dupRef) throw new HttpValidationError(400, `Duplicate payment reference '${refNo}' detected for ${purchase.invoiceNo}.`);
    }

    purchase.paidAmount = round2(Number(purchase.paidAmount || 0) + amount);
    purchase.dueAmount = Math.max(0, round2(Number(purchase.grandTotal || 0) - purchase.paidAmount));
    purchase.paymentStatus = purchase.dueAmount <= 0.01 ? 'paid' : purchase.paidAmount > 0 ? 'partial' : 'unpaid';
    syncSupplierOutstanding(purchase.supplierId, -amount);

    const voucher = {
      id: crypto.randomUUID(),
      tenantId: TENANT_ID,
      paymentNumber: `PAY-2026-${String(db.purchasePayments.length + 1).padStart(4, '0')}`,
      purchaseId: purchase.id,
      invoiceNo: purchase.invoiceNo || purchase.invoiceNumber,
      invoiceNumber: purchase.invoiceNo || purchase.invoiceNumber,
      purchaseDate: purchase.purchaseDate,
      supplierId: purchase.supplierId,
      supplierName: purchase.supplierName,
      paymentMethod: body?.paymentMethod || 'Cash',
      paymentDate: dateOnlyStr(body?.paymentDate),
      amount,
      referenceNo: refNo,
      reference: refNo,
      note: body?.note || '',
      invoiceGrandTotal: Number(purchase.grandTotal || 0),
      invoicePaidAmount: purchase.paidAmount,
      invoiceDueAmount: purchase.dueAmount,
      invoicePaymentStatus: purchase.paymentStatus,
      status: 'Posted',
      isDeleted: false,
      createdAt: new Date().toISOString(),
    };
    db.purchasePayments.unshift(voucher);
    addAuditLog('PurchasePayment', voucher.id, voucher.paymentNumber, 'Payment', `Disbursed ৳${amount.toLocaleString()} against ${purchase.invoiceNo}`);
    return voucher.id;
  };

  router.post('/purchasing/purchases/:id/payments', (req, res) => {
    try {
      runPurchasingTransaction(() => {
        const purchase: any = db.purchases.find((p: any) => p.id === req.params.id && !p.isDeleted);
        if (!purchase) throw new HttpValidationError(404, 'Purchase invoice not found.');
        applyPaymentToPurchase(purchase, req.body);
      });
      return ok(res, true, 'Payment recorded successfully.');
    } catch (err: any) {
      return fail(res, err?.status || 400, err?.message || 'Failed to record payment.');
    }
  });

  router.post('/purchasing/purchases/:id/status', (req, res) => {
    const p: any = db.purchases.find((x: any) => x.id === req.params.id && !x.isDeleted);
    if (!p) return fail(res, 404, 'Purchase invoice not found.');
    const nextStatus = String(req.body?.status || '').toLowerCase();
    p.purchaseStatus = nextStatus;
    p.status = nextStatus === 'completed' ? 'Completed' : nextStatus === 'cancelled' ? 'Cancelled' : 'Pending';
    return ok(res, true, 'Purchase status updated.');
  });

  router.post('/purchasing/purchases/:id/complete', (req, res) => {
    const p: any = db.purchases.find((x: any) => x.id === req.params.id && !x.isDeleted);
    if (!p) return fail(res, 404, 'Purchase invoice not found.');
    p.purchaseStatus = 'completed';
    p.status = 'Completed';
    return ok(res, true, 'Purchase invoice completed.');
  });

  router.post('/purchasing/purchases/:id/cancel', (req, res) => {
    const p: any = db.purchases.find((x: any) => x.id === req.params.id && !x.isDeleted);
    if (!p) return fail(res, 404, 'Purchase invoice not found.');
    if (p.purchaseStatus !== 'cancelled') {
      syncSupplierOutstanding(p.supplierId, -Number(p.dueAmount || 0));
      p.purchaseStatus = 'cancelled';
      p.status = 'Cancelled';
      p.dueAmount = 0;
    }
    addAuditLog('Purchase', p.id, p.invoiceNo, 'Cancel', `Cancelled bill ${p.invoiceNo}`);
    return ok(res, true, 'Purchase invoice cancelled.');
  });

  router.delete('/purchasing/purchases/:id', (req, res) => {
    const p: any = db.purchases.find((x: any) => x.id === req.params.id && !x.isDeleted);
    if (!p) return fail(res, 404, 'Purchase invoice not found.');
    syncSupplierOutstanding(p.supplierId, -Number(p.dueAmount || 0));
    p.isDeleted = true;
    p.deletedAt = new Date().toISOString();
    addAuditLog('Purchase', p.id, p.invoiceNo, 'Delete', `Soft-deleted bill ${p.invoiceNo}`);
    return ok(res, true, 'Purchase invoice deleted.');
  });

  router.delete('/purchasing/purchases/:id/permanent', (req, res) => {
    const idx = db.purchases.findIndex((x: any) => x.id === req.params.id);
    if (idx < 0) return fail(res, 404, 'Purchase invoice not found.');
    const [removed] = db.purchases.splice(idx, 1);
    if (!removed.isDeleted) syncSupplierOutstanding(removed.supplierId, -Number(removed.dueAmount || 0));
    return ok(res, true, 'Purchase invoice permanently deleted.');
  });

  // --- PURCHASE PAYMENTS & SUPPLIER DUES ---
  const filterPayments = (req: Request) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const supplierId = String(req.query.supplierId || '').trim();
    const paymentMethod = String(req.query.paymentMethod || '').trim().toLowerCase();
    return db.purchasePayments.filter((p: any) => {
      if (p.isDeleted) return false;
      if (!inDateWindow(p.paymentDate || p.createdAt, req.query.fromDate, req.query.toDate)) return false;
      if (supplierId && p.supplierId !== supplierId) return false;
      if (paymentMethod && paymentMethod !== 'all' && String(p.paymentMethod || '').toLowerCase() !== paymentMethod) return false;
      if (search && !`${p.paymentNumber || ''} ${p.invoiceNo || p.invoiceNumber || ''} ${p.supplierName || ''} ${p.referenceNo || ''}`.toLowerCase().includes(search)) return false;
      return true;
    });
  };

  router.get('/purchasing/payments/export', (req, res) => {
    const format = String(req.query.format || 'xlsx').toLowerCase() === 'csv' ? 'csv' : 'xlsx';
    const list = filterPayments(req);
    const buf = exportRowsToBuffer(
      [
        { key: 'paymentNumber', label: 'Voucher No' },
        { key: 'paymentDate', label: 'Payment Date' },
        { key: 'supplierName', label: 'Supplier' },
        { key: 'invoiceNo', label: 'Invoice No' },
        { key: 'paymentMethod', label: 'Method' },
        { key: 'referenceNo', label: 'Reference' },
        { key: 'amount', label: 'Paid Amount (BDT)' },
      ],
      list,
      'Purchase_Payments',
      format
    );
    res.setHeader('Content-Type', format === 'csv' ? 'text/csv; charset=utf-8' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="purchase_payments.${format}"`);
    return res.send(buf);
  });

  router.get('/purchasing/payments/due-invoices', (req, res) => {
    const supplierId = String(req.query.supplierId || '').trim();
    const list = db.purchases
      .filter((p: any) => !p.isDeleted && Number(p.dueAmount || 0) > 0 && (!supplierId || p.supplierId === supplierId))
      .map((p: any) => ({
        id: p.id,
        invoiceNo: p.invoiceNo || p.invoiceNumber,
        purchaseDate: p.purchaseDate,
        supplierId: p.supplierId,
        supplierName: p.supplierName,
        grandTotal: Number(p.grandTotal || 0),
        paidAmount: Number(p.paidAmount || 0),
        dueAmount: Number(p.dueAmount || 0),
        paymentStatus: p.paymentStatus,
      }));
    return ok(res, list);
  });

  router.get('/purchasing/payments/supplier-dues', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const rows = db.suppliers
      .filter((s: any) => !s.isDeleted)
      .filter((s: any) => !search || `${s.code} ${s.name} ${s.phone || ''}`.toLowerCase().includes(search))
      .map((s: any) => {
        const sBills = db.purchases.filter((p: any) => !p.isDeleted && p.supplierId === s.id);
        const sPays = db.purchasePayments.filter((py: any) => !py.isDeleted && py.supplierId === s.id);
        const sRets = db.purchaseReturns.filter((r: any) => !r.isDeleted && r.supplierId === s.id && r.status === 'Approved' && r.returnType !== 'exchange');
        const totalAmount = round2(sBills.reduce((sum: number, p: any) => sum + Number(p.grandTotal || 0), 0));
        const paymentAmount = round2(sPays.reduce((sum: number, py: any) => sum + Number(py.amount || 0), 0));
        const returnAmount = round2(sRets.reduce((sum: number, r: any) => sum + Number(r.totalAmount || 0), 0));
        const dueAmount = Number(s.outstandingBalance ?? s.balance ?? Math.max(0, totalAmount - paymentAmount - returnAmount));
        return {
          supplierId: s.id,
          supplierCode: s.code,
          supplierName: s.name,
          mobileNo: s.phone || '-',
          totalAmount,
          returnAmount,
          paymentAmount,
          dueAmount,
          billsCount: sBills.length,
        };
      });
    return ok(res, rows);
  });

  router.get('/purchasing/payments', (req, res) => {
    const items = filterPayments(req).map((py: any) => {
      const inv = db.purchases.find((p: any) => p.id === py.purchaseId);
      return {
        ...py,
        invoiceGrandTotal: Number(inv?.grandTotal ?? py.invoiceGrandTotal ?? 0),
        invoicePaidAmount: Number(inv?.paidAmount ?? py.invoicePaidAmount ?? 0),
        invoiceDueAmount: Number(inv?.dueAmount ?? py.invoiceDueAmount ?? 0),
        invoicePaymentStatus: inv?.paymentStatus ?? py.invoicePaymentStatus ?? 'unpaid',
      };
    });
    const allBills = db.purchases.filter((p: any) => !p.isDeleted);
    const allPays = db.purchasePayments.filter((p: any) => !p.isDeleted);
    return ok(res, {
      items,
      kpi: {
        totalInvoiced: round2(allBills.reduce((s: number, b: any) => s + Number(b.grandTotal || 0), 0)),
        totalPaid: round2(allPays.reduce((s: number, p: any) => s + Number(p.amount || 0), 0)),
        totalDue: round2(allBills.reduce((s: number, b: any) => s + Number(b.dueAmount || 0), 0)),
        totalVouchers: allPays.length,
      },
    });
  });

  router.get('/purchasing/payments/:id/print', (req, res) => {
    const py = db.purchasePayments.find((p: any) => p.id === req.params.id && !p.isDeleted);
    if (!py) return fail(res, 404, 'Payment voucher not found.');
    return ok(res, { voucherTitle: 'PAYMENT MONEY RECEIPT VOUCHER', ...py });
  });

  router.get('/purchasing/payments/:id', (req, res) => {
    const py = db.purchasePayments.find((p: any) => p.id === req.params.id && !p.isDeleted);
    if (!py) return fail(res, 404, 'Payment voucher not found.');
    return ok(res, py);
  });

  router.post('/purchasing/payments', (req, res) => {
    try {
      const id = runPurchasingTransaction(() => {
        const purchase: any = db.purchases.find((p: any) => p.id === req.body?.purchaseId && !p.isDeleted);
        if (!purchase) throw new HttpValidationError(404, 'Target purchase invoice not found.');
        return applyPaymentToPurchase(purchase, req.body);
      });
      return ok(res, id, 'Payment voucher created and supplier balance updated.');
    } catch (err: any) {
      return fail(res, err?.status || 400, err?.message || 'Failed to record payment.');
    }
  });

  router.delete('/purchasing/payments/:id', (req, res) => {
    try {
      runPurchasingTransaction(() => {
        const idx = db.purchasePayments.findIndex((p: any) => p.id === req.params.id && !p.isDeleted);
        if (idx < 0) throw new HttpValidationError(404, 'Payment voucher not found.');
        const py: any = db.purchasePayments[idx];
        const purchase: any = db.purchases.find((b: any) => b.id === py.purchaseId);
        if (purchase && !purchase.isDeleted) {
          purchase.paidAmount = Math.max(0, round2(Number(purchase.paidAmount || 0) - Number(py.amount || 0)));
          purchase.dueAmount = round2(Number(purchase.grandTotal || 0) - purchase.paidAmount);
          purchase.paymentStatus = purchase.dueAmount <= 0.01 ? 'paid' : purchase.paidAmount > 0 ? 'partial' : 'unpaid';
          syncSupplierOutstanding(purchase.supplierId, Number(py.amount || 0));
        }
        py.isDeleted = true;
        py.status = 'Cancelled';
        addAuditLog('PurchasePayment', py.id, py.paymentNumber || py.id, 'Cancel', `Reversed payment ৳${py.amount}`);
      });
      return ok(res, true, 'Payment voucher deleted and balance restored.');
    } catch (err: any) {
      return fail(res, err?.status || 400, err?.message || 'Failed to delete payment voucher.');
    }
  });

  // --- PURCHASE RETURNS ---
  router.get('/purchasing/returns', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toLowerCase();
    const returnType = String(req.query.returnType || '').trim().toLowerCase();
    const supplierId = String(req.query.supplierId || '').trim();
    const list = db.purchaseReturns.filter((r: any) => {
      if (r.isDeleted) return false;
      if (!inDateWindow(r.returnDate || r.createdAt, req.query.fromDate, req.query.toDate)) return false;
      if (status && status !== 'all' && String(r.status || '').toLowerCase() !== status) return false;
      if (returnType && returnType !== 'all' && String(r.returnType || '').toLowerCase() !== returnType) return false;
      if (supplierId && r.supplierId !== supplierId) return false;
      if (search && !`${r.returnNumber} ${r.supplierName || ''} ${r.poNumber || ''} ${r.purchaseInvoiceNo || ''}`.toLowerCase().includes(search)) return false;
      return true;
    });
    return ok(res, list);
  });

  router.get('/purchasing/returns/:id', (req, res) => {
    const r = db.purchaseReturns.find((x: any) => x.id === req.params.id && !x.isDeleted);
    if (!r) return fail(res, 404, 'Purchase return not found.');
    return ok(res, r);
  });

  router.post('/purchasing/returns', (req, res) => {
    const sup = db.suppliers.find((s: any) => s.id === req.body?.supplierId);
    if (!sup) return fail(res, 400, 'Valid supplierId is required.');
    const rawItems = req.body?.items || [];
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return fail(res, 400, 'At least one return item is required.');
    }
    const id = crypto.randomUUID();
    const returnNumber = String(req.body?.returnNumber || '').trim() || `PRT-2026-${String(db.purchaseReturns.length + 1).padStart(4, '0')}`;
    const wh = db.warehouses.find((w: any) => w.id === req.body?.warehouseId) || db.warehouses[0];
    const po = req.body?.purchaseOrderId ? db.purchaseOrders.find((o: any) => o.id === req.body.purchaseOrderId) : null;
    const pur = req.body?.purchaseId ? db.purchases.find((p: any) => p.id === req.body.purchaseId) : null;
    const grn = req.body?.goodsReceivedNoteId ? db.grns.find((g: any) => g.id === req.body.goodsReceivedNoteId) : null;

    const items = rawItems.map((it: any) => {
      const prod = db.products.find((p: any) => p.id === it.productId);
      const unit = db.units.find((u: any) => u.id === it.unitId);
      const qty = Number(it.quantity || 1);
      const unitCost = Number(it.unitCost ?? prod?.purchasePrice ?? 0);
      return {
        id: crypto.randomUUID(),
        returnId: id,
        productId: it.productId || prod?.id || '',
        productVariantId: it.productVariantId,
        productName: it.productName || prod?.name || 'Item',
        sku: it.sku || prod?.sku || '',
        unitId: it.unitId || prod?.unitId || UNIT_PCS_ID,
        unitName: it.unitName || unit?.name || prod?.unitName || 'Pcs',
        quantity: qty,
        unitCost,
        totalAmount: Number(it.totalAmount ?? round2(qty * unitCost)),
        reason: it.reason || 'Quality Issue',
        batchNumber: it.batchNumber,
        lotNumber: it.lotNumber,
        expiryDate: it.expiryDate,
        serialNumbers: Array.isArray(it.serialNumbers) ? it.serialNumbers : [],
      };
    });
    const totalAmount = Number(req.body?.totalAmount ?? round2(items.reduce((s: number, i: any) => s + i.totalAmount, 0)));

    const ret = {
      id,
      tenantId: TENANT_ID,
      companyId: COMPANY_ID,
      returnNumber,
      purchaseOrderId: po?.id,
      poNumber: po?.poNumber,
      purchaseId: pur?.id,
      purchaseInvoiceNo: pur?.invoiceNo || pur?.invoiceNumber,
      goodsReceivedNoteId: grn?.id,
      grnNumber: grn?.grnNumber,
      warehouseId: wh?.id || WAREHOUSE_1_ID,
      warehouseName: wh?.name || 'Central Dhaka Main Warehouse',
      supplierId: sup.id,
      supplierName: sup.name,
      returnDate: dateOnlyStr(req.body?.returnDate),
      returnType: req.body?.returnType || 'credit_note',
      totalAmount,
      status: 'PendingApproval',
      approvalStatus: 'PendingApproval',
      notes: req.body?.notes || '',
      itemsCount: items.length,
      isDeleted: false,
      createdAt: new Date().toISOString(),
      items,
    };
    db.purchaseReturns.unshift(ret);
    upsertPendingApproval('PurchaseReturn', id, returnNumber, `${sup.name} Return`, 'Tariqul Islam', totalAmount);
    addAuditLog('PurchaseReturn', id, returnNumber, 'Create', `Created return ${returnNumber} (৳${totalAmount.toLocaleString()})`);
    return ok(res, id, 'Purchase return submitted for approval.');
  });

  router.post('/purchasing/returns/:id/approve', (req, res) => {
    try {
      runPurchasingTransaction(() => {
        const ret: any = db.purchaseReturns.find((x: any) => x.id === req.params.id && !x.isDeleted);
        if (!ret) throw new HttpValidationError(404, 'Purchase return not found.');
        if (ret.status === 'Approved') return;

        for (const it of ret.items || []) {
          adjustWarehouseStock(it.productId, ret.warehouseId, -Number(it.quantity || 0));
          for (const rawSn of it.serialNumbers || []) {
            const sn = db.productSerials.find((s: any) => s.serialNumber === rawSn);
            if (sn) sn.status = 'Returned';
          }
        }

        if (ret.returnType === 'credit_note' || ret.returnType === 'refund') {
          syncSupplierOutstanding(ret.supplierId, -Number(ret.totalAmount || 0));
          if (ret.purchaseId) {
            const bill: any = db.purchases.find((p: any) => p.id === ret.purchaseId && !p.isDeleted);
            if (bill && Number(bill.dueAmount || 0) > 0) {
              const creditApplied = Math.min(Number(bill.dueAmount || 0), Number(ret.totalAmount || 0));
              bill.dueAmount = Math.max(0, round2(Number(bill.dueAmount || 0) - creditApplied));
              bill.paymentStatus = bill.dueAmount <= 0.01 ? 'paid' : bill.paidAmount > 0 ? 'partial' : 'unpaid';
            }
          }
        }

        ret.status = 'Approved';
        ret.approvalStatus = 'Approved';
        resolveApprovalDecision('PurchaseReturn', ret.id, ret.returnNumber, 'Approved', `Approved return ${ret.returnNumber}`);
        addAuditLog('PurchaseReturn', ret.id, ret.returnNumber, 'Approve', `Approved return ${ret.returnNumber}; adjusted stock & supplier ledger`);
      });
      return ok(res, true, 'Purchase return approved, stock deducted and supplier ledger adjusted.');
    } catch (err: any) {
      return fail(res, err?.status || 400, err?.message || 'Failed to approve purchase return.');
    }
  });

  router.post('/purchasing/returns/:id/reject', (req, res) => {
    const ret: any = db.purchaseReturns.find((x: any) => x.id === req.params.id && !x.isDeleted);
    if (!ret) return fail(res, 404, 'Purchase return not found.');
    ret.status = 'Rejected';
    ret.approvalStatus = 'Rejected';
    ret.rejectionReason = String(req.body?.reason || 'Rejected');
    resolveApprovalDecision('PurchaseReturn', ret.id, ret.returnNumber, 'Rejected', ret.rejectionReason);
    addAuditLog('PurchaseReturn', ret.id, ret.returnNumber, 'Reject', `Rejected return ${ret.returnNumber}: ${ret.rejectionReason}`);
    return ok(res, true, 'Purchase return rejected.');
  });

  router.delete('/purchasing/returns/:id', (req, res) => {
    const ret: any = db.purchaseReturns.find((x: any) => x.id === req.params.id && !x.isDeleted);
    if (!ret) return fail(res, 404, 'Purchase return not found.');
    ret.isDeleted = true;
    ret.deletedAt = new Date().toISOString();
    db.approvalsPending = db.approvalsPending.filter((a: any) => a.documentId !== ret.id);
    return ok(res, true, 'Purchase return deleted.');
  });

  // --- 3-WAY MATCH & IMPORT LCs ---
  router.get('/purchasing/3-way-match/audit', (_req, res) => ok(res, db.threeWayMatches));
  router.get('/purchasing/bills/3-way-match', (_req, res) => ok(res, db.threeWayMatches));
  router.post('/purchasing/bills/match-approve', (req, res) => {
    const m: any = db.threeWayMatches.find((x: any) => x.id === req.body?.id);
    if (!m) return fail(res, 404, 'Three-way match record not found.');
    m.isVarianceApproved = true;
    m.matchStatus = 'Approved';
    m.auditNotes = `${m.auditNotes || ''} [Variance Approved by Tariqul Islam]`.trim();
    addAuditLog('ThreeWayMatch', m.id, m.billNumber || m.poNumber, 'MatchApprove', `Approved variance on ${m.billNumber}`);
    return ok(res, true, '3-Way match variance approved.');
  });
  router.post('/purchasing/3-way-match/audit', (req, res) => {
    const bill: any = db.purchases.find((p: any) => p.id === req.body?.invoiceId && !p.isDeleted);
    if (!bill) return fail(res, 404, 'Invoice not found for 3-Way Match audit.');
    createThreeWayMatchRecord({
      ...bill,
      purchaseOrderId: req.body?.purchaseOrderId || bill.purchaseOrderId,
      goodsReceivedNoteId: req.body?.grnId || bill.goodsReceivedNoteId,
    });
    return ok(res, true, '3-Way Match audit completed.');
  });

  router.get('/purchasing/imports/lcs', (_req, res) => ok(res, db.importLcs));
  router.post('/purchasing/imports/lcs', (req, res) => {
    const lcNumber = String(req.body?.lcNumber || '').trim();
    const bankName = String(req.body?.bankName || '').trim();
    const amount = Number(req.body?.amount || req.body?.amountUsd || 0);
    if (!lcNumber || !bankName || amount <= 0) {
      return fail(res, 400, 'LC Number, Issuing Bank, and positive LC amount are required.');
    }
    const sup = db.suppliers.find((s: any) => s.id === req.body?.supplierId) || db.suppliers[0];
    const id = crypto.randomUUID();
    const item = {
      id,
      tenantId: TENANT_ID,
      companyId: COMPANY_ID,
      lcNumber,
      bankName,
      supplierId: sup?.id || '',
      supplierName: sup?.name || 'Supplier',
      issueDate: dateOnlyStr(req.body?.issueDate),
      expiryDate: dateOnlyStr(req.body?.expiryDate || new Date(Date.now() + 90 * 86400000)),
      amount,
      currency: req.body?.currency || 'USD',
      status: req.body?.status || 'Open',
      notes: req.body?.notes || '',
      createdAt: new Date().toISOString(),
    };
    db.importLcs.unshift(item);
    addAuditLog('ImportLC', id, lcNumber, 'Create', `Opened LC ${lcNumber} (${amount} ${item.currency}) via ${bankName}`);
    return ok(res, id, 'Letter of Credit opened successfully.');
  });

  // --- DASHBOARD SUMMARY, WORKFLOW METRICS & 166 REPORTS ENGINE ---
  router.get('/purchasing/dashboard/summary', (_req, res) => {
    const activeBills = db.purchases.filter((p: any) => !p.isDeleted);
    const activePrs = db.purchaseRequisitions.filter((r: any) => !r.isDeleted);
    const activePos = db.purchaseOrders.filter((o: any) => !o.isDeleted);
    const activeGrns = db.grns.filter((g: any) => !g.isDeleted && g.status === 'Approved');
    const activeReturns = db.purchaseReturns.filter((r: any) => !r.isDeleted);

    const now = new Date();
    const thisMonth = now.toISOString().slice(0, 7);
    const thisYear = String(now.getFullYear());

    const totalPurchaseThisMonth = round2(
      activeBills
        .filter((b: any) => String(b.purchaseDate || b.createdAt).startsWith(thisMonth))
        .reduce((s: number, b: any) => s + Number(b.grandTotal || 0), 0)
    );
    const totalPurchaseThisYear = round2(
      activeBills
        .filter((b: any) => String(b.purchaseDate || b.createdAt).startsWith(thisYear))
        .reduce((s: number, b: any) => s + Number(b.grandTotal || 0), 0)
    );

    const monthMap = new Map<string, number>();
    activeBills.forEach((b: any) => {
      const m = dateOnlyStr(b.purchaseDate || b.createdAt).slice(0, 7);
      monthMap.set(m, (monthMap.get(m) || 0) + Number(b.grandTotal || 0));
    });
    const monthlySpendTrend = Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, amount]) => ({ month, amount: round2(amount) }));

    const dash = buildPurchasingReportsDashboard(db);
    const catTotal = Math.max(1, dash.charts.categoryWise.reduce((s, c) => s + c.value, 0));
    const categoryDistribution = dash.charts.categoryWise.map((c) => ({
      category: c.label,
      total: c.value,
      percentage: Math.round((c.value / catTotal) * 100),
    }));

    return ok(res, {
      totalPurchaseThisMonth,
      totalPurchaseThisYear,
      pendingRequisitions: activePrs.filter((r: any) => ['Pending', 'PendingApproval', 'UnderReview'].includes(r.status)).length,
      pendingPurchaseOrders: activePos.filter((o: any) => ['Draft', 'PendingApproval', 'UnderReview', 'Approved', 'Sent', 'Partial'].includes(o.status)).length,
      pendingApprovals: db.approvalsPending.length,
      totalSupplierOutstanding: round2(db.suppliers.reduce((s: number, sup: any) => s + Number(sup.outstandingBalance ?? sup.balance ?? 0), 0)),
      totalGoodsReceivedQty: activeGrns.reduce((s: number, g: any) => s + Number(g.totalAcceptedQty || 0), 0),
      purchaseReturnValue: round2(activeReturns.reduce((s: number, r: any) => s + Number(r.totalAmount || 0), 0)),
      monthlySpendTrend,
      categoryDistribution,
    });
  });

  router.get('/purchasing/workflow/metrics', (_req, res) =>
    ok(res, {
      pr: db.purchaseRequisitions.filter((r: any) => !r.isDeleted).length,
      rfq: db.rfqs.filter((r: any) => !r.isDeleted).length,
      quotation: db.supplierQuotations.filter((q: any) => !q.isDeleted).length,
      cs: db.comparativeStatements.length,
      approvals: db.approvalsPending.length,
      po: db.purchaseOrders.filter((o: any) => !o.isDeleted).length,
      imports: db.importLcs.length,
      grn: db.grns.filter((g: any) => !g.isDeleted).length,
      threeWayMatch: db.threeWayMatches.length,
      invoice: db.purchases.filter((p: any) => !p.isDeleted).length,
      payment: db.purchasePayments.filter((p: any) => !p.isDeleted).length,
      return: db.purchaseReturns.filter((r: any) => !r.isDeleted).length,
    })
  );

  router.get('/purchasing/reports/dashboard', (_req, res) =>
    ok(res, buildPurchasingReportsDashboard(db))
  );

  router.get('/purchasing/reports/:reportKey/export', (req, res) => {
    const format = String(req.query.format || 'xlsx').toLowerCase() === 'csv' ? 'csv' : 'xlsx';
    const report = buildPurchaseReport(db, req.params.reportKey, {
      fromDate: req.query.fromDate as string,
      toDate: req.query.toDate as string,
      branchId: req.query.branchId as string,
      warehouseId: req.query.warehouseId as string,
      supplierId: req.query.supplierId as string,
      departmentId: req.query.departmentId as string,
      categoryId: req.query.categoryId as string,
      status: req.query.status as string,
      paymentStatus: req.query.paymentStatus as string,
      search: req.query.search as string,
    });
    if (!report) return fail(res, 404, `Unknown report key: ${req.params.reportKey}`);
    const buf = exportRowsToBuffer(report.columns, report.rows, report.title, format);
    res.setHeader('Content-Type', format === 'csv' ? 'text/csv; charset=utf-8' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${report.reportKey}.${format}"`);
    return res.send(buf);
  });

  router.get('/purchasing/reports/:reportKey', (req, res) => {
    const report = buildPurchaseReport(db, req.params.reportKey, {
      fromDate: req.query.fromDate as string,
      toDate: req.query.toDate as string,
      branchId: req.query.branchId as string,
      warehouseId: req.query.warehouseId as string,
      supplierId: req.query.supplierId as string,
      departmentId: req.query.departmentId as string,
      categoryId: req.query.categoryId as string,
      status: req.query.status as string,
      paymentStatus: req.query.paymentStatus as string,
      search: req.query.search as string,
    });
    if (!report) return fail(res, 404, `Unknown purchase report key: ${req.params.reportKey}`);
    return ok(res, report);
  });

  // =========================================================================
  // SALES & DISTRIBUTION (O2C)
  // =========================================================================
  router.get('/customers', (_req, res) => ok(res, db.customers));
  router.get('/customers/:id', (req, res) => ok(res, db.customers.find((c) => c.id === req.params.id) || db.customers[0]));
  router.post('/customers', (req, res) => {
    const id = crypto.randomUUID();
    db.customers.unshift({ id, isActive: true, outstandingBalance: 0, ...req.body });
    return ok(res, id);
  });

  router.get('/sales/orders', (_req, res) => ok(res, db.salesOrders));
  router.get('/sales/orders/:id', (req, res) => ok(res, db.salesOrders.find((o) => o.id === req.params.id) || db.salesOrders[0]));
  router.post('/sales/orders', (req, res) => {
    const id = crypto.randomUUID();
    db.salesOrders.unshift({
      id,
      orderNumber: `SO-2026-${String(db.salesOrders.length + 1).padStart(4, '0')}`,
      status: 'PendingApproval',
      paymentStatus: 'Unpaid',
      ...req.body,
    });
    return ok(res, id);
  });
  router.post('/sales/orders/:id/:action', (req, res) => {
    const o = db.salesOrders.find((x) => x.id === req.params.id);
    if (o) {
      const map: Record<string, string> = {
        approve: 'Approved',
        process: 'Processing',
        deliver: 'Delivered',
        cancel: 'Cancelled',
        invoice: 'Invoiced',
      };
      o.status = map[req.params.action] || o.status;
    }
    return ok(res, true);
  });
  router.delete('/sales/orders/:id', (req, res) => {
    db.salesOrders = db.salesOrders.filter((o) => o.id !== req.params.id);
    return ok(res, true);
  });

  router.get('/sales/quotations', (_req, res) => ok(res, db.salesQuotations));
  router.get('/sales/quotations/:id', (req, res) => ok(res, db.salesQuotations.find((q) => q.id === req.params.id) || db.salesQuotations[0]));
  router.post('/sales/quotations', (req, res) => {
    const id = crypto.randomUUID();
    db.salesQuotations.unshift({ id, quotationNumber: `QT-2026-${db.salesQuotations.length + 1}`, status: 'Draft', ...req.body });
    return ok(res, id);
  });
  router.post('/sales/quotations/:id/approve', (req, res) => {
    const q = db.salesQuotations.find((x) => x.id === req.params.id);
    if (q) q.status = 'Approved';
    return ok(res, true);
  });

  router.get('/sales/challans', (_req, res) => ok(res, db.salesChallans));
  router.post('/sales/challans', (req, res) => {
    const id = crypto.randomUUID();
    db.salesChallans.unshift({ id, challanNumber: `DC-2026-${db.salesChallans.length + 90}`, status: 'Dispatched', ...req.body });
    return ok(res, id);
  });

  router.get('/sales/returns', (_req, res) => ok(res, db.salesReturns));
  router.post('/sales/returns', (req, res) => {
    const id = crypto.randomUUID();
    db.salesReturns.unshift({ id, returnNumber: `SRT-2026-${db.salesReturns.length + 1}`, status: 'PendingApproval', ...req.body });
    return ok(res, id);
  });
  router.post('/sales/returns/:id/approve', (req, res) => {
    const r = db.salesReturns.find((x) => x.id === req.params.id);
    if (r) {
      r.status = 'Approved';
      r.approvalStatus = 'Approved';
    }
    return ok(res, true);
  });

  router.get('/sales/warranties', (_req, res) => ok(res, db.warranties));
  router.get('/sales/warranties/claims', (_req, res) => ok(res, db.warrantyClaims));
  router.post('/sales/warranties/claims', (req, res) => {
    const id = crypto.randomUUID();
    db.warrantyClaims.unshift({ id, claimNumber: `CLM-2026-${db.warrantyClaims.length + 1}`, status: 'Pending', ...req.body });
    return ok(res, id);
  });
  router.post('/sales/warranties/claims/:id/approve', (req, res) => {
    const c = db.warrantyClaims.find((x) => x.id === req.params.id);
    if (c) c.status = 'Approved';
    return ok(res, true);
  });

  router.get('/sales-mgmt/workflow/metrics', (_req, res) =>
    ok(res, { quotations: db.salesQuotations.length, orders: db.salesOrders.length, challans: db.salesChallans.length, returns: db.salesReturns.length })
  );
  router.get('/sales-mgmt/collections/due-summary', (_req, res) =>
    ok(res, db.customers.map((c) => ({ customerId: c.id, customerName: c.name, dueAmount: c.outstandingBalance })))
  );
  router.get('/sales-mgmt/collections', (_req, res) => ok(res, []));
  router.get('/sales-mgmt/field-collections', (_req, res) => ok(res, []));
  router.get('/sales-mgmt/delivery-schedules', (_req, res) => ok(res, []));
  router.get('/sales-mgmt/targets', (_req, res) =>
    ok(res, [{ id: 'tgt-1', salesRep: 'Sadia Sultana', period: 'Q4 2026', targetAmount: 5000000, achievedAmount: 3450000, status: 'OnTrack' }])
  );

  // =========================================================================
  // FINANCE, INVENTORY, POS, HRM, MANUFACTURING, PROJECTS, CRM, APPROVALS
  // =========================================================================
  router.get('/finance/coa', (_req, res) => ok(res, db.chartOfAccounts));
  router.post('/finance/coa', (req, res) => {
    const id = crypto.randomUUID();
    db.chartOfAccounts.push({ id, currentBalance: 0, isActive: true, currency: 'BDT', ...req.body });
    return ok(res, id);
  });
  router.get('/finance/journals', (_req, res) => ok(res, db.journals));
  router.post('/finance/journals', (req, res) => {
    const id = crypto.randomUUID();
    const lines = req.body.lines || [];
    const totalDebit = lines.reduce((s: number, l: any) => s + Number(l.debit || 0), 0);
    const totalCredit = lines.reduce((s: number, l: any) => s + Number(l.credit || 0), 0);
    db.journals.unshift({
      id,
      voucherNumber: `JV-2026-${String(db.journals.length + 1).padStart(4, '0')}`,
      entryDate: req.body.entryDate || new Date().toISOString().slice(0, 10),
      narration: req.body.narration || '',
      totalDebit,
      totalCredit,
      status: 'Posted',
    });
    return ok(res, id);
  });
  router.get('/finance/budgets', (_req, res) => ok(res, db.budgets));
  router.get('/finance/fixed-assets', (_req, res) => ok(res, db.fixedAssets));
  router.get('/finance/reports/trial-balance', (_req, res) =>
    ok(res, { accounts: db.chartOfAccounts, totalDebit: 8875000, totalCredit: 8875000 })
  );
  router.get('/finance/reports/profit-and-loss', (_req, res) =>
    ok(res, { totalIncome: 3000000, totalExpense: 150000, netProfit: 2850000 })
  );
  router.get('/finance/reports/balance-sheet', (_req, res) =>
    ok(res, { totalAssets: 8875000, totalLiabilities: 450000, totalEquity: 8425000 })
  );
  router.get('/finance/reports/cash-flow', (_req, res) =>
    ok(res, { operatingCashFlow: 2450000, investingCashFlow: -450000, financingCashFlow: 1000000, netCashFlow: 3000000 })
  );
  router.get('/finance/reports/general-ledger', (_req, res) => ok(res, { entries: db.journals }));

  router.get('/inventory/stock-balances', (_req, res) => ok(res, db.stockBalances));
  router.post('/inventory/adjustments', (_req, res) => ok(res, crypto.randomUUID(), 'Stock adjusted.'));
  router.get('/inventory/wastes', (_req, res) => ok(res, db.wastes));
  router.post('/inventory/wastes', (req, res) => {
    const id = crypto.randomUUID();
    db.wastes.unshift({ id, wasteNumber: `WST-2026-${db.wastes.length + 1}`, status: 'PendingApproval', ...req.body });
    return ok(res, id);
  });
  router.post('/inventory/wastes/:wasteId/approve', (req, res) => {
    const w = db.wastes.find((x) => x.id === req.params.wasteId);
    if (w) w.status = 'Approved';
    return ok(res, true);
  });

  router.get('/pos/counters/movements', (_req, res) => ok(res, db.posMovements));
  router.get('/pos/counters/:counterId/movements', (req, res) =>
    ok(res, db.posMovements.filter((m) => m.counterId === req.params.counterId))
  );
  router.post('/pos/counters/movements', (req, res) => {
    const id = crypto.randomUUID();
    db.posMovements.unshift({ id, performedByName: 'Tariqul Islam', createdAt: new Date().toISOString(), ...req.body });
    return ok(res, id);
  });
  router.get('/pos/counters', (_req, res) => ok(res, db.posCounters));
  router.post('/pos/counters', (req, res) => {
    const id = crypto.randomUUID();
    db.posCounters.push({ id, branchName: 'Dhaka Corporate HQ & Showroom', branchCode: 'BR-DHK-HQ', isActive: true, ...req.body });
    return ok(res, id);
  });
  router.patch('/pos/counters/:id/toggle-status', (req, res) => {
    const c = db.posCounters.find((x) => x.id === req.params.id);
    if (c) c.isActive = !c.isActive;
    return ok(res, true);
  });
  router.get('/pos/register/today', (_req, res) => ok(res, { totalSales: 145000, cashSales: 85000, cardSales: 60000, transactions: 12 }));
  router.get('/pos/terminals', (_req, res) => ok(res, db.posCounters));
  router.post('/pos/terminal/checkout', (_req, res) => ok(res, { receiptNumber: `POS-${Date.now()}` }, 'POS sale completed.'));
  router.get('/pos/shifts', (_req, res) => ok(res, db.posShifts));
  router.post('/pos/shifts/start', (req, res) => {
    const id = crypto.randomUUID();
    db.posShifts.unshift({ id, startTime: new Date().toISOString(), status: 'Open', salesCount: 0, ...req.body });
    return ok(res, id);
  });

  router.get('/hrm/employees', (_req, res) => ok(res, db.employees));
  router.get('/hrm/shifts', (_req, res) => ok(res, db.shifts));
  router.get('/hrm/leaves', (_req, res) => ok(res, db.leaves));
  router.post('/hrm/employees', (req, res) => {
    const id = crypto.randomUUID();
    db.employees.unshift({ id, status: 'Active', ...req.body });
    return ok(res, id);
  });

  router.get('/manufacturing/work-orders', (_req, res) => ok(res, db.workOrders));
  router.get('/manufacturing/boms', (_req, res) => ok(res, db.boms));
  router.get('/qms/inspections/incoming', (_req, res) => ok(res, []));
  router.get('/qms/inspections/final', (_req, res) => ok(res, []));
  router.get('/qms/capa-tickets', (_req, res) => ok(res, []));

  router.get('/projects', (_req, res) => ok(res, db.projects));
  router.get('/projects/timesheets', (_req, res) => ok(res, db.timesheets));
  router.get('/projects/:id/tasks-tree', (req, res) =>
    ok(res, db.projectTasks.filter((t) => t.projectId === req.params.id))
  );

  router.get('/logistics/vehicles', (_req, res) => ok(res, db.vehicles));
  router.get('/logistics/trip-sheets', (_req, res) => ok(res, db.tripSheets));
  router.get('/cmms/preventive-schedules', (_req, res) => ok(res, []));
  router.get('/dms/files', (_req, res) => ok(res, []));

  router.get('/crm/leads', (_req, res) => ok(res, db.crmLeads));
  router.post('/crm/leads', (req, res) => {
    const id = crypto.randomUUID();
    db.crmLeads.unshift({ id, leadCode: `LD-2026-${db.crmLeads.length + 1}`, status: 'New', ...req.body });
    return ok(res, id);
  });
  router.get('/crm/opportunities', (_req, res) => ok(res, db.crmOpportunities));
  router.get('/crm/pipeline', (_req, res) => ok(res, { leads: db.crmLeads, opportunities: db.crmOpportunities }));
  router.get('/support/tickets', (_req, res) => ok(res, db.supportTickets));

  router.get('/contracts', (_req, res) => ok(res, db.contracts));
  router.get('/governance/risks', (_req, res) => ok(res, db.risks));
  router.get('/governance/compliance', (_req, res) => ok(res, []));

  router.get('/ecommerce/orders', (_req, res) => ok(res, db.ecommerceOrders));
  router.get('/ecommerce/sales', (_req, res) => ok(res, { items: db.ecommerceOrders, total: db.ecommerceOrders.length }));
  router.get('/ecommerce/sales-carts', (_req, res) => ok(res, { items: [], total: 0 }));
  router.get('/ecommerce/warranty-claims', (_req, res) => ok(res, db.warrantyClaims));

  router.get('/approvals/pending', (_req, res) => ok(res, db.approvalsPending));
  router.get('/approvals/history', (_req, res) => ok(res, db.approvalsHistory));
  router.get('/approvals/summary', (_req, res) =>
    ok(res, {
      pendingCount: db.approvalsPending.length,
      approvedCount: db.approvalsHistory.filter((h: any) => h.action === 'Approved').length,
      rejectedCount: db.approvalsHistory.filter((h: any) => h.action === 'Rejected').length,
    })
  );
  router.get('/approvals/workflows', (_req, res) => ok(res, db.workflows));
  router.post('/approvals/workflows', (req, res) => {
    const workflowName = String(req.body?.workflowName || req.body?.name || '').trim();
    if (!workflowName) return fail(res, 400, 'Workflow name is required.');
    const rawSteps = Array.isArray(req.body?.steps) ? req.body.steps : [];
    if (rawSteps.length === 0) return fail(res, 400, 'At least one approval step is required.');
    const minAmount = Number(req.body?.minAmount || 0);
    const maxAmount = Number(req.body?.maxAmount || 10000000);
    if (minAmount > maxAmount) {
      return fail(res, 400, 'Minimum amount cannot be greater than maximum amount.');
    }
    const id = crypto.randomUUID();
    const steps = rawSteps.map((s: any, idx: number) => ({
      id: crypto.randomUUID(),
      workflowId: id,
      stepNumber: idx + 1,
      approverRole: s.approverRole || 'DepartmentManager',
      timeoutHours: Number(s.timeoutHours || 24),
      isMandatory: s.isMandatory !== false,
    }));
    const wf = {
      id,
      tenantId: TENANT_ID,
      companyId: COMPANY_ID,
      name: workflowName,
      workflowName,
      workflowCode: String(req.body?.workflowCode || `WF-${db.workflows.length + 1}`).trim(),
      documentType: req.body?.transactionType || 'PurchaseOrder',
      transactionType: req.body?.transactionType || 'PurchaseOrder',
      approvalMode: req.body?.approvalMode || 'Sequential',
      minAmount,
      maxAmount,
      thresholdAmount: minAmount,
      requiredApprovals: steps.length,
      stepsCount: steps.length,
      isActive: true,
      createdAt: new Date().toISOString(),
      steps,
    };
    db.workflows.unshift(wf as any);
    return ok(res, id, 'Approval workflow rule created.');
  });
  router.get('/approvals/delegations', (_req, res) => ok(res, db.approvalDelegations));
  router.post('/approvals/delegations', (req, res) => {
    const { originalApproverId, delegateUserId, startDate, endDate, reason } = req.body || {};
    if (!originalApproverId || !delegateUserId) {
      return fail(res, 400, 'Original approver and delegate user are required.');
    }
    const origEmp = db.employees.find((e: any) => e.id === originalApproverId) || db.users.find((u: any) => u.id === originalApproverId);
    const delEmp = db.employees.find((e: any) => e.id === delegateUserId) || db.users.find((u: any) => u.id === delegateUserId);
    const id = crypto.randomUUID();
    const record = {
      id,
      tenantId: TENANT_ID,
      originalApproverId,
      originalApproverName: (origEmp as any)?.name || `${(origEmp as any)?.firstName || ''} ${(origEmp as any)?.lastName || ''}`.trim() || 'Approver',
      delegateUserId,
      delegateUserName: (delEmp as any)?.name || `${(delEmp as any)?.firstName || ''} ${(delEmp as any)?.lastName || ''}`.trim() || 'Delegate',
      startDate: String(startDate || new Date().toISOString().slice(0, 10)),
      endDate: String(endDate || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)),
      reason: String(reason || ''),
      status: 'Active',
      createdAt: new Date().toISOString(),
    };
    db.approvalDelegations.unshift(record);
    return ok(res, id, 'Approval delegation assigned.');
  });
  router.post('/approvals/decision', (req, res) => {
    const id = req.body?.id || req.body?.documentId;
    const item = db.approvalsPending.find((a) => a.id === id || a.documentId === id);
    const decision = String(req.body?.decision || req.body?.action || 'Approved');
    if (item) {
      db.approvalsHistory.unshift({
        id: crypto.randomUUID(),
        documentType: item.documentType,
        documentId: item.documentId,
        documentNumber: item.documentNumber,
        action: decision === 'Reject' || decision === 'Rejected' ? 'Rejected' : 'Approved',
        actionByName: 'Tariqul Islam',
        actionAt: new Date().toISOString(),
        comments: req.body?.comments || req.body?.reason || '',
      });
    }
    db.approvalsPending = db.approvalsPending.filter((a) => a.id !== id && a.documentId !== id);
    return ok(res, true, 'Approval decision recorded.');
  });
  router.get('/workflows', (_req, res) => ok(res, db.workflows));

  router.get('/modules', (_req, res) => ok(res, []));
  router.post('/modules/:moduleKey/toggle', (req, res) =>
    ok(res, { success: true, isEnabled: Boolean(req.body?.isEnabled) })
  );

  // Strictly return 404 for unknown endpoints inside Product Management, Purchasing, Suppliers, Approvals & Masters
  router.use(['/product-management', '/branch-pricing', '/catalog', '/products', '/masters', '/purchasing', '/suppliers', '/approvals'], (req, res) => {
    return fail(res, 404, `Endpoint not found: ${req.method} ${req.originalUrl}`);
  });

  // =========================================================================
  // COURIER MANAGEMENT MODULE (Pathao & Steadfast Integration)
  // =========================================================================
  router.get('/couriers/accounts', (_req, res) => ok(res, db.courierAccounts || []));
  router.post('/couriers/accounts', (req, res) => {
    const id = crypto.randomUUID();
    const account = { id, isActive: true, createdAt: new Date().toISOString(), ...req.body };
    db.courierAccounts.unshift(account);
    return ok(res, id, 'Courier account configured successfully.');
  });
  router.put('/couriers/accounts/:id', (req, res) => {
    const idx = db.courierAccounts.findIndex((a: any) => a.id === req.params.id);
    if (idx < 0) return fail(res, 404, 'Courier account not found.');
    db.courierAccounts[idx] = { ...db.courierAccounts[idx], ...req.body };
    return ok(res, true, 'Courier account updated.');
  });
  router.post('/couriers/accounts/:id/test', (req, res) => {
    const acc = db.courierAccounts.find((a: any) => a.id === req.params.id);
    if (!acc) return fail(res, 404, 'Courier account not found.');
    return ok(res, { connected: true, provider: acc.provider, message: `Successfully connected to ${acc.provider} API (${acc.accountName})!` });
  });

  router.get('/couriers/shipments', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const provider = String(req.query.provider || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toLowerCase();
    const list = (db.courierShipments || []).filter((s: any) => {
      if (provider && provider !== 'all' && String(s.provider || '').toLowerCase() !== provider) return false;
      if (status && status !== 'all' && String(s.status || '').toLowerCase() !== status) return false;
      if (search && !`${s.trackingCode} ${s.consignmentId || ''} ${s.orderNumber || ''} ${s.customerName || ''} ${s.phone || ''}`.toLowerCase().includes(search)) return false;
      return true;
    });
    return ok(res, {
      items: list,
      kpi: {
        total: (db.courierShipments || []).length,
        inTransit: (db.courierShipments || []).filter((s: any) => s.status === 'InTransit').length,
        delivered: (db.courierShipments || []).filter((s: any) => s.status === 'Delivered').length,
        returned: (db.courierShipments || []).filter((s: any) => s.status === 'Returned' || s.status === 'CourierReturned').length,
      },
    });
  });

  router.get('/couriers/shipments/:id', (req, res) => {
    const shipment = (db.courierShipments || []).find((s: any) => s.id === req.params.id);
    if (!shipment) return fail(res, 404, 'Shipment not found.');
    return ok(res, shipment);
  });

  router.post('/couriers/shipments', (req, res) => {
    const id = crypto.randomUUID();
    const provider = req.body?.provider || 'Pathao';
    const trackingCode = `${provider === 'Pathao' ? 'PTH' : 'STF'}-2026-${String((db.courierShipments || []).length + 1).padStart(3, '0')}`;
    const consignmentId = `CONS-${Math.floor(10000 + Math.random() * 90000)}`;
    const shipment = {
      id,
      trackingCode,
      consignmentId,
      provider,
      orderNumber: req.body?.orderNumber || `SO-2026-${Math.floor(100 + Math.random() * 900)}`,
      customerName: req.body?.customerName || 'Valued Customer',
      phone: req.body?.phone || '+8801700000000',
      address: req.body?.address || 'Dhaka, Bangladesh',
      city: req.body?.city || 'Dhaka',
      zone: req.body?.zone || 'Central',
      area: req.body?.area || 'Gulshan',
      itemDescription: req.body?.itemDescription || 'ERP Merchandise Order',
      packageWeight: Number(req.body?.packageWeight || 0.5),
      codAmount: Number(req.body?.codAmount || 1000),
      deliveryCharge: Number(req.body?.deliveryCharge || 70),
      status: 'BookingConfirmed',
      providerStatus: 'Booking Confirmed',
      companyId: COMPANY_ID,
      branchId: HQ_BRANCH_ID,
      warehouseId: WAREHOUSE_1_ID,
      createdAt: new Date().toISOString(),
      history: [
        { status: 'BookingConfirmed', timestamp: new Date().toISOString(), note: `Shipment booked with ${provider}` },
      ],
      ...req.body,
    };
    db.courierShipments.unshift(shipment);
    return ok(res, id, `Shipment booked successfully with ${provider} (${trackingCode}).`);
  });

  router.post('/couriers/shipments/:id/book', (req, res) => {
    const shipment = (db.courierShipments || []).find((s: any) => s.id === req.params.id);
    if (!shipment) return fail(res, 404, 'Shipment not found.');
    shipment.status = 'BookingConfirmed';
    shipment.providerStatus = 'API Booking Confirmed';
    shipment.history.unshift({ status: 'BookingConfirmed', timestamp: new Date().toISOString(), note: `Confirmed via ${shipment.provider} API` });
    return ok(res, true, `Successfully booked with ${shipment.provider}. Consignment ID: ${shipment.consignmentId}`);
  });

  router.post('/couriers/shipments/:id/cancel', (req, res) => {
    const shipment = (db.courierShipments || []).find((s: any) => s.id === req.params.id);
    if (!shipment) return fail(res, 404, 'Shipment not found.');
    shipment.status = 'Cancelled';
    shipment.providerStatus = 'Cancelled';
    shipment.history.unshift({ status: 'Cancelled', timestamp: new Date().toISOString(), note: 'Shipment cancelled by merchant' });
    return ok(res, true, 'Shipment cancelled.');
  });

  router.get('/couriers/shipments/:id/tracking', (req, res) => {
    const shipment = (db.courierShipments || []).find((s: any) => s.id === req.params.id);
    if (!shipment) return fail(res, 404, 'Shipment not found.');
    return ok(res, { trackingCode: shipment.trackingCode, consignmentId: shipment.consignmentId, status: shipment.status, history: shipment.history || [] });
  });

  // Pathao Location APIs
  router.get('/couriers/pathao/cities', (_req, res) => {
    return ok(res, [
      { city_id: 1, city_name: 'Dhaka' },
      { city_id: 2, city_name: 'Chittagong' },
      { city_id: 3, city_name: 'Sylhet' },
      { city_id: 4, city_name: 'Rajshahi' },
      { city_id: 5, city_name: 'Khulna' },
    ]);
  });
  router.get('/couriers/pathao/zones', (req, res) => {
    const cityId = req.query.city_id || '1';
    return ok(res, [
      { zone_id: 101, zone_name: 'Dhanmondi', city_id: Number(cityId) },
      { zone_id: 102, zone_name: 'Gulshan', city_id: Number(cityId) },
      { zone_id: 103, zone_name: 'Uttara', city_id: Number(cityId) },
      { zone_id: 104, zone_name: 'Mirpur', city_id: Number(cityId) },
    ]);
  });
  router.get('/couriers/pathao/areas', (req, res) => {
    const zoneId = req.query.zone_id || '101';
    return ok(res, [
      { area_id: 1001, area_name: 'Jigatola', zone_id: Number(zoneId) },
      { area_id: 1002, area_name: 'Road 27', zone_id: Number(zoneId) },
      { area_id: 1003, area_name: 'Star Kabab Area', zone_id: Number(zoneId) },
    ]);
  });

  // COD Settlements
  router.get('/couriers/cod', (_req, res) => ok(res, db.courierCodSettlements || []));
  router.post('/couriers/cod/reconcile', (req, res) => {
    const id = crypto.randomUUID();
    const settlement = {
      id,
      settlementNumber: `SET-2026-${String((db.courierCodSettlements || []).length + 1).padStart(3, '0')}`,
      provider: req.body?.provider || 'Steadfast',
      totalShipments: Number(req.body?.totalShipments || 10),
      totalCodCollected: Number(req.body?.totalCodCollected || 20000),
      totalDeliveryCharge: Number(req.body?.totalDeliveryCharge || 1200),
      netSettlementAmount: Number(req.body?.netSettlementAmount || 18800),
      settlementDate: new Date().toISOString().split('T')[0],
      status: 'Paid',
      reference: req.body?.reference || 'Direct Bank Settlement',
      createdAt: new Date().toISOString(),
      ...req.body,
    };
    db.courierCodSettlements.unshift(settlement);
    return ok(res, id, 'COD reconciliation and settlement recorded.');
  });

  // Returns Management
  router.get('/couriers/returns', (_req, res) => ok(res, db.courierReturns || []));
  router.post('/couriers/returns', (req, res) => {
    const id = crypto.randomUUID();
    const ret = {
      id,
      returnNumber: `CRET-2026-${String((db.courierReturns || []).length + 1).padStart(3, '0')}`,
      trackingCode: req.body?.trackingCode || 'PTH-2026-X',
      provider: req.body?.provider || 'Pathao',
      customerName: req.body?.customerName || 'Customer',
      phone: req.body?.phone || '+8801700000000',
      reason: req.body?.reason || 'Customer refused',
      status: 'CourierReturned',
      returnCharge: Number(req.body?.returnCharge || 50),
      warehouseReceived: false,
      createdAt: new Date().toISOString(),
      ...req.body,
    };
    db.courierReturns.unshift(ret);
    return ok(res, id, 'Courier return logged.');
  });
  router.post('/couriers/returns/:id/receive', (req, res) => {
    const ret = (db.courierReturns || []).find((r: any) => r.id === req.params.id);
    if (!ret) return fail(res, 404, 'Return record not found.');
    ret.warehouseReceived = true;
    ret.status = 'WarehouseReceived';
    return ok(res, true, 'Returned item verified and received into warehouse inventory.');
  });

  router.post('/couriers/webhooks', (_req, res) => {
    return ok(res, { received: true }, 'Webhook event processed successfully.');
  });

  // =========================================================================
  // INVENTORY TRANSFER REQUEST & TRANSFER SYSTEM
  // =========================================================================
  const runTransferTransaction = <T>(fn: () => T): T => {
    const snap = {
      products: structuredClone(db.products),
      stockBalances: structuredClone(db.stockBalances),
      inventoryTransferRequests: structuredClone(db.inventoryTransferRequests),
      inventoryTransfers: structuredClone(db.inventoryTransfers),
      inventoryTransferReturns: structuredClone(db.inventoryTransferReturns),
    };
    try {
      return fn();
    } catch (err) {
      db.products = snap.products;
      db.stockBalances = snap.stockBalances;
      db.inventoryTransferRequests = snap.inventoryTransferRequests;
      db.inventoryTransfers = snap.inventoryTransfers;
      db.inventoryTransferReturns = snap.inventoryTransferReturns;
      throw err;
    }
  };

  const handleTransferError = (res: Response, err: unknown) => {
    if (err instanceof TransferValidationError) {
      return fail(res, err.statusCode, err.message);
    }
    if (err instanceof HttpValidationError) {
      return fail(res, err.status, err.message);
    }
    const msg = err instanceof Error ? err.message : 'Inventory transfer operation failed.';
    return fail(res, 400, msg);
  };

  const matchesTransferDateRange = (dateStr: string | undefined, fromDate: string, toDate: string) => {
    const normalized = String(dateStr || '').slice(0, 10);
    if (!normalized) return true;
    if (fromDate && normalized < fromDate) return false;
    if (toDate && normalized > toDate) return false;
    return true;
  };

  const matchesTransferCommonFilters = (row: any, query: Request['query']) => {
    const search = String(query.search || '').trim().toLowerCase();
    const fromOffice = String(query.fromOffice || '').trim().toLowerCase();
    const fromWarehouse = String(query.fromWarehouse || '').trim().toLowerCase();
    const toOffice = String(query.toOffice || '').trim().toLowerCase();
    const toWarehouse = String(query.toWarehouse || '').trim().toLowerCase();
    const requestTo = String(query.requestTo || '').trim().toLowerCase();
    const fromDate = String(query.fromDate || '').trim();
    const toDate = String(query.toDate || '').trim();

    if (fromOffice && fromOffice !== 'all' && !String(row.fromOffice || row.reqOffice || '').toLowerCase().includes(fromOffice)) {
      return false;
    }
    if (
      fromWarehouse &&
      fromWarehouse !== 'all' &&
      !String(row.fromWarehouse || row.reqWarehouse || '').toLowerCase().includes(fromWarehouse) &&
      row.fromWarehouseId !== query.fromWarehouse &&
      row.reqWarehouseId !== query.fromWarehouse
    ) {
      return false;
    }
    if (toOffice && toOffice !== 'all' && !String(row.toOffice || '').toLowerCase().includes(toOffice)) {
      return false;
    }
    if (
      toWarehouse &&
      toWarehouse !== 'all' &&
      !String(row.toWarehouse || '').toLowerCase().includes(toWarehouse) &&
      row.toWarehouseId !== query.toWarehouse
    ) {
      return false;
    }
    if (requestTo && !String(row.requestTo || row.receiverName || '').toLowerCase().includes(requestTo)) {
      return false;
    }
    if (!matchesTransferDateRange(row.transferDate || row.reqDate || row.returnDate, fromDate, toDate)) {
      return false;
    }
    if (search) {
      const hay = `${row.reqCode || ''} ${row.transferCode || ''} ${row.returnCode || ''} ${row.fromOffice || row.reqOffice || ''} ${row.fromWarehouse || row.reqWarehouse || ''} ${row.toOffice || ''} ${row.toWarehouse || ''} ${row.requestBy || ''} ${row.requestTo || ''} ${row.actionBy || ''} ${row.narration || ''}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  };

  router.get('/inventory/transfer-requests', (req, res) => {
    const status = String(req.query.status || '').trim().toLowerCase();
    const list = (db.inventoryTransferRequests || []).filter((r: any) => {
      if (status && status !== 'all' && String(r.status || '').toLowerCase() !== status) return false;
      return matchesTransferCommonFilters(r, req.query);
    });
    return ok(res, list);
  });

  router.get('/inventory/transfer-requests/:id', (req, res) => {
    const reqItem = (db.inventoryTransferRequests || []).find((r: any) => r.id === req.params.id);
    if (!reqItem) return fail(res, 404, 'Transfer request not found.');
    return ok(res, reqItem);
  });

  router.post('/inventory/transfer-requests', (req, res) => {
    try {
      const fromWh =
        db.warehouses.find((w: any) => w.id === req.body?.reqWarehouseId || w.name === req.body?.reqWarehouse) ||
        db.warehouses[0];
      const toWh =
        db.warehouses.find((w: any) => w.id === req.body?.toWarehouseId || w.name === req.body?.toWarehouse) ||
        db.warehouses[1] ||
        db.warehouses[0];
      const fromBranch =
        db.branches.find((b: any) => b.id === (req.body?.reqOfficeId || fromWh?.branchId) || b.name === req.body?.reqOffice) ||
        db.branches[0];
      const toBranch =
        db.branches.find((b: any) => b.id === (req.body?.toOfficeId || toWh?.branchId) || b.name === req.body?.toOffice) ||
        db.branches[1] ||
        db.branches[0];

      if (fromWh && toWh && fromWh.id === toWh.id) {
        throw new TransferValidationError('From Warehouse and To Warehouse cannot be the same.');
      }

      const enrichedRawItems = (Array.isArray(req.body?.items) ? req.body.items : []).map((it: any) => {
        const prod = db.products.find(
          (p: any) => p.id === it.productId || p.code === it.itemCode || p.sku === it.itemCode || p.name === it.itemName
        );
        const sb = prod && fromWh
          ? db.stockBalances.find((s: any) => s.productId === prod.id && s.warehouseId === fromWh.id)
          : undefined;
        return {
          ...it,
          productId: prod?.id || it.productId || '',
          itemCode: prod?.code || it.itemCode || 'ITM-001',
          itemCategory: prod?.categoryName || it.itemCategory || 'Inventory Item',
          itemName: prod?.name || it.itemName || 'Product',
          uom: prod?.unitSymbol || it.uom || 'PCS',
          stock: sb ? Number(sb.quantityOnHand || 0) : Number(prod?.quantity ?? it.stock ?? 0),
        };
      });

      const items = normalizeRequestItems(enrichedRawItems);
      const reqQty = roundQty(items.reduce((s, i) => s + i.requestQty, 0));
      const id = crypto.randomUUID();
      const reqCode = generateTransferRequestCode((db.inventoryTransferRequests || []).length + 54);

      const newReq = {
        id,
        reqDate: req.body?.reqDate || new Date().toISOString().split('T')[0],
        exptDate: req.body?.exptDate || new Date().toISOString().split('T')[0],
        reqCode,
        salesOrderNo: String(req.body?.salesOrderNo || ''),
        reqOfficeId: fromBranch?.id || HQ_BRANCH_ID,
        reqOffice: fromBranch?.name || req.body?.reqOffice || 'Dhaka Corporate HQ & Showroom',
        reqWarehouseId: fromWh?.id || WAREHOUSE_1_ID,
        reqWarehouse: fromWh?.name || req.body?.reqWarehouse || 'Central Dhaka Main Warehouse',
        toOfficeId: toBranch?.id || BRANCH_2_ID,
        toOffice: toBranch?.name || req.body?.toOffice || 'Chattogram Port Distribution Hub',
        toWarehouseId: toWh?.id || WAREHOUSE_2_ID,
        toWarehouse: toWh?.name || req.body?.toWarehouse || 'Chattogram Port Bonded Warehouse',
        requestBy: String(req.body?.requestBy || 'Tariqul Islam'),
        requestTo: String(req.body?.requestTo || toBranch?.managerName || 'Mahmudul Hasan'),
        reqQty,
        outQty: 0,
        inQty: 0,
        remainingQty: reqQty,
        status: 'In Progress' as const,
        actionBy: String(req.body?.actionBy || 'Tariqul Islam'),
        narration: String(req.body?.narration || req.body?.remarks || ''),
        remarks: String(req.body?.remarks || ''),
        items,
        createdAt: new Date().toISOString(),
      };

      db.inventoryTransferRequests.unshift(newReq);
      return ok(res, newReq, `Transfer request ${reqCode} created successfully.`);
    } catch (err) {
      return handleTransferError(res, err);
    }
  });

  router.post('/inventory/transfer-requests/:id/approve', (req, res) => {
    const item = (db.inventoryTransferRequests || []).find((r: any) => r.id === req.params.id);
    if (!item) return fail(res, 404, 'Transfer request not found.');
    if (item.status !== 'In Progress') {
      return fail(res, 400, `Cannot approve request in '${item.status}' status.`);
    }
    item.status = 'Approved';
    item.actionBy = String(req.body?.actionBy || 'Tariqul Islam');
    return ok(res, item, `Transfer request ${item.reqCode} approved.`);
  });

  router.post('/inventory/transfer-requests/:id/reject', (req, res) => {
    const item = (db.inventoryTransferRequests || []).find((r: any) => r.id === req.params.id);
    if (!item) return fail(res, 404, 'Transfer request not found.');
    if (item.status === 'Complete') {
      return fail(res, 400, 'Completed transfer request cannot be rejected.');
    }
    item.status = 'Rejected';
    item.actionBy = String(req.body?.actionBy || 'Tariqul Islam');
    return ok(res, item, `Transfer request ${item.reqCode} rejected.`);
  });

  router.post('/inventory/transfer-requests/:id/issue', (req, res) => {
    try {
      const result = runTransferTransaction(() => {
        const idx = (db.inventoryTransferRequests || []).findIndex((r: any) => r.id === req.params.id);
        if (idx < 0) throw new HttpValidationError(404, 'Transfer request not found.');
        const reqRecord = db.inventoryTransferRequests[idx] as any;
        const transferCode = generateTransferOutCode((db.inventoryTransfers || []).length + 163);
        const { updatedRequest, transferRecord, stockAdjustments } = buildIssueFromRequest({
          request: reqRecord,
          transferId: crypto.randomUUID(),
          transferCode,
          transferDate: req.body?.transferDate || new Date().toISOString().split('T')[0],
          issuedBy: String(req.body?.issuedBy || 'Tariqul Islam'),
          narration: req.body?.narration,
          loadingTime: req.body?.loadingTime,
          itemIssues: req.body?.itemIssues,
        });

        for (const adj of stockAdjustments) {
          adjustWarehouseStock(adj.productId, adj.warehouseId, adj.deltaQty);
        }

        db.inventoryTransferRequests[idx] = updatedRequest as any;
        db.inventoryTransfers.unshift(transferRecord as any);
        return { updatedRequest, transferRecord };
      });
      return ok(res, result, `Transfer ${result.transferRecord.transferCode} issued (OUT/ISSUE).`);
    } catch (err) {
      return handleTransferError(res, err);
    }
  });

  router.get('/inventory/transfers', (req, res) => {
    const tab = String(req.query.tab || '').trim().toUpperCase();
    const list = (db.inventoryTransfers || []).filter((t: any) => {
      if (tab === 'IN_TRANSIT' && !(Number(t.inTransitQty || 0) > 0)) return false;
      if (tab === 'RECEIVED' && !(Number(t.receivedQty || 0) > 0)) return false;
      return matchesTransferCommonFilters(t, req.query);
    });
    return ok(res, list);
  });

  router.get('/inventory/transfers/export', (req, res) => {
    const format = String(req.query.format || 'xlsx').toLowerCase() === 'csv' ? 'csv' : 'xlsx';
    const rows = (db.inventoryTransfers || [])
      .filter((t: any) => matchesTransferCommonFilters(t, req.query))
      .map((t: any, idx: number) => ({
        SL: idx + 1,
        'Transfer Date': t.transferDate || '',
        'Receive Date': t.receiveDate || '',
        'Request Code': t.reqCode || 'N/A',
        'Transfer Code': t.transferCode || '',
        'From Office': t.fromOffice || '',
        'From Warehouse': t.fromWarehouse || '',
        'To Office': t.toOffice || '',
        'To Warehouse': t.toWarehouse || '',
        'Request By': t.requestBy || '',
        'Request To': t.requestTo || '',
        'Transferred Qty': Number(t.transferredQty || 0),
        'Received Qty': Number(t.receivedQty || 0),
        'Return Qty': Number(t.returnQty || 0),
        'In Transit Qty': Number(t.inTransitQty || 0),
        Status: t.status || '',
      }));

    const out = exportRowsToBuffer('Inventory Transfers', rows, format);
    res.setHeader('Content-Type', out.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="inventory-transfers-${Date.now()}.${out.ext}"`);
    return res.send(out.buffer);
  });

  router.post('/inventory/transfers/upload', uploadSpreadsheet.single('file'), (req, res) => {
    try {
      if (!req.file) return fail(res, 400, 'Please attach an .xlsx, .xls, or .csv transfer sheet.');
      const wb = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet);
      if (!rows || rows.length === 0) {
        return fail(res, 400, 'Uploaded spreadsheet has no rows.');
      }

      const created: any[] = [];
      runTransferTransaction(() => {
        for (const r of rows) {
          const fromWhName = String(r['From Warehouse'] || r.fromWarehouse || 'Central Dhaka Main Warehouse');
          const toWhName = String(r['To Warehouse'] || r.toWarehouse || 'Chattogram Port Bonded Warehouse');
          const fromWh = db.warehouses.find((w: any) => w.name === fromWhName || w.id === r.fromWarehouseId) || db.warehouses[0];
          const toWh = db.warehouses.find((w: any) => w.name === toWhName || w.id === r.toWarehouseId) || db.warehouses[1] || db.warehouses[0];
          if (!fromWh || !toWh || fromWh.id === toWh.id) continue;

          const itemCode = String(r['Item Code'] || r.itemCode || r.sku || '');
          const prod =
            db.products.find((p: any) => p.code === itemCode || p.sku === itemCode || p.name === (r['Item Name'] || r.itemName)) ||
            db.products[0];
          const qty = Math.max(1, Number(r.Quantity || r.quantity || r['Transferred Qty'] || 1));
          const transferCode = generateTransferOutCode((db.inventoryTransfers || []).length + 163);
          const { transferRecord, stockAdjustments } = buildDirectTransferOut({
            transferId: crypto.randomUUID(),
            transferCode,
            transferDate: String(r['Transfer Date'] || new Date().toISOString().split('T')[0]),
            fromOffice: db.branches.find((b: any) => b.id === fromWh.branchId)?.name || 'Dhaka Corporate HQ & Showroom',
            fromWarehouseId: fromWh.id,
            fromWarehouse: fromWh.name,
            toOffice: db.branches.find((b: any) => b.id === toWh.branchId)?.name || 'Chattogram Port Distribution Hub',
            toWarehouseId: toWh.id,
            toWarehouse: toWh.name,
            requestBy: 'Spreadsheet Import',
            requestTo: String(r['Request To'] || r.requestTo || 'Warehouse Receiver'),
            narration: String(r.Narration || r.narration || 'Imported via spreadsheet upload'),
            items: [
              {
                productId: prod.id,
                itemCode: prod.code,
                itemCategory: prod.categoryName,
                itemName: prod.name,
                uom: prod.unitSymbol,
                stock: prod.quantity,
                quantity: qty,
              },
            ],
          });
          for (const adj of stockAdjustments) {
            adjustWarehouseStock(adj.productId, adj.warehouseId, adj.deltaQty);
          }
          db.inventoryTransfers.unshift(transferRecord as any);
          created.push(transferRecord);
        }
      });

      if (created.length === 0) {
        return fail(res, 400, 'No valid inter-warehouse transfer rows found in uploaded file.');
      }
      return ok(res, created, `${created.length} direct transfer(s) imported successfully.`);
    } catch (err) {
      return handleTransferError(res, err);
    }
  });

  router.get('/inventory/transfers/:id', (req, res) => {
    const tr = (db.inventoryTransfers || []).find((t: any) => t.id === req.params.id);
    if (!tr) return fail(res, 404, 'Transfer record not found.');
    return ok(res, tr);
  });

  const handleDirectOut = (req: Request, res: Response) => {
    try {
      const result = runTransferTransaction(() => {
        const fromWh =
          db.warehouses.find((w: any) => w.id === req.body?.fromWarehouseId || w.name === req.body?.fromWarehouse) ||
          db.warehouses[0];
        const toWh =
          db.warehouses.find((w: any) => w.id === req.body?.toWarehouseId || w.name === req.body?.toWarehouse) ||
          db.warehouses[1] ||
          db.warehouses[0];
        const fromBranch =
          db.branches.find((b: any) => b.id === (req.body?.fromOfficeId || fromWh?.branchId) || b.name === req.body?.fromOffice) ||
          db.branches[0];
        const toBranch =
          db.branches.find((b: any) => b.id === (req.body?.toOfficeId || toWh?.branchId) || b.name === req.body?.toOffice) ||
          db.branches[1] ||
          db.branches[0];

        const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
        const items = rawItems.map((it: any) => {
          const prod = db.products.find(
            (p: any) => p.id === it.productId || p.code === it.itemCode || p.sku === it.itemCode || p.name === it.itemName
          );
          const sb = prod && fromWh
            ? db.stockBalances.find((s: any) => s.productId === prod.id && s.warehouseId === fromWh.id)
            : undefined;
          return {
            productId: prod?.id || it.productId || '',
            itemCode: prod?.code || it.itemCode || 'ITM-001',
            itemCategory: prod?.categoryName || it.itemCategory || 'Inventory Item',
            itemName: prod?.name || it.itemName || 'Product',
            uom: prod?.unitSymbol || it.uom || 'PCS',
            stock: sb ? Number(sb.quantityOnHand || 0) : Number(prod?.quantity ?? it.stock ?? 0),
            quantity: Number(it.quantity ?? it.transferredQty ?? 0),
            remarks: String(it.remarks || ''),
          };
        });

        const transferCode = req.body?.transferNumber || generateTransferOutCode((db.inventoryTransfers || []).length + 163);
        const { transferRecord, stockAdjustments } = buildDirectTransferOut({
          transferId: crypto.randomUUID(),
          transferCode,
          transferDate: req.body?.transferDate || new Date().toISOString().split('T')[0],
          reqCode: req.body?.reqCode || 'N/A',
          fromOfficeId: fromBranch?.id,
          fromOffice: fromBranch?.name || req.body?.fromOffice || 'Dhaka Corporate HQ & Showroom',
          fromWarehouseId: fromWh?.id || WAREHOUSE_1_ID,
          fromWarehouse: fromWh?.name || req.body?.fromWarehouse || 'Central Dhaka Main Warehouse',
          toOfficeId: toBranch?.id,
          toOffice: toBranch?.name || req.body?.toOffice || 'Chattogram Port Distribution Hub',
          toWarehouseId: toWh?.id || WAREHOUSE_2_ID,
          toWarehouse: toWh?.name || req.body?.toWarehouse || 'Chattogram Port Bonded Warehouse',
          requestBy: String(req.body?.requestBy || 'Tariqul Islam'),
          requestTo: String(req.body?.requestTo || toBranch?.managerName || 'Mahmudul Hasan'),
          narration: req.body?.narration || req.body?.notes || 'Direct Transfer Out',
          loadingTime: req.body?.loadingTime || '',
          items,
        });

        for (const adj of stockAdjustments) {
          adjustWarehouseStock(adj.productId, adj.warehouseId, adj.deltaQty);
        }

        db.inventoryTransfers.unshift(transferRecord as any);
        return transferRecord;
      });
      return ok(res, result, `Direct Transfer Out ${result.transferCode} created.`);
    } catch (err) {
      return handleTransferError(res, err);
    }
  };

  router.post('/inventory/transfers', handleDirectOut);
  router.post('/inventory/transfers/direct-out', handleDirectOut);

  router.post('/inventory/transfers/:id/receive', (req, res) => {
    try {
      const result = runTransferTransaction(() => {
        const idx = (db.inventoryTransfers || []).findIndex((t: any) => t.id === req.params.id);
        if (idx < 0) throw new HttpValidationError(404, 'Transfer record not found.');
        const transfer = db.inventoryTransfers[idx] as any;
        const { updatedTransfer, stockAdjustments, newlyReceivedQty } = applyTransferReceive({
          transfer,
          receiveAll: Boolean(req.body?.receiveAll),
          receiveDate: req.body?.receiveDate || new Date().toISOString().split('T')[0],
          receiverName: String(req.body?.receiverName || 'Tariqul Islam'),
          itemReceives: req.body?.itemReceives,
        });

        for (const adj of stockAdjustments) {
          adjustWarehouseStock(adj.productId, adj.warehouseId, adj.deltaQty);
        }

        db.inventoryTransfers[idx] = updatedTransfer as any;

        // Also update linked request inQty if applicable
        if (updatedTransfer.transferRequestId) {
          const reqItem = (db.inventoryTransferRequests || []).find((r: any) => r.id === updatedTransfer.transferRequestId);
          if (reqItem) {
            reqItem.inQty = roundQty(Number(reqItem.inQty || 0) + newlyReceivedQty);
          }
        }

        return updatedTransfer;
      });
      return ok(res, result, `Transfer ${result.transferCode} received successfully.`);
    } catch (err) {
      return handleTransferError(res, err);
    }
  });

  router.post('/inventory/transfers/:id/return', (req, res) => {
    try {
      const result = runTransferTransaction(() => {
        const idx = (db.inventoryTransfers || []).findIndex((t: any) => t.id === req.params.id);
        if (idx < 0) throw new HttpValidationError(404, 'Transfer record not found.');
        const transfer = db.inventoryTransfers[idx] as any;
        const returnCode = generateTransferReturnCode((db.inventoryTransferReturns || []).length + 19);
        const { updatedTransfer, returnRecord } = buildTransferReturn({
          transfer,
          returnId: crypto.randomUUID(),
          returnCode,
          returnDate: req.body?.returnDate || new Date().toISOString().split('T')[0],
          reason: String(req.body?.reason || 'Returned from in-transit'),
          createdBy: String(req.body?.createdBy || 'Tariqul Islam'),
          itemReturns: req.body?.itemReturns || [],
        });

        db.inventoryTransfers[idx] = updatedTransfer as any;
        db.inventoryTransferReturns.unshift(returnRecord as any);
        return { updatedTransfer, returnRecord };
      });
      return ok(res, result, `Transfer return ${result.returnRecord.returnCode} logged.`);
    } catch (err) {
      return handleTransferError(res, err);
    }
  });

  router.get('/inventory/transfer-returns', (req, res) => {
    const status = String(req.query.status || '').trim().toLowerCase();
    const list = (db.inventoryTransferReturns || []).filter((r: any) => {
      if (status && status !== 'all' && String(r.status || '').toLowerCase() !== status) return false;
      return matchesTransferCommonFilters(r, req.query);
    });
    return ok(res, list);
  });

  router.post('/inventory/transfer-returns/:id/approve', (req, res) => {
    try {
      const result = runTransferTransaction(() => {
        const idx = (db.inventoryTransferReturns || []).findIndex((r: any) => r.id === req.params.id);
        if (idx < 0) throw new HttpValidationError(404, 'Transfer return not found.');
        const retRec = db.inventoryTransferReturns[idx] as any;
        const trIdx = (db.inventoryTransfers || []).findIndex((t: any) => t.id === retRec.transferId);
        const transfer = trIdx >= 0 ? (db.inventoryTransfers[trIdx] as any) : undefined;

        const { updatedReturn, updatedTransfer, stockAdjustments } = resolveTransferReturnDecision({
          returnRecord: retRec,
          transfer,
          decision: 'Approve',
          actionBy: String(req.body?.actionBy || 'Tariqul Islam'),
        });

        for (const adj of stockAdjustments) {
          adjustWarehouseStock(adj.productId, adj.warehouseId, adj.deltaQty);
        }

        db.inventoryTransferReturns[idx] = updatedReturn as any;
        if (trIdx >= 0 && updatedTransfer) {
          db.inventoryTransfers[trIdx] = updatedTransfer as any;
        }
        return updatedReturn;
      });
      return ok(res, result, `Return ${result.returnCode} approved and stock restored to source warehouse.`);
    } catch (err) {
      return handleTransferError(res, err);
    }
  });

  router.post('/inventory/transfer-returns/:id/reject', (req, res) => {
    try {
      const result = runTransferTransaction(() => {
        const idx = (db.inventoryTransferReturns || []).findIndex((r: any) => r.id === req.params.id);
        if (idx < 0) throw new HttpValidationError(404, 'Transfer return not found.');
        const retRec = db.inventoryTransferReturns[idx] as any;
        const trIdx = (db.inventoryTransfers || []).findIndex((t: any) => t.id === retRec.transferId);
        const transfer = trIdx >= 0 ? (db.inventoryTransfers[trIdx] as any) : undefined;

        const { updatedReturn, updatedTransfer } = resolveTransferReturnDecision({
          returnRecord: retRec,
          transfer,
          decision: 'Reject',
          actionBy: String(req.body?.actionBy || 'Tariqul Islam'),
        });

        db.inventoryTransferReturns[idx] = updatedReturn as any;
        if (trIdx >= 0 && updatedTransfer) {
          db.inventoryTransfers[trIdx] = updatedTransfer as any;
        }
        return updatedReturn;
      });
      return ok(res, result, `Return ${result.returnCode} rejected and items returned to In-Transit.`);
    } catch (err) {
      return handleTransferError(res, err);
    }
  });

  // =========================================================================
  // CATCH-ALL IN-MEMORY REST FALLBACK FOR ANY REMAINING /api/v1/* ENDPOINTS
  // =========================================================================
  router.use((req, res) => {
    const key = req.path.split('/').filter(Boolean).slice(0, 2).join('/');
    if (!db.genericCollections.has(key)) db.genericCollections.set(key, []);
    const list = db.genericCollections.get(key)!;

    if (req.method === 'GET') {
      return ok(res, list);
    }
    if (req.method === 'POST') {
      const id = crypto.randomUUID();
      list.unshift({ id, createdAt: new Date().toISOString(), ...req.body });
      return ok(res, id, 'Created.');
    }
    if (req.method === 'PUT' || req.method === 'PATCH') {
      return ok(res, true, 'Updated.');
    }
    if (req.method === 'DELETE') {
      return ok(res, true, 'Deleted.');
    }
    return ok(res, true);
  });

  return router;
}
