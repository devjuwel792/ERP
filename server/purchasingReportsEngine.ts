import * as XLSX from 'xlsx';

export interface ReportColumn {
  key: string;
  label: string;
  align: 'left' | 'right' | 'center';
  format: 'text' | 'currency' | 'number' | 'date';
}

export interface ReportFilter {
  fromDate?: string;
  toDate?: string;
  branchId?: string;
  warehouseId?: string;
  supplierId?: string;
  departmentId?: string;
  categoryId?: string;
  status?: string;
  paymentStatus?: string;
  search?: string;
}

export interface PurchaseReportOutput {
  reportKey: string;
  title: string;
  category: string;
  columns: ReportColumn[];
  rows: Array<Record<string, any>>;
  summary: Record<string, any>;
  totalCount: number;
}

const col = (
  key: string,
  label: string,
  format: ReportColumn['format'] = 'text',
  align?: ReportColumn['align']
): ReportColumn => ({
  key,
  label,
  format,
  align: align ?? (format === 'currency' || format === 'number' ? 'right' : 'left'),
});

const dateOnly = (val: any): string => {
  if (!val) return '';
  const s = String(val);
  return s.length >= 10 ? s.slice(0, 10) : s;
};

const inDateRange = (val: any, fromDate?: string, toDate?: string): boolean => {
  if (!fromDate && !toDate) return true;
  const d = dateOnly(val);
  if (!d) return true;
  if (fromDate && d < dateOnly(fromDate)) return false;
  if (toDate && d > dateOnly(toDate)) return false;
  return true;
};

const matchesSearch = (obj: Record<string, any>, search?: string): boolean => {
  if (!search || !search.trim()) return true;
  const q = search.trim().toLowerCase();
  return Object.values(obj).some((v) => String(v ?? '').toLowerCase().includes(q));
};

const round2 = (n: number): number => Math.round((Number(n) || 0) * 100) / 100;

interface ReportMeta {
  title: string;
  category: string;
}

export const REPORT_CATALOG_META: Record<string, ReportMeta> = {
  // 1. Purchase Overview (10)
  'overview-dashboard': { title: 'Purchase Dashboard Overview', category: '1. Purchase Overview' },
  'overview-summary': { title: 'Purchase Summary Report', category: '1. Purchase Overview' },
  'overview-daily': { title: 'Daily Purchase Report', category: '1. Purchase Overview' },
  'overview-weekly': { title: 'Weekly Purchase Report', category: '1. Purchase Overview' },
  'overview-monthly': { title: 'Monthly Purchase Report', category: '1. Purchase Overview' },
  'overview-yearly': { title: 'Yearly Purchase Report', category: '1. Purchase Overview' },
  'overview-comparison': { title: 'Purchase Comparison Report', category: '1. Purchase Overview' },
  'overview-trend': { title: 'Purchase Trend Report', category: '1. Purchase Overview' },
  'overview-by-branch': { title: 'Purchase by Branch', category: '1. Purchase Overview' },
  'overview-branch': { title: 'Purchase by Branch', category: '1. Purchase Overview' },
  'overview-by-department': { title: 'Purchase by Department', category: '1. Purchase Overview' },

  // 2. Requisition (PR) Reports (10)
  'pr-register': { title: 'Requisition Register', category: '2. Requisition (PR) Reports' },
  'pr-pending': { title: 'Pending Requisition', category: '2. Requisition (PR) Reports' },
  'pr-approved': { title: 'Approved Requisition', category: '2. Requisition (PR) Reports' },
  'pr-rejected': { title: 'Rejected Requisition', category: '2. Requisition (PR) Reports' },
  'pr-status': { title: 'Requisition Status Summary', category: '2. Requisition (PR) Reports' },
  'pr-item-wise': { title: 'Requisition Item-wise Report', category: '2. Requisition (PR) Reports' },
  'pr-department-wise': { title: 'Department-wise Requisition', category: '2. Requisition (PR) Reports' },
  'pr-aging': { title: 'Requisition Aging Report', category: '2. Requisition (PR) Reports' },
  'pr-vs-purchase': { title: 'Requisition vs Purchase Conversion', category: '2. Requisition (PR) Reports' },
  'pr-approval-history': { title: 'Requisition Approval History', category: '2. Requisition (PR) Reports' },

  // 3. Purchase Order (PO) Reports (12)
  'po-register': { title: 'Purchase Order Register', category: '3. Purchase Order (PO) Reports' },
  'po-open': { title: 'Open PO Report', category: '3. Purchase Order (PO) Reports' },
  'po-closed': { title: 'Closed / Completed PO Report', category: '3. Purchase Order (PO) Reports' },
  'po-pending': { title: 'Pending Approval PO Report', category: '3. Purchase Order (PO) Reports' },
  'po-cancelled': { title: 'Cancelled / Rejected PO Report', category: '3. Purchase Order (PO) Reports' },
  'po-overdue': { title: 'Overdue PO Delivery Report', category: '3. Purchase Order (PO) Reports' },
  'po-item-wise': { title: 'PO Item-wise Breakdown', category: '3. Purchase Order (PO) Reports' },
  'po-supplier-wise': { title: 'Supplier-wise PO Summary', category: '3. Purchase Order (PO) Reports' },
  'po-delivery-status': { title: 'PO Delivery Status', category: '3. Purchase Order (PO) Reports' },
  'po-vs-grn': { title: 'PO vs GRN Fulfillment Report', category: '3. Purchase Order (PO) Reports' },
  'po-amendment-history': { title: 'PO Amendment History', category: '3. Purchase Order (PO) Reports' },
  'po-approval-history': { title: 'PO Approval History', category: '3. Purchase Order (PO) Reports' },

  // 4. Goods Receiving (GRN) (12)
  'grn-register': { title: 'GRN Register', category: '4. Goods Receiving (GRN)' },
  'grn-daily': { title: 'Daily GRN Receiving Report', category: '4. Goods Receiving (GRN)' },
  'grn-pending': { title: 'Pending QC / Approval GRN', category: '4. Goods Receiving (GRN)' },
  'grn-item-wise': { title: 'Item-wise Receiving Log', category: '4. Goods Receiving (GRN)' },
  'grn-supplier-wise': { title: 'Supplier-wise Receiving Summary', category: '4. Goods Receiving (GRN)' },
  'grn-partial': { title: 'Partial Receiving Report', category: '4. Goods Receiving (GRN)' },
  'grn-excess': { title: 'Excess Receiving Report', category: '4. Goods Receiving (GRN)' },
  'grn-short': { title: 'Short Receiving Report', category: '4. Goods Receiving (GRN)' },
  'grn-damaged': { title: 'Damaged Goods Report', category: '4. Goods Receiving (GRN)' },
  'grn-rejected': { title: 'Rejected Goods Report', category: '4. Goods Receiving (GRN)' },
  'grn-po-variance': { title: 'PO vs GRN Variance Report', category: '4. Goods Receiving (GRN)' },
  'grn-warehouse-receiving': { title: 'Warehouse Receiving Summary', category: '4. Goods Receiving (GRN)' },

  // 5. Supplier Reports (12)
  'sup-list': { title: 'Supplier Master List', category: '5. Supplier Reports' },
  'sup-purchase-history': { title: 'Supplier Purchase History', category: '5. Supplier Reports' },
  'sup-purchase-summary': { title: 'Supplier-wise Purchase Summary', category: '5. Supplier Reports' },
  'sup-outstanding': { title: 'Supplier Outstanding Payable', category: '5. Supplier Reports' },
  'sup-payment-history': { title: 'Supplier Payment History', category: '5. Supplier Reports' },
  'sup-ledger': { title: 'Supplier Statement Ledger', category: '5. Supplier Reports' },
  'sup-performance': { title: 'Supplier Performance Scorecard', category: '5. Supplier Reports' },
  'sup-delivery-performance': { title: 'Supplier Delivery Performance', category: '5. Supplier Reports' },
  'sup-price-comparison': { title: 'Supplier Price Comparison', category: '5. Supplier Reports' },
  'sup-rating': { title: 'Supplier Rating & Tiering', category: '5. Supplier Reports' },
  'sup-inactive': { title: 'Inactive / Dormant Suppliers', category: '5. Supplier Reports' },
  'sup-return': { title: 'Supplier Return Summary', category: '5. Supplier Reports' },

  // 6. Purchase Invoice (12)
  'inv-register': { title: 'Purchase Invoice Register', category: '6. Purchase Invoice' },
  'inv-paid': { title: 'Paid Invoice Report', category: '6. Purchase Invoice' },
  'inv-unpaid': { title: 'Unpaid Invoice Report', category: '6. Purchase Invoice' },
  'inv-partial': { title: 'Partial Paid Invoice Report', category: '6. Purchase Invoice' },
  'inv-overdue': { title: 'Overdue Payable Invoices', category: '6. Purchase Invoice' },
  'inv-aging': { title: 'Accounts Payable Invoice Aging', category: '6. Purchase Invoice' },
  'inv-tax': { title: 'Invoice-wise Tax Breakdown', category: '6. Purchase Invoice' },
  'inv-discount': { title: 'Invoice Discount Analysis', category: '6. Purchase Invoice' },
  'inv-vs-po': { title: 'Invoice vs PO Comparison', category: '6. Purchase Invoice' },
  'inv-vs-grn': { title: 'Invoice vs GRN Comparison', category: '6. Purchase Invoice' },
  'inv-duplicate': { title: 'Duplicate Invoice Detection', category: '6. Purchase Invoice' },
  'inv-cancelled': { title: 'Cancelled Invoice Report', category: '6. Purchase Invoice' },

  // 7. Purchase Payment (14)
  'pay-register': { title: 'Payment Disbursement Register', category: '7. Purchase Payment' },
  'pay-daily': { title: 'Daily Payment Report', category: '7. Purchase Payment' },
  'pay-monthly': { title: 'Monthly Payment Summary', category: '7. Purchase Payment' },
  'pay-supplier-wise': { title: 'Supplier-wise Payment Totals', category: '7. Purchase Payment' },
  'pay-cash': { title: 'Cash Purchase Payments', category: '7. Purchase Payment' },
  'pay-bank': { title: 'Bank & EFT Payments', category: '7. Purchase Payment' },
  'pay-mfs': { title: 'Mobile Banking (MFS) Payments', category: '7. Purchase Payment' },
  'pay-advance': { title: 'Advance Supplier Payments', category: '7. Purchase Payment' },
  'pay-due': { title: 'Payment Due Schedule', category: '7. Purchase Payment' },
  'pay-allocation': { title: 'Payment Allocation Breakdown', category: '7. Purchase Payment' },
  'pay-voucher': { title: 'Payment Voucher Audit Report', category: '7. Purchase Payment' },
  'pay-cancelled': { title: 'Cancelled Payment Vouchers', category: '7. Purchase Payment' },
  'pay-refund-received': { title: 'Supplier Refund Received Report', category: '7. Purchase Payment' },
  'pay-unallocated': { title: 'Unallocated Payment Report', category: '7. Purchase Payment' },

  // 8. Purchase Return (10)
  'ret-register': { title: 'Purchase Return Register', category: '8. Purchase Return' },
  'ret-daily': { title: 'Daily Purchase Return Log', category: '8. Purchase Return' },
  'ret-supplier-wise': { title: 'Supplier-wise Return Summary', category: '8. Purchase Return' },
  'ret-item-wise': { title: 'Item-wise Return Breakdown', category: '8. Purchase Return' },
  'ret-damaged': { title: 'Damaged Item Return Report', category: '8. Purchase Return' },
  'ret-expired': { title: 'Expired Item Return Report', category: '8. Purchase Return' },
  'ret-approval': { title: 'Return Approval Status', category: '8. Purchase Return' },
  'ret-settlement': { title: 'Return Settlement Report', category: '8. Purchase Return' },
  'ret-credit-note': { title: 'Debit / Credit Note Register', category: '8. Purchase Return' },
  'ret-vs-purchase': { title: 'Purchase vs Return Ratio', category: '8. Purchase Return' },

  // 9. Purchase Analysis (12)
  'ana-item-wise': { title: 'Item-wise Purchase Analysis', category: '9. Purchase Analysis' },
  'ana-category-wise': { title: 'Category-wise Purchase Analysis', category: '9. Purchase Analysis' },
  'ana-brand-wise': { title: 'Brand-wise Purchase Analysis', category: '9. Purchase Analysis' },
  'ana-highest-item': { title: 'Highest Purchased Items', category: '9. Purchase Analysis' },
  'ana-lowest-item': { title: 'Lowest Purchased Items', category: '9. Purchase Analysis' },
  'ana-price-trend': { title: 'Purchase Price Trend', category: '9. Purchase Analysis' },
  'ana-last-price': { title: 'Last Purchase Price Matrix', category: '9. Purchase Analysis' },
  'ana-avg-price': { title: 'Average Purchase Price Report', category: '9. Purchase Analysis' },
  'ana-cost': { title: 'Purchase Cost Composition', category: '9. Purchase Analysis' },
  'ana-discount': { title: 'Purchase Discount Analysis', category: '9. Purchase Analysis' },
  'ana-tax': { title: 'Purchase Tax Analysis', category: '9. Purchase Analysis' },
  'ana-frequency': { title: 'Purchase Frequency Report', category: '9. Purchase Analysis' },

  // 10. Inventory & Purchase (12)
  'stk-purchase-in': { title: 'Purchase Stock In Report', category: '10. Inventory & Purchase' },
  'stk-movement': { title: 'Purchase Stock Movement', category: '10. Inventory & Purchase' },
  'stk-received-vs-purchased': { title: 'Received vs Purchased Stock', category: '10. Inventory & Purchase' },
  'stk-item-history': { title: 'Item Purchase History', category: '10. Inventory & Purchase' },
  'stk-warehouse': { title: 'Warehouse-wise Stock Balances', category: '10. Inventory & Purchase' },
  'stk-branch': { title: 'Branch-wise Stock Distribution', category: '10. Inventory & Purchase' },
  'stk-low-stock': { title: 'Low Stock Replenishment Suggestion', category: '10. Inventory & Purchase' },
  'stk-reorder': { title: 'Reorder Level Alert Report', category: '10. Inventory & Purchase' },
  'stk-valuation': { title: 'Inventory Stock Valuation Report', category: '10. Inventory & Purchase' },
  'stk-non-moving': { title: 'Non-moving Purchase Items', category: '10. Inventory & Purchase' },
  'stk-fast-moving': { title: 'Fast-moving Purchase Items', category: '10. Inventory & Purchase' },
  'stk-expiry': { title: 'Expiry-wise Batch Report', category: '10. Inventory & Purchase' },

  // 11. Purchase Expenses (8)
  'exp-register': { title: 'Purchase Expense Register', category: '11. Purchase Expenses' },
  'exp-transport': { title: 'Transportation Cost Report', category: '11. Purchase Expenses' },
  'exp-loading': { title: 'Loading & Unloading Report', category: '11. Purchase Expenses' },
  'exp-customs': { title: 'Customs Duty & Tariff Report', category: '11. Purchase Expenses' },
  'exp-insurance': { title: 'Marine & Transit Insurance Report', category: '11. Purchase Expenses' },
  'exp-other': { title: 'Other Purchase Charges', category: '11. Purchase Expenses' },
  'exp-landed-cost': { title: 'Landed Cost Allocation Report', category: '11. Purchase Expenses' },
  'exp-allocation': { title: 'Expense Allocation Breakdown', category: '11. Purchase Expenses' },

  // 12. Tax & Compliance (8)
  'tax-vat': { title: 'Purchase VAT Register', category: '12. Tax & Compliance' },
  'tax-purchase': { title: 'Purchase Tax Summary', category: '12. Tax & Compliance' },
  'tax-vat-deduction': { title: 'VAT Deduction at Source (VDS)', category: '12. Tax & Compliance' },
  'tax-deduction': { title: 'Tax Deduction at Source (TDS)', category: '12. Tax & Compliance' },
  'tax-vat-challan': { title: 'VAT Challan Tracking Report', category: '12. Tax & Compliance' },
  'tax-mushak': { title: 'Mushak 6.3 / Purchase Compliance', category: '12. Tax & Compliance' },
  'tax-exemption': { title: 'Tax Exempt Purchases', category: '12. Tax & Compliance' },
  'tax-summary': { title: 'Tax-wise Purchase Summary', category: '12. Tax & Compliance' },

  // 13. Audit & Control (10)
  'aud-activity-log': { title: 'Purchase Activity Log', category: '13. Audit & Control' },
  'aud-edit-history': { title: 'Purchase Edit History', category: '13. Audit & Control' },
  'aud-delete-history': { title: 'Purchase Delete History', category: '13. Audit & Control' },
  'aud-approval-log': { title: 'Purchase Approval Log', category: '13. Audit & Control' },
  'aud-price-change': { title: 'Purchase Price Change Log', category: '13. Audit & Control' },
  'aud-unauthorized': { title: 'Unauthorized Purchase Exceptions', category: '13. Audit & Control' },
  'aud-duplicate': { title: 'Duplicate Purchase Detection', category: '13. Audit & Control' },
  'aud-policy-violation': { title: 'Policy Violation Report', category: '13. Audit & Control' },
  'aud-cancellation': { title: 'Cancellation History', category: '13. Audit & Control' },
  'aud-user-wise': { title: 'User-wise Purchase Activity', category: '13. Audit & Control' },

  // 14. RFQ & CS Savings (6)
  'cs-savings-award': { title: 'CS Savings & Award Report', category: '14. RFQ & CS Savings' },
  'rfq-comparison': { title: 'RFQ Comparison Report', category: '14. RFQ & CS Savings' },
  'rfq-quotation-analysis': { title: 'Supplier Quotation Analysis', category: '14. RFQ & CS Savings' },
  'rfq-bid-evaluation': { title: 'Bid Evaluation Scorecard', category: '14. RFQ & CS Savings' },
  'rfq-cycle-time': { title: 'Procurement Cycle Time Report', category: '14. RFQ & CS Savings' },
  'rfq-lead-time': { title: 'Supplier Lead Time Analysis', category: '14. RFQ & CS Savings' },

  // 15. Warranty & Serial (4)
  'war-serial-registry': { title: 'Warranty & Serial Registry', category: '15. Warranty & Serial' },
  'war-claim-history': { title: 'Warranty Claim History', category: '15. Warranty & Serial' },
  'war-expiry-alert': { title: 'Warranty Expiry Alert', category: '15. Warranty & Serial' },
  'war-serial-movement': { title: 'Serial-wise Movement Log', category: '15. Warranty & Serial' },

  // 16. Budget & Contract (4)
  'bud-vs-actual': { title: 'Purchase Budget vs Actual', category: '16. Budget & Contract' },
  'bud-contract-purchase': { title: 'Contract Purchase Utilization', category: '16. Budget & Contract' },
  'bud-blanket-po': { title: 'Blanket PO Utilization', category: '16. Budget & Contract' },
  'bud-price-variance': { title: 'Purchase Price Variance (PPV)', category: '16. Budget & Contract' },

  // 17. Special Control (10)
  'ctrl-three-way-match': { title: 'Three-Way Matching Report', category: '17. Special Control' },
  'ctrl-duplicate-payment': { title: 'Duplicate Payment Detection', category: '17. Special Control' },
  'ctrl-maverick-purchase': { title: 'Maverick Purchase Report', category: '17. Special Control' },
  'ctrl-supplier-concentration': { title: 'Supplier Concentration Risk', category: '17. Special Control' },
  'ctrl-purchase-commitment': { title: 'Open Purchase Commitment', category: '17. Special Control' },
  'ctrl-unmatched-grn': { title: 'Unmatched GRN Report', category: '17. Special Control' },
  'ctrl-unbilled-receipt': { title: 'Unbilled Receipt Accrual', category: '17. Special Control' },
  'ctrl-return-recovery': { title: 'Return Recovery & Credit Tracking', category: '17. Special Control' },
  'ctrl-price-change-alert': { title: 'Supplier Price Change Alert', category: '17. Special Control' },
  'ctrl-approval-bottleneck': { title: 'Approval Bottleneck Report', category: '17. Special Control' },
};

export function buildPurchasingReportsDashboard(db: any) {
  const purchases = (db.purchases || []).filter((p: any) => !p.isDeleted);
  const pos = (db.purchaseOrders || []).filter((o: any) => !o.isDeleted);
  const returns = (db.purchaseReturns || []).filter((r: any) => !r.isDeleted);
  const suppliers = db.suppliers || [];
  const branches = db.branches || [];
  const products = db.products || [];

  const totalPurchase = round2(purchases.reduce((s: number, p: any) => s + Number(p.grandTotal || 0), 0));
  const totalPaid = round2(purchases.reduce((s: number, p: any) => s + Number(p.paidAmount || 0), 0));
  const outstanding = round2(purchases.reduce((s: number, p: any) => s + Number(p.dueAmount || 0), 0));
  const pendingPurchaseOrders = pos.filter((o: any) =>
    ['Draft', 'PendingApproval', 'UnderReview', 'Approved', 'Sent', 'Partial'].includes(o.status)
  ).length;
  const totalReturnValue = round2(returns.reduce((s: number, r: any) => s + Number(r.totalAmount || 0), 0));

  const monthlyMap = new Map<string, number>();
  purchases.forEach((p: any) => {
    const ym = dateOnly(p.purchaseDate || p.createdAt).slice(0, 7) || '2026-12';
    monthlyMap.set(ym, (monthlyMap.get(ym) || 0) + Number(p.grandTotal || 0));
  });
  const monthlyTrend = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, value]) => ({ label, value: round2(value) }));

  const catMap = new Map<string, number>();
  const itemMap = new Map<string, number>();
  purchases.forEach((p: any) => {
    (p.items || []).forEach((it: any) => {
      const prod = products.find((pr: any) => pr.id === it.productId);
      const cat = prod?.categoryName || 'General Inventory';
      const amt = Number(it.total || Number(it.quantity || 0) * Number(it.unitCost || 0));
      catMap.set(cat, (catMap.get(cat) || 0) + amt);
      itemMap.set(it.productName || prod?.name || 'Item', (itemMap.get(it.productName || prod?.name || 'Item') || 0) + amt);
    });
  });
  const categoryWise = Array.from(catMap.entries()).map(([label, value]) => ({ label, value: round2(value) }));
  const top10Items = Array.from(itemMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([label, value]) => ({ label, value: round2(value) }));

  const supMap = new Map<string, number>();
  purchases.forEach((p: any) => {
    const sName = p.supplierName || suppliers.find((s: any) => s.id === p.supplierId)?.name || 'Unknown Supplier';
    supMap.set(sName, (supMap.get(sName) || 0) + Number(p.grandTotal || 0));
  });
  const supplierWise = Array.from(supMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => ({ label, value: round2(value) }));

  const branchMap = new Map<string, number>();
  purchases.forEach((p: any) => {
    const bName = p.branchName || branches.find((b: any) => b.id === p.branchId)?.name || 'Dhaka Corporate HQ';
    branchMap.set(bName, (branchMap.get(bName) || 0) + Number(p.grandTotal || 0));
  });
  const branchWise = Array.from(branchMap.entries()).map(([label, value]) => ({ label, value: round2(value) }));

  const totalShipping = round2(purchases.reduce((s: number, p: any) => s + Number(p.shippingCost || 0), 0));
  const totalTax = round2(purchases.reduce((s: number, p: any) => s + Number(p.totalTax || 0), 0));
  const totalDiscount = round2(purchases.reduce((s: number, p: any) => s + Number(p.totalDiscount || 0), 0));
  const totalSubTotal = round2(purchases.reduce((s: number, p: any) => s + Number(p.subTotal || 0), 0));

  return {
    kpi: {
      totalPurchase,
      TotalPurchase: totalPurchase,
      outstanding,
      Outstanding: outstanding,
      totalSuppliers: suppliers.length,
      TotalSuppliers: suppliers.length,
      pendingPurchaseOrders,
      PendingPurchaseOrders: pendingPurchaseOrders,
    },
    charts: {
      monthlyTrend,
      categoryWise,
      supplierWise,
      purchaseVsReturn: [
        { label: 'Gross Purchases', value: totalPurchase },
        { label: 'Purchase Returns', value: totalReturnValue },
      ],
      paidVsUnpaid: [
        { label: 'Paid Settled', value: totalPaid },
        { label: 'Unpaid / Payable Due', value: outstanding },
      ],
      top10Items,
      branchWise,
      expenseBreakdown: [
        { label: 'Base Goods Value', value: totalSubTotal },
        { label: 'VAT / Input Tax', value: totalTax },
        { label: 'Freight & Shipping', value: totalShipping },
        { label: 'Trade Discounts', value: totalDiscount },
      ],
    },
  };
}

export function buildPurchaseReport(db: any, rawKey: string, filters: ReportFilter = {}): PurchaseReportOutput | null {
  const reportKey = rawKey === 'overview-branch' ? 'overview-by-branch' : rawKey;
  const meta = REPORT_CATALOG_META[reportKey];
  if (!meta) return null;

  const {
    fromDate,
    toDate,
    branchId,
    warehouseId,
    supplierId,
    departmentId,
    status,
    paymentStatus,
    search,
  } = filters;

  const suppliers = db.suppliers || [];
  const branches = db.branches || [];
  const warehouses = db.warehouses || [];
  const products = db.products || [];
  const categories = db.categories || [];
  const brands = db.brands || [];

  const activePurchases = (db.purchases || []).filter((p: any) => !p.isDeleted);
  const allPurchases = db.purchases || [];
  const activePrs = (db.purchaseRequisitions || []).filter((r: any) => !r.isDeleted);
  const activeRfqs = (db.rfqs || []).filter((r: any) => !r.isDeleted);
  const activeQuotes = (db.supplierQuotations || []).filter((q: any) => !q.isDeleted);
  const activePos = (db.purchaseOrders || []).filter((o: any) => !o.isDeleted);
  const allPos = db.purchaseOrders || [];
  const activeGrns = (db.grns || []).filter((g: any) => !g.isDeleted);
  const activePayments = (db.purchasePayments || []).filter((p: any) => !p.isDeleted);
  const allPayments = db.purchasePayments || [];
  const activeReturns = (db.purchaseReturns || []).filter((r: any) => !r.isDeleted);
  const stockBalances = db.stockBalances || [];
  const serials = db.productSerials || [];
  const warrantyClaims = db.warrantyClaims || [];
  const threeWayMatches = db.threeWayMatches || [];
  const importLcs = db.importLcs || [];
  const evaluations = db.supplierEvaluations || [];
  const budgets = db.budgets || [];
  const auditLogs = db.purchaseAuditLogs || [];
  const approvalsPending = db.approvalsPending || [];
  const approvalsHistory = db.approvalsHistory || [];

  const filterPurchase = (p: any) =>
    inDateRange(p.purchaseDate || p.createdAt, fromDate, toDate) &&
    (!branchId || p.branchId === branchId) &&
    (!warehouseId || p.warehouseId === warehouseId) &&
    (!supplierId || p.supplierId === supplierId) &&
    (!status || status === 'all' || String(p.purchaseStatus || p.status || '').toLowerCase() === status.toLowerCase()) &&
    (!paymentStatus || paymentStatus === 'all' || String(p.paymentStatus || '').toLowerCase() === paymentStatus.toLowerCase()) &&
    matchesSearch(p, search);

  const filterPr = (r: any) =>
    inDateRange(r.requisitionDate || r.createdAt, fromDate, toDate) &&
    (!branchId || r.branchId === branchId) &&
    (!warehouseId || r.warehouseId === warehouseId) &&
    (!departmentId || r.departmentId === departmentId) &&
    (!status || status === 'all' || String(r.status || '').toLowerCase() === status.toLowerCase()) &&
    matchesSearch(r, search);

  const filterPo = (o: any) =>
    inDateRange(o.orderDate || o.createdAt, fromDate, toDate) &&
    (!branchId || o.branchId === branchId) &&
    (!warehouseId || o.warehouseId === warehouseId) &&
    (!supplierId || o.supplierId === supplierId) &&
    (!status || status === 'all' || String(o.status || '').toLowerCase() === status.toLowerCase()) &&
    matchesSearch(o, search);

  const filterGrn = (g: any) =>
    inDateRange(g.receivedDate || g.createdAt, fromDate, toDate) &&
    (!branchId || g.branchId === branchId) &&
    (!warehouseId || g.warehouseId === warehouseId) &&
    (!supplierId || supplierId === supplierId) &&
    (!status || status === 'all' || String(g.status || g.inspectionStatus || '').toLowerCase() === status.toLowerCase()) &&
    matchesSearch(g, search);

  const filterPayment = (p: any) =>
    inDateRange(p.paymentDate || p.createdAt, fromDate, toDate) &&
    (!supplierId || p.supplierId === supplierId) &&
    (!status || status === 'all' || String(p.status || '').toLowerCase() === status.toLowerCase()) &&
    matchesSearch(p, search);

  const filterReturn = (r: any) =>
    inDateRange(r.returnDate || r.createdAt, fromDate, toDate) &&
    (!warehouseId || r.warehouseId === warehouseId) &&
    (!supplierId || r.supplierId === supplierId) &&
    (!status || status === 'all' || String(r.status || '').toLowerCase() === status.toLowerCase()) &&
    matchesSearch(r, search);

  const finalize = (columns: ReportColumn[], rows: Array<Record<string, any>>, summaryOverride?: Record<string, any>): PurchaseReportOutput => {
    const filteredRows = search ? rows.filter((r) => matchesSearch(r, search)) : rows;
    const summary: Record<string, any> = summaryOverride || {};
    if (!summaryOverride) {
      columns.forEach((c) => {
        if (c.format === 'currency' || c.format === 'number') {
          summary[c.key] = round2(filteredRows.reduce((s, r) => s + (Number(r[c.key]) || 0), 0));
        }
      });
    }
    return {
      reportKey,
      title: meta.title,
      category: meta.category,
      columns,
      rows: filteredRows,
      summary,
      totalCount: filteredRows.length,
    };
  };

  // =========================================================================
  // 1. PURCHASE OVERVIEW
  // =========================================================================
  if (reportKey.startsWith('overview-')) {
    const purList = activePurchases.filter(filterPurchase);

    if (reportKey === 'overview-by-branch') {
      const grp = new Map<string, any>();
      purList.forEach((p: any) => {
        const key = p.branchName || branches.find((b: any) => b.id === p.branchId)?.name || 'Dhaka Corporate HQ & Showroom';
        const cur = grp.get(key) || { branchName: key, billsCount: 0, totalQty: 0, subTotal: 0, totalTax: 0, grandTotal: 0, paidAmount: 0, dueAmount: 0 };
        cur.billsCount += 1;
        cur.totalQty += Number(p.totalQty || 0);
        cur.subTotal += Number(p.subTotal || 0);
        cur.totalTax += Number(p.totalTax || 0);
        cur.grandTotal += Number(p.grandTotal || 0);
        cur.paidAmount += Number(p.paidAmount || 0);
        cur.dueAmount += Number(p.dueAmount || 0);
        grp.set(key, cur);
      });
      return finalize(
        [
          col('branchName', 'Branch / Office'),
          col('billsCount', 'Bills', 'number'),
          col('totalQty', 'Total Qty', 'number'),
          col('subTotal', 'Sub Total', 'currency'),
          col('totalTax', 'Tax', 'currency'),
          col('grandTotal', 'Grand Total', 'currency'),
          col('paidAmount', 'Paid', 'currency'),
          col('dueAmount', 'Due Balance', 'currency'),
        ],
        Array.from(grp.values())
      );
    }

    if (reportKey === 'overview-by-department') {
      const grp = new Map<string, any>();
      activePrs.filter(filterPr).forEach((pr: any) => {
        const key = pr.departmentName || pr.department || 'General Operations';
        const cur = grp.get(key) || { department: key, requisitionsCount: 0, totalQty: 0, estimatedSpend: 0, approvedCount: 0 };
        cur.requisitionsCount += 1;
        cur.totalQty += Number(pr.totalQty || 0);
        cur.estimatedSpend += Number(pr.totalEstimated || pr.estimatedTotal || 0);
        if (pr.status === 'Approved') cur.approvedCount += 1;
        grp.set(key, cur);
      });
      return finalize(
        [
          col('department', 'Department'),
          col('requisitionsCount', 'PR Count', 'number'),
          col('approvedCount', 'Approved PRs', 'number'),
          col('totalQty', 'Requested Qty', 'number'),
          col('estimatedSpend', 'Estimated Spend', 'currency'),
        ],
        Array.from(grp.values())
      );
    }

    if (['overview-daily', 'overview-weekly', 'overview-monthly', 'overview-yearly', 'overview-trend', 'overview-comparison'].includes(reportKey)) {
      const grp = new Map<string, any>();
      purList.forEach((p: any) => {
        const d = dateOnly(p.purchaseDate || p.createdAt) || '2026-12-01';
        let period = d;
        if (reportKey === 'overview-monthly' || reportKey === 'overview-trend') period = d.slice(0, 7);
        else if (reportKey === 'overview-yearly') period = d.slice(0, 4);
        else if (reportKey === 'overview-weekly') {
          const dt = new Date(d);
          const wk = Math.ceil((dt.getDate() + 6 - dt.getDay()) / 7);
          period = `${d.slice(0, 7)} W${wk}`;
        } else if (reportKey === 'overview-comparison') {
          period = `${d.slice(0, 7)} (${p.supplierName || 'Vendor'})`;
        }
        const cur = grp.get(period) || { period, billsCount: 0, totalQty: 0, subTotal: 0, totalTax: 0, grandTotal: 0, paidAmount: 0, dueAmount: 0 };
        cur.billsCount += 1;
        cur.totalQty += Number(p.totalQty || 0);
        cur.subTotal += Number(p.subTotal || 0);
        cur.totalTax += Number(p.totalTax || 0);
        cur.grandTotal += Number(p.grandTotal || 0);
        cur.paidAmount += Number(p.paidAmount || 0);
        cur.dueAmount += Number(p.dueAmount || 0);
        grp.set(period, cur);
      });
      return finalize(
        [
          col('period', 'Period / Dimension'),
          col('billsCount', 'Bills', 'number'),
          col('totalQty', 'Total Qty', 'number'),
          col('subTotal', 'Sub Total', 'currency'),
          col('totalTax', 'Tax', 'currency'),
          col('grandTotal', 'Grand Total', 'currency'),
          col('paidAmount', 'Paid Amount', 'currency'),
          col('dueAmount', 'Due Amount', 'currency'),
        ],
        Array.from(grp.values())
      );
    }

    // overview-dashboard & overview-summary
    return finalize(
      [
        col('invoiceNo', 'Invoice / Bill No'),
        col('purchaseDate', 'Date', 'date'),
        col('supplierName', 'Supplier'),
        col('poNumber', 'Linked PO'),
        col('branchName', 'Branch'),
        col('totalQty', 'Qty', 'number'),
        col('grandTotal', 'Grand Total', 'currency'),
        col('paidAmount', 'Paid', 'currency'),
        col('dueAmount', 'Due', 'currency'),
        col('paymentStatus', 'Payment Status'),
      ],
      purList.map((p: any) => ({
        invoiceNo: p.invoiceNo || p.invoiceNumber || p.purchaseNumber,
        purchaseDate: dateOnly(p.purchaseDate),
        supplierName: p.supplierName,
        poNumber: p.poNumber || 'Direct',
        branchName: p.branchName || 'HQ',
        totalQty: Number(p.totalQty || 0),
        grandTotal: Number(p.grandTotal || 0),
        paidAmount: Number(p.paidAmount || 0),
        dueAmount: Number(p.dueAmount || 0),
        paymentStatus: p.paymentStatus,
      }))
    );
  }

  // =========================================================================
  // 2. REQUISITION (PR) REPORTS
  // =========================================================================
  if (reportKey.startsWith('pr-')) {
    let prs = activePrs.filter(filterPr);
    if (reportKey === 'pr-pending') prs = prs.filter((r: any) => ['Pending', 'PendingApproval', 'UnderReview'].includes(r.status));
    if (reportKey === 'pr-approved') prs = prs.filter((r: any) => r.status === 'Approved');
    if (reportKey === 'pr-rejected') prs = prs.filter((r: any) => r.status === 'Rejected');

    if (reportKey === 'pr-item-wise') {
      const rows: any[] = [];
      prs.forEach((r: any) => {
        (r.items || []).forEach((it: any) => {
          rows.push({
            requisitionNo: r.requisitionNo,
            requisitionDate: dateOnly(r.requisitionDate),
            departmentName: r.departmentName || r.department,
            productName: it.productName,
            sku: it.sku,
            quantity: Number(it.quantity || 0),
            estimatedPrice: Number(it.estimatedPrice || it.estimatedUnitPrice || 0),
            totalEstimated: Number(it.totalEstimated || it.estimatedTotal || 0),
            status: r.status,
          });
        });
      });
      return finalize(
        [
          col('requisitionNo', 'PR No'),
          col('requisitionDate', 'Date', 'date'),
          col('departmentName', 'Department'),
          col('productName', 'Product'),
          col('sku', 'SKU'),
          col('quantity', 'Qty', 'number'),
          col('estimatedPrice', 'Est. Rate', 'currency'),
          col('totalEstimated', 'Total Est.', 'currency'),
          col('status', 'Status'),
        ],
        rows
      );
    }

    if (reportKey === 'pr-department-wise' || reportKey === 'pr-status') {
      const grp = new Map<string, any>();
      prs.forEach((r: any) => {
        const key = reportKey === 'pr-department-wise' ? r.departmentName || r.department || 'General' : r.status || 'Pending';
        const cur = grp.get(key) || { groupKey: key, count: 0, totalQty: 0, totalEstimated: 0 };
        cur.count += 1;
        cur.totalQty += Number(r.totalQty || 0);
        cur.totalEstimated += Number(r.totalEstimated || r.estimatedTotal || 0);
        grp.set(key, cur);
      });
      return finalize(
        [
          col('groupKey', reportKey === 'pr-department-wise' ? 'Department' : 'PR Status'),
          col('count', 'Total PRs', 'number'),
          col('totalQty', 'Total Qty', 'number'),
          col('totalEstimated', 'Total Est. Value', 'currency'),
        ],
        Array.from(grp.values())
      );
    }

    if (reportKey === 'pr-vs-purchase') {
      return finalize(
        [
          col('requisitionNo', 'PR No'),
          col('departmentName', 'Department'),
          col('prEstimated', 'PR Est. Budget', 'currency'),
          col('poNumber', 'Converted PO'),
          col('poAmount', 'PO Committed', 'currency'),
          col('variance', 'Budget Variance', 'currency'),
          col('conversionStatus', 'Status'),
        ],
        prs.map((r: any) => {
          const linkedPo = activePos.find((o: any) => o.requisitionId === r.id || o.requisitionNo === r.requisitionNo);
          const est = Number(r.totalEstimated || r.estimatedTotal || 0);
          const poAmt = Number(linkedPo?.totalAmount || 0);
          return {
            requisitionNo: r.requisitionNo,
            departmentName: r.departmentName || r.department,
            prEstimated: est,
            poNumber: linkedPo?.poNumber || 'Not Ordered',
            poAmount: poAmt,
            variance: round2(est - poAmt),
            conversionStatus: linkedPo ? 'Converted to PO' : r.status,
          };
        })
      );
    }

    if (reportKey === 'pr-approval-history') {
      const prLogs = approvalsHistory
        .filter((h: any) => h.documentType === 'PurchaseRequisition')
        .map((h: any) => ({
          documentNumber: h.documentNumber,
          action: h.action,
          actionByName: h.actionByName,
          actionAt: dateOnly(h.actionAt),
          comments: h.comments || '-',
        }));
      return finalize(
        [
          col('documentNumber', 'PR No'),
          col('action', 'Decision'),
          col('actionByName', 'Approver'),
          col('actionAt', 'Action Date', 'date'),
          col('comments', 'Remarks'),
        ],
        prLogs
      );
    }

    // pr-register, pr-pending, pr-approved, pr-rejected, pr-aging
    const now = Date.now();
    return finalize(
      [
        col('requisitionNo', 'PR No'),
        col('requisitionDate', 'Date', 'date'),
        col('requiredDate', 'Required By', 'date'),
        col('departmentName', 'Department'),
        col('requesterName', 'Requester'),
        col('priority', 'Priority'),
        col('ageDays', 'Age (Days)', 'number'),
        col('totalQty', 'Total Qty', 'number'),
        col('totalEstimated', 'Est. Value', 'currency'),
        col('status', 'Status'),
      ],
      prs.map((r: any) => ({
        requisitionNo: r.requisitionNo,
        requisitionDate: dateOnly(r.requisitionDate),
        requiredDate: dateOnly(r.requiredDate || r.requiredByDate),
        departmentName: r.departmentName || r.department,
        requesterName: r.requesterName || r.requestedByName,
        priority: r.priority,
        ageDays: Math.max(0, Math.floor((now - new Date(r.createdAt || r.requisitionDate).getTime()) / 86400000)),
        totalQty: Number(r.totalQty || 0),
        totalEstimated: Number(r.totalEstimated || r.estimatedTotal || 0),
        status: r.status,
      }))
    );
  }

  // =========================================================================
  // 3. PURCHASE ORDER (PO) REPORTS
  // =========================================================================
  if (reportKey.startsWith('po-')) {
    let pos = activePos.filter(filterPo);
    if (reportKey === 'po-open') pos = pos.filter((o: any) => ['Approved', 'Sent', 'Partial'].includes(o.status));
    if (reportKey === 'po-closed') pos = pos.filter((o: any) => o.status === 'Completed');
    if (reportKey === 'po-pending') pos = pos.filter((o: any) => ['Draft', 'PendingApproval', 'UnderReview'].includes(o.status));
    if (reportKey === 'po-cancelled') pos = pos.filter((o: any) => ['Cancelled', 'Rejected'].includes(o.status));
    if (reportKey === 'po-overdue') {
      const today = new Date().toISOString().slice(0, 10);
      pos = pos.filter((o: any) => o.status !== 'Completed' && o.status !== 'Cancelled' && (o.expectedDeliveryDate || o.expectedDate || '') < today);
    }

    if (reportKey === 'po-item-wise') {
      const rows: any[] = [];
      pos.forEach((o: any) => {
        (o.lines || o.items || []).forEach((ln: any) => {
          rows.push({
            poNumber: o.poNumber,
            orderDate: dateOnly(o.orderDate),
            supplierName: o.supplierName,
            productName: ln.productName,
            sku: ln.sku,
            orderedQty: Number(ln.quantity ?? ln.orderedQuantity ?? 0),
            receivedQty: Number(ln.receivedQuantity || 0),
            remainingQty: Number(ln.remainingQuantity ?? Math.max(0, Number(ln.quantity || 0) - Number(ln.receivedQuantity || 0))),
            unitPrice: Number(ln.unitPrice || 0),
            totalLineAmount: Number(ln.totalLineAmount || ln.totalPrice || 0),
          });
        });
      });
      return finalize(
        [
          col('poNumber', 'PO No'),
          col('orderDate', 'Order Date', 'date'),
          col('supplierName', 'Supplier'),
          col('productName', 'Product'),
          col('orderedQty', 'Ordered', 'number'),
          col('receivedQty', 'Received', 'number'),
          col('remainingQty', 'Pending', 'number'),
          col('unitPrice', 'Unit Price', 'currency'),
          col('totalLineAmount', 'Line Total', 'currency'),
        ],
        rows
      );
    }

    if (reportKey === 'po-supplier-wise') {
      const grp = new Map<string, any>();
      pos.forEach((o: any) => {
        const cur = grp.get(o.supplierName) || { supplierName: o.supplierName, ordersCount: 0, totalOrderedQty: 0, totalReceivedQty: 0, totalAmount: 0 };
        cur.ordersCount += 1;
        cur.totalOrderedQty += Number(o.totalOrderedQty || o.poQty || 0);
        cur.totalReceivedQty += Number(o.totalReceivedQty || o.grnQty || 0);
        cur.totalAmount += Number(o.totalAmount || 0);
        grp.set(o.supplierName, cur);
      });
      return finalize(
        [
          col('supplierName', 'Supplier'),
          col('ordersCount', 'PO Count', 'number'),
          col('totalOrderedQty', 'Ordered Qty', 'number'),
          col('totalReceivedQty', 'Received Qty', 'number'),
          col('totalAmount', 'Total PO Value', 'currency'),
        ],
        Array.from(grp.values())
      );
    }

    if (reportKey === 'po-vs-grn' || reportKey === 'po-delivery-status') {
      return finalize(
        [
          col('poNumber', 'PO No'),
          col('supplierName', 'Supplier'),
          col('orderDate', 'Order Date', 'date'),
          col('expectedDeliveryDate', 'Expected Delivery', 'date'),
          col('orderedQty', 'PO Qty', 'number'),
          col('receivedQty', 'GRN Received Qty', 'number'),
          col('pendingQty', 'Remaining Qty', 'number'),
          col('totalAmount', 'PO Value', 'currency'),
          col('status', 'Fulfillment Status'),
        ],
        pos.map((o: any) => {
          const ordered = Number(o.totalOrderedQty || o.poQty || 0);
          const received = Number(o.totalReceivedQty || o.grnQty || 0);
          return {
            poNumber: o.poNumber,
            supplierName: o.supplierName,
            orderDate: dateOnly(o.orderDate),
            expectedDeliveryDate: dateOnly(o.expectedDeliveryDate || o.expectedDate),
            orderedQty: ordered,
            receivedQty: received,
            pendingQty: Math.max(0, ordered - received),
            totalAmount: Number(o.totalAmount || 0),
            status: o.status,
          };
        })
      );
    }

    if (reportKey === 'po-approval-history' || reportKey === 'po-amendment-history') {
      const logs = auditLogs
        .filter((l: any) => l.entityType === 'PurchaseOrder' && (reportKey === 'po-approval-history' ? true : l.action === 'Update'))
        .map((l: any) => ({
          documentNumber: l.documentNumber,
          action: l.action,
          performedByName: l.performedByName,
          createdAt: dateOnly(l.createdAt),
          details: l.details,
        }));
      return finalize(
        [
          col('documentNumber', 'PO No'),
          col('action', 'Action'),
          col('performedByName', 'User'),
          col('createdAt', 'Timestamp', 'date'),
          col('details', 'Audit Details'),
        ],
        logs
      );
    }

    return finalize(
      [
        col('poNumber', 'PO Number'),
        col('orderDate', 'Order Date', 'date'),
        col('expectedDeliveryDate', 'Expected Date', 'date'),
        col('supplierName', 'Supplier'),
        col('branchName', 'Branch'),
        col('totalOrderedQty', 'Ordered Qty', 'number'),
        col('totalReceivedQty', 'Received Qty', 'number'),
        col('totalAmount', 'Total Amount', 'currency'),
        col('status', 'Status'),
      ],
      pos.map((o: any) => ({
        poNumber: o.poNumber,
        orderDate: dateOnly(o.orderDate),
        expectedDeliveryDate: dateOnly(o.expectedDeliveryDate || o.expectedDate),
        supplierName: o.supplierName,
        branchName: o.branchName || 'HQ',
        totalOrderedQty: Number(o.totalOrderedQty || o.poQty || 0),
        totalReceivedQty: Number(o.totalReceivedQty || o.grnQty || 0),
        totalAmount: Number(o.totalAmount || 0),
        status: o.status,
      }))
    );
  }

  // =========================================================================
  // 4. GOODS RECEIVING (GRN) REPORTS
  // =========================================================================
  if (reportKey.startsWith('grn-')) {
    let grnList = activeGrns.filter(filterGrn);
    if (reportKey === 'grn-pending') grnList = grnList.filter((g: any) => g.status !== 'Approved');
    if (reportKey === 'grn-partial') grnList = grnList.filter((g: any) => g.inspectionStatus === 'PartialPass' || Number(g.totalAcceptedQty) < Number(g.totalReceivedQty));
    if (reportKey === 'grn-rejected' || reportKey === 'grn-damaged') {
      grnList = grnList.filter((g: any) => Number(g.totalRejectedQty || 0) > 0 || (g.lines || []).some((l: any) => Number(l.damagedQuantity || 0) > 0));
    }

    if (['grn-item-wise', 'grn-excess', 'grn-short', 'grn-damaged', 'grn-rejected', 'grn-po-variance'].includes(reportKey)) {
      const rows: any[] = [];
      grnList.forEach((g: any) => {
        (g.lines || g.items || []).forEach((ln: any) => {
          const ordered = Number(ln.orderedQuantity ?? ln.orderedQty ?? 0);
          const delivered = Number(ln.deliveredQuantity ?? ln.receivedQty ?? 0);
          const accepted = Number(ln.acceptedQuantity ?? ln.acceptedQty ?? delivered);
          const rejected = Number(ln.rejectedQuantity ?? ln.rejectedQty ?? 0);
          const damaged = Number(ln.damagedQuantity ?? 0);
          const variance = delivered - ordered;
          if (reportKey === 'grn-excess' && variance <= 0) return;
          if (reportKey === 'grn-short' && variance >= 0) return;
          if (reportKey === 'grn-damaged' && damaged <= 0) return;
          if (reportKey === 'grn-rejected' && rejected <= 0) return;
          rows.push({
            grnNumber: g.grnNumber,
            poNumber: g.poNumber,
            receivedDate: dateOnly(g.receivedDate),
            supplierName: g.supplierName,
            warehouseName: g.warehouseName,
            productName: ln.productName,
            orderedQty: ordered,
            deliveredQty: delivered,
            acceptedQty: accepted,
            rejectedQty: rejected,
            damagedQty: damaged,
            varianceQty: variance,
          });
        });
      });
      return finalize(
        [
          col('grnNumber', 'GRN No'),
          col('poNumber', 'PO No'),
          col('receivedDate', 'Date', 'date'),
          col('supplierName', 'Supplier'),
          col('productName', 'Product'),
          col('orderedQty', 'Ordered', 'number'),
          col('deliveredQty', 'Delivered', 'number'),
          col('acceptedQty', 'Accepted', 'number'),
          col('rejectedQty', 'Rejected', 'number'),
          col('damagedQty', 'Damaged', 'number'),
          col('varianceQty', 'Variance', 'number'),
        ],
        rows
      );
    }

    if (reportKey === 'grn-supplier-wise' || reportKey === 'grn-warehouse-receiving') {
      const grp = new Map<string, any>();
      grnList.forEach((g: any) => {
        const key = reportKey === 'grn-supplier-wise' ? g.supplierName : g.warehouseName;
        const cur = grp.get(key) || { groupKey: key, grnCount: 0, totalReceivedQty: 0, totalAcceptedQty: 0, totalRejectedQty: 0, grandTotal: 0 };
        cur.grnCount += 1;
        cur.totalReceivedQty += Number(g.totalReceivedQty || 0);
        cur.totalAcceptedQty += Number(g.totalAcceptedQty || 0);
        cur.totalRejectedQty += Number(g.totalRejectedQty || 0);
        cur.grandTotal += Number(g.grandTotal || 0);
        grp.set(key, cur);
      });
      return finalize(
        [
          col('groupKey', reportKey === 'grn-supplier-wise' ? 'Supplier' : 'Warehouse'),
          col('grnCount', 'GRN Count', 'number'),
          col('totalReceivedQty', 'Received Qty', 'number'),
          col('totalAcceptedQty', 'Accepted Qty', 'number'),
          col('totalRejectedQty', 'Rejected Qty', 'number'),
          col('grandTotal', 'Consignment Value', 'currency'),
        ],
        Array.from(grp.values())
      );
    }

    return finalize(
      [
        col('grnNumber', 'GRN Number'),
        col('receivedDate', 'Received Date', 'date'),
        col('poNumber', 'Linked PO'),
        col('supplierName', 'Supplier'),
        col('warehouseName', 'Warehouse'),
        col('totalReceivedQty', 'Received Qty', 'number'),
        col('totalAcceptedQty', 'Accepted Qty', 'number'),
        col('totalRejectedQty', 'Rejected Qty', 'number'),
        col('inspectionStatus', 'QC Status'),
        col('status', 'Approval Status'),
      ],
      grnList.map((g: any) => ({
        grnNumber: g.grnNumber,
        receivedDate: dateOnly(g.receivedDate),
        poNumber: g.poNumber || 'Direct',
        supplierName: g.supplierName,
        warehouseName: g.warehouseName,
        totalReceivedQty: Number(g.totalReceivedQty || g.totalAcceptedQty || 0),
        totalAcceptedQty: Number(g.totalAcceptedQty || 0),
        totalRejectedQty: Number(g.totalRejectedQty || 0),
        inspectionStatus: g.inspectionStatus || 'Passed',
        status: g.status,
      }))
    );
  }

  // =========================================================================
  // 5. SUPPLIER REPORTS
  // =========================================================================
  if (reportKey.startsWith('sup-')) {
    let sups = suppliers.filter((s: any) => !supplierId || s.id === supplierId);
    if (reportKey === 'sup-inactive') sups = sups.filter((s: any) => !s.isActive);
    if (reportKey === 'sup-outstanding') sups = sups.filter((s: any) => Number(s.outstandingBalance ?? s.balance ?? 0) > 0);

    if (reportKey === 'sup-purchase-history') {
      return finalize(
        [
          col('supplierName', 'Supplier'),
          col('invoiceNo', 'Bill No'),
          col('purchaseDate', 'Date', 'date'),
          col('totalQty', 'Qty', 'number'),
          col('grandTotal', 'Total', 'currency'),
          col('paidAmount', 'Paid', 'currency'),
          col('dueAmount', 'Due', 'currency'),
          col('paymentStatus', 'Status'),
        ],
        activePurchases.filter(filterPurchase).map((p: any) => ({
          supplierName: p.supplierName,
          invoiceNo: p.invoiceNo || p.invoiceNumber,
          purchaseDate: dateOnly(p.purchaseDate),
          totalQty: Number(p.totalQty || 0),
          grandTotal: Number(p.grandTotal || 0),
          paidAmount: Number(p.paidAmount || 0),
          dueAmount: Number(p.dueAmount || 0),
          paymentStatus: p.paymentStatus,
        }))
      );
    }

    if (reportKey === 'sup-payment-history') {
      return finalize(
        [
          col('supplierName', 'Supplier'),
          col('paymentNumber', 'Voucher No'),
          col('invoiceNo', 'Invoice No'),
          col('paymentDate', 'Payment Date', 'date'),
          col('paymentMethod', 'Method'),
          col('referenceNo', 'Reference'),
          col('amount', 'Paid Amount', 'currency'),
        ],
        activePayments.filter(filterPayment).map((p: any) => ({
          supplierName: p.supplierName,
          paymentNumber: p.paymentNumber || p.id.slice(0, 8),
          invoiceNo: p.invoiceNo || p.invoiceNumber,
          paymentDate: dateOnly(p.paymentDate),
          paymentMethod: p.paymentMethod,
          referenceNo: p.referenceNo || p.reference || '-',
          amount: Number(p.amount || 0),
        }))
      );
    }

    if (reportKey === 'sup-ledger') {
      const entries: any[] = [];
      activePurchases.filter(filterPurchase).forEach((p: any) => {
        entries.push({
          date: dateOnly(p.purchaseDate),
          supplierName: p.supplierName,
          refNo: p.invoiceNo || p.invoiceNumber,
          type: 'Purchase Bill',
          debit: 0,
          credit: Number(p.grandTotal || 0),
        });
      });
      activePayments.filter(filterPayment).forEach((p: any) => {
        entries.push({
          date: dateOnly(p.paymentDate),
          supplierName: p.supplierName,
          refNo: p.paymentNumber || p.referenceNo,
          type: 'Payment',
          debit: Number(p.amount || 0),
          credit: 0,
        });
      });
      activeReturns.filter(filterReturn).forEach((r: any) => {
        entries.push({
          date: dateOnly(r.returnDate),
          supplierName: r.supplierName,
          refNo: r.returnNumber,
          type: 'Purchase Return',
          debit: Number(r.totalAmount || 0),
          credit: 0,
        });
      });
      entries.sort((a, b) => a.date.localeCompare(b.date));
      return finalize(
        [
          col('date', 'Date', 'date'),
          col('supplierName', 'Supplier'),
          col('refNo', 'Reference No'),
          col('type', 'Voucher Type'),
          col('debit', 'Debit (Settled/Return)', 'currency'),
          col('credit', 'Credit (Invoiced)', 'currency'),
        ],
        entries
      );
    }

    if (['sup-performance', 'sup-delivery-performance', 'sup-rating'].includes(reportKey)) {
      return finalize(
        [
          col('supplierCode', 'Code'),
          col('supplierName', 'Supplier'),
          col('evaluationPeriod', 'Period'),
          col('qualityScore', 'Quality %', 'number'),
          col('deliveryScore', 'Delivery %', 'number'),
          col('pricingScore', 'Pricing %', 'number'),
          col('complianceScore', 'Compliance %', 'number'),
          col('overallRating', 'Rating (/5)', 'number'),
          col('status', 'Status'),
        ],
        evaluations.filter((e: any) => !supplierId || e.supplierId === supplierId)
      );
    }

    if (reportKey === 'sup-price-comparison') {
      const rows: any[] = [];
      activeQuotes.forEach((q: any) => {
        (q.items || []).forEach((it: any) => {
          rows.push({
            rfqCode: q.rfqCode || '-',
            quotationNo: q.quotationNo || q.quotationNumber,
            supplierName: q.supplierName,
            productName: it.productName,
            quantity: Number(it.quantity || 0),
            unitPrice: Number(it.unitPrice || 0),
            leadTimeDays: Number(q.leadTimeDays || 0),
            status: q.status,
          });
        });
      });
      return finalize(
        [
          col('rfqCode', 'RFQ Code'),
          col('quotationNo', 'Quotation No'),
          col('supplierName', 'Supplier'),
          col('productName', 'Product'),
          col('quantity', 'Qty', 'number'),
          col('unitPrice', 'Unit Rate', 'currency'),
          col('leadTimeDays', 'Lead Time (Days)', 'number'),
          col('status', 'Award Status'),
        ],
        rows
      );
    }

    if (reportKey === 'sup-return') {
      return finalize(
        [
          col('supplierName', 'Supplier'),
          col('returnNumber', 'Return No'),
          col('returnDate', 'Date', 'date'),
          col('returnType', 'Settlement Type'),
          col('totalAmount', 'Return Value', 'currency'),
          col('status', 'Status'),
        ],
        activeReturns.filter(filterReturn).map((r: any) => ({
          supplierName: r.supplierName,
          returnNumber: r.returnNumber,
          returnDate: dateOnly(r.returnDate),
          returnType: r.returnType,
          totalAmount: Number(r.totalAmount || 0),
          status: r.status,
        }))
      );
    }

    // sup-list, sup-purchase-summary, sup-outstanding, sup-inactive
    return finalize(
      [
        col('code', 'Code'),
        col('name', 'Supplier Name'),
        col('phone', 'Phone'),
        col('email', 'Email'),
        col('billsCount', 'Bills', 'number'),
        col('totalPurchased', 'Total Invoiced', 'currency'),
        col('totalPaid', 'Total Paid', 'currency'),
        col('outstandingBalance', 'Outstanding Due', 'currency'),
        col('rating', 'Rating', 'number'),
      ],
      sups.map((s: any) => {
        const sBills = activePurchases.filter((p: any) => p.supplierId === s.id);
        return {
          code: s.code,
          name: s.name,
          phone: s.phone || '-',
          email: s.email || '-',
          billsCount: sBills.length,
          totalPurchased: round2(sBills.reduce((sum: number, p: any) => sum + Number(p.grandTotal || 0), 0)),
          totalPaid: round2(sBills.reduce((sum: number, p: any) => sum + Number(p.paidAmount || 0), 0)),
          outstandingBalance: Number(s.outstandingBalance ?? s.balance ?? 0),
          rating: Number(s.rating || 4.5),
        };
      })
    );
  }

  // =========================================================================
  // 6. PURCHASE INVOICE (BILL) REPORTS
  // =========================================================================
  if (reportKey.startsWith('inv-')) {
    let bills = (reportKey === 'inv-cancelled' ? allPurchases : activePurchases).filter(filterPurchase);
    if (reportKey === 'inv-paid') bills = bills.filter((b: any) => String(b.paymentStatus).toLowerCase() === 'paid');
    if (reportKey === 'inv-unpaid') bills = bills.filter((b: any) => String(b.paymentStatus).toLowerCase() === 'unpaid');
    if (reportKey === 'inv-partial') bills = bills.filter((b: any) => String(b.paymentStatus).toLowerCase() === 'partial');
    if (reportKey === 'inv-cancelled') bills = bills.filter((b: any) => b.isDeleted || String(b.purchaseStatus).toLowerCase() === 'cancelled');
    if (reportKey === 'inv-overdue') {
      const today = new Date().toISOString().slice(0, 10);
      bills = bills.filter((b: any) => Number(b.dueAmount || 0) > 0 && (b.dueDate || b.purchaseDate) < today);
    }
    if (reportKey === 'inv-duplicate') {
      const seen = new Map<string, number>();
      bills.forEach((b: any) => {
        const k = `${b.supplierId}::${b.invoiceNo || b.invoiceNumber}`;
        seen.set(k, (seen.get(k) || 0) + 1);
      });
      bills = bills.filter((b: any) => (seen.get(`${b.supplierId}::${b.invoiceNo || b.invoiceNumber}`) || 0) > 1);
    }

    if (reportKey === 'inv-aging') {
      const now = Date.now();
      return finalize(
        [
          col('invoiceNo', 'Invoice No'),
          col('supplierName', 'Supplier'),
          col('purchaseDate', 'Bill Date', 'date'),
          col('ageDays', 'Age (Days)', 'number'),
          col('bucket', 'Aging Bucket'),
          col('grandTotal', 'Grand Total', 'currency'),
          col('dueAmount', 'Due Balance', 'currency'),
        ],
        bills
          .filter((b: any) => Number(b.dueAmount || 0) > 0)
          .map((b: any) => {
            const ageDays = Math.max(0, Math.floor((now - new Date(b.purchaseDate || b.createdAt).getTime()) / 86400000));
            const bucket = ageDays <= 30 ? '0-30 Days' : ageDays <= 60 ? '31-60 Days' : ageDays <= 90 ? '61-90 Days' : '90+ Days';
            return {
              invoiceNo: b.invoiceNo || b.invoiceNumber,
              supplierName: b.supplierName,
              purchaseDate: dateOnly(b.purchaseDate),
              ageDays,
              bucket,
              grandTotal: Number(b.grandTotal || 0),
              dueAmount: Number(b.dueAmount || 0),
            };
          })
      );
    }

    if (reportKey === 'inv-vs-po' || reportKey === 'inv-vs-grn') {
      return finalize(
        [
          col('invoiceNo', 'Invoice No'),
          col('supplierName', 'Supplier'),
          col('poNumber', 'Linked PO'),
          col('grnNumber', 'Linked GRN'),
          col('invoicedAmount', 'Bill Total', 'currency'),
          col('referenceAmount', reportKey === 'inv-vs-po' ? 'PO Total' : 'GRN Total', 'currency'),
          col('variance', 'Variance', 'currency'),
        ],
        bills.map((b: any) => {
          const po = activePos.find((o: any) => o.id === b.purchaseOrderId);
          const grn = activeGrns.find((g: any) => g.id === b.goodsReceivedNoteId);
          const refAmt = Number(reportKey === 'inv-vs-po' ? po?.totalAmount ?? 0 : grn?.grandTotal ?? 0);
          return {
            invoiceNo: b.invoiceNo || b.invoiceNumber,
            supplierName: b.supplierName,
            poNumber: b.poNumber || po?.poNumber || '-',
            grnNumber: b.grnNumber || grn?.grnNumber || '-',
            invoicedAmount: Number(b.grandTotal || 0),
            referenceAmount: refAmt,
            variance: round2(Number(b.grandTotal || 0) - refAmt),
          };
        })
      );
    }

    return finalize(
      [
        col('invoiceNo', 'Invoice No'),
        col('purchaseDate', 'Bill Date', 'date'),
        col('supplierName', 'Supplier'),
        col('subTotal', 'Sub Total', 'currency'),
        col('totalDiscount', 'Discount', 'currency'),
        col('totalTax', 'VAT / Tax', 'currency'),
        col('grandTotal', 'Grand Total', 'currency'),
        col('paidAmount', 'Paid', 'currency'),
        col('dueAmount', 'Due', 'currency'),
        col('paymentStatus', 'Payment Status'),
      ],
      bills.map((b: any) => ({
        invoiceNo: b.invoiceNo || b.invoiceNumber,
        purchaseDate: dateOnly(b.purchaseDate),
        supplierName: b.supplierName,
        subTotal: Number(b.subTotal || 0),
        totalDiscount: Number(b.totalDiscount || 0),
        totalTax: Number(b.totalTax || 0),
        grandTotal: Number(b.grandTotal || 0),
        paidAmount: Number(b.paidAmount || 0),
        dueAmount: Number(b.dueAmount || 0),
        paymentStatus: b.paymentStatus,
      }))
    );
  }

  // =========================================================================
  // 7. PURCHASE PAYMENT REPORTS
  // =========================================================================
  if (reportKey.startsWith('pay-')) {
    let pays = (reportKey === 'pay-cancelled' ? allPayments : activePayments).filter(filterPayment);
    if (reportKey === 'pay-cash') pays = pays.filter((p: any) => String(p.paymentMethod).toLowerCase().includes('cash'));
    if (reportKey === 'pay-bank') pays = pays.filter((p: any) => /bank|eft|cheque|wire/i.test(String(p.paymentMethod)));
    if (reportKey === 'pay-mfs') pays = pays.filter((p: any) => /bkash|nagad|rocket|mobile/i.test(String(p.paymentMethod)));
    if (reportKey === 'pay-cancelled') pays = pays.filter((p: any) => p.isDeleted || p.status === 'Cancelled');
    if (reportKey === 'pay-advance' || reportKey === 'pay-unallocated') pays = pays.filter((p: any) => !p.purchaseId);

    if (reportKey === 'pay-due') {
      return finalize(
        [
          col('invoiceNo', 'Bill No'),
          col('purchaseDate', 'Bill Date', 'date'),
          col('dueDate', 'Due Date', 'date'),
          col('supplierName', 'Supplier'),
          col('grandTotal', 'Grand Total', 'currency'),
          col('paidAmount', 'Paid', 'currency'),
          col('dueAmount', 'Due Balance', 'currency'),
        ],
        activePurchases
          .filter((p: any) => Number(p.dueAmount || 0) > 0 && filterPurchase(p))
          .map((p: any) => ({
            invoiceNo: p.invoiceNo || p.invoiceNumber,
            purchaseDate: dateOnly(p.purchaseDate),
            dueDate: dateOnly(p.dueDate || p.purchaseDate),
            supplierName: p.supplierName,
            grandTotal: Number(p.grandTotal || 0),
            paidAmount: Number(p.paidAmount || 0),
            dueAmount: Number(p.dueAmount || 0),
          }))
      );
    }

    if (reportKey === 'pay-refund-received') {
      return finalize(
        [
          col('returnNumber', 'Return No'),
          col('returnDate', 'Date', 'date'),
          col('supplierName', 'Supplier'),
          col('returnType', 'Type'),
          col('totalAmount', 'Refund / Credit', 'currency'),
          col('status', 'Status'),
        ],
        activeReturns.filter((r: any) => r.returnType === 'refund' && filterReturn(r)).map((r: any) => ({
          returnNumber: r.returnNumber,
          returnDate: dateOnly(r.returnDate),
          supplierName: r.supplierName,
          returnType: r.returnType,
          totalAmount: Number(r.totalAmount || 0),
          status: r.status,
        }))
      );
    }

    if (reportKey === 'pay-supplier-wise' || reportKey === 'pay-monthly') {
      const grp = new Map<string, any>();
      pays.forEach((p: any) => {
        const key = reportKey === 'pay-supplier-wise' ? p.supplierName : dateOnly(p.paymentDate).slice(0, 7);
        const cur = grp.get(key) || { groupKey: key, vouchersCount: 0, totalPaid: 0 };
        cur.vouchersCount += 1;
        cur.totalPaid += Number(p.amount || 0);
        grp.set(key, cur);
      });
      return finalize(
        [
          col('groupKey', reportKey === 'pay-supplier-wise' ? 'Supplier' : 'Month'),
          col('vouchersCount', 'Vouchers', 'number'),
          col('totalPaid', 'Total Paid', 'currency'),
        ],
        Array.from(grp.values())
      );
    }

    return finalize(
      [
        col('paymentNumber', 'Voucher No'),
        col('paymentDate', 'Payment Date', 'date'),
        col('supplierName', 'Supplier'),
        col('invoiceNo', 'Linked Bill'),
        col('paymentMethod', 'Method'),
        col('referenceNo', 'Reference No'),
        col('amount', 'Amount Paid', 'currency'),
        col('status', 'Status'),
      ],
      pays.map((p: any) => ({
        paymentNumber: p.paymentNumber || `PAY-${p.id.slice(0, 6)}`,
        paymentDate: dateOnly(p.paymentDate),
        supplierName: p.supplierName,
        invoiceNo: p.invoiceNo || p.invoiceNumber || 'Advance',
        paymentMethod: p.paymentMethod,
        referenceNo: p.referenceNo || p.reference || '-',
        amount: Number(p.amount || 0),
        status: p.status || 'Posted',
      }))
    );
  }

  // =========================================================================
  // 8. PURCHASE RETURN REPORTS
  // =========================================================================
  if (reportKey.startsWith('ret-')) {
    let rets = activeReturns.filter(filterReturn);
    if (reportKey === 'ret-credit-note') rets = rets.filter((r: any) => r.returnType === 'credit_note');
    if (reportKey === 'ret-damaged') rets = rets.filter((r: any) => /damage|defect|faulty/i.test(`${r.notes} ${(r.items || []).map((i: any) => i.reason).join(' ')}`));
    if (reportKey === 'ret-expired') rets = rets.filter((r: any) => /expir/i.test(`${r.notes} ${(r.items || []).map((i: any) => i.reason).join(' ')}`));

    if (reportKey === 'ret-item-wise') {
      const rows: any[] = [];
      rets.forEach((r: any) => {
        (r.items || []).forEach((it: any) => {
          rows.push({
            returnNumber: r.returnNumber,
            returnDate: dateOnly(r.returnDate),
            supplierName: r.supplierName,
            productName: it.productName,
            quantity: Number(it.quantity || 0),
            unitCost: Number(it.unitCost || 0),
            totalAmount: Number(it.totalAmount || 0),
            reason: it.reason || '-',
          });
        });
      });
      return finalize(
        [
          col('returnNumber', 'Return No'),
          col('returnDate', 'Date', 'date'),
          col('supplierName', 'Supplier'),
          col('productName', 'Product'),
          col('quantity', 'Qty', 'number'),
          col('unitCost', 'Unit Cost', 'currency'),
          col('totalAmount', 'Total', 'currency'),
          col('reason', 'Reason'),
        ],
        rows
      );
    }

    if (reportKey === 'ret-supplier-wise' || reportKey === 'ret-vs-purchase') {
      const grp = new Map<string, any>();
      suppliers.forEach((s: any) => {
        const sPur = activePurchases.filter((p: any) => p.supplierId === s.id).reduce((sum: number, p: any) => sum + Number(p.grandTotal || 0), 0);
        const sRet = rets.filter((r: any) => r.supplierId === s.id);
        const sRetAmt = sRet.reduce((sum: number, r: any) => sum + Number(r.totalAmount || 0), 0);
        if (sPur > 0 || sRetAmt > 0) {
          grp.set(s.id, {
            supplierName: s.name,
            returnCount: sRet.length,
            purchasedTotal: round2(sPur),
            returnedTotal: round2(sRetAmt),
            returnRatePct: sPur > 0 ? round2((sRetAmt / sPur) * 100) : 0,
          });
        }
      });
      return finalize(
        [
          col('supplierName', 'Supplier'),
          col('returnCount', 'Returns', 'number'),
          col('purchasedTotal', 'Purchased Value', 'currency'),
          col('returnedTotal', 'Returned Value', 'currency'),
          col('returnRatePct', 'Return Rate %', 'number'),
        ],
        Array.from(grp.values())
      );
    }

    return finalize(
      [
        col('returnNumber', 'Return No'),
        col('returnDate', 'Date', 'date'),
        col('supplierName', 'Supplier'),
        col('returnType', 'Type'),
        col('itemsCount', 'Items', 'number'),
        col('totalAmount', 'Total Amount', 'currency'),
        col('status', 'Approval Status'),
      ],
      rets.map((r: any) => ({
        returnNumber: r.returnNumber,
        returnDate: dateOnly(r.returnDate),
        supplierName: r.supplierName,
        returnType: r.returnType,
        itemsCount: Number(r.itemsCount || (r.items || []).length || 1),
        totalAmount: Number(r.totalAmount || 0),
        status: r.status,
      }))
    );
  }

  // =========================================================================
  // 9. PURCHASE ANALYSIS
  // =========================================================================
  if (reportKey.startsWith('ana-')) {
    const prodStats = new Map<string, any>();
    activePurchases.filter(filterPurchase).forEach((p: any) => {
      (p.items || []).forEach((it: any) => {
        const prod = products.find((pr: any) => pr.id === it.productId);
        const catName = prod?.categoryName || categories.find((c: any) => c.id === prod?.categoryId)?.name || 'General';
        const brandName = prod?.brandName || brands.find((b: any) => b.id === prod?.brandId)?.name || 'Generic';
        const cur = prodStats.get(it.productId) || {
          productName: it.productName || prod?.name || 'Item',
          sku: it.sku || prod?.sku || '-',
          categoryName: catName,
          brandName,
          ordersCount: 0,
          totalQty: 0,
          totalSpend: 0,
          totalDiscount: 0,
          totalTax: 0,
          lastUnitCost: Number(it.unitCost || 0),
          minUnitCost: Number(it.unitCost || 0),
          maxUnitCost: Number(it.unitCost || 0),
        };
        const unitCost = Number(it.unitCost || 0);
        cur.ordersCount += 1;
        cur.totalQty += Number(it.quantity || 0);
        cur.totalSpend += Number(it.total || Number(it.quantity || 0) * unitCost);
        cur.totalDiscount += Number(it.totalDiscount || 0);
        cur.totalTax += Number(it.totalTax || 0);
        cur.lastUnitCost = unitCost;
        cur.minUnitCost = Math.min(cur.minUnitCost, unitCost);
        cur.maxUnitCost = Math.max(cur.maxUnitCost, unitCost);
        prodStats.set(it.productId, cur);
      });
    });

    if (reportKey === 'ana-category-wise' || reportKey === 'ana-brand-wise') {
      const grp = new Map<string, any>();
      prodStats.forEach((ps) => {
        const key = reportKey === 'ana-category-wise' ? ps.categoryName : ps.brandName;
        const cur = grp.get(key) || { groupKey: key, totalQty: 0, totalSpend: 0, totalTax: 0 };
        cur.totalQty += ps.totalQty;
        cur.totalSpend += ps.totalSpend;
        cur.totalTax += ps.totalTax;
        grp.set(key, cur);
      });
      return finalize(
        [
          col('groupKey', reportKey === 'ana-category-wise' ? 'Category' : 'Brand'),
          col('totalQty', 'Total Qty', 'number'),
          col('totalTax', 'Total Tax', 'currency'),
          col('totalSpend', 'Total Spend', 'currency'),
        ],
        Array.from(grp.values())
      );
    }

    let rows = Array.from(prodStats.values()).map((ps) => ({
      ...ps,
      avgUnitCost: ps.totalQty > 0 ? round2(ps.totalSpend / ps.totalQty) : 0,
    }));
    if (reportKey === 'ana-highest-item') rows = [...rows].sort((a, b) => b.totalSpend - a.totalSpend);
    if (reportKey === 'ana-lowest-item') rows = [...rows].sort((a, b) => a.totalSpend - b.totalSpend);

    return finalize(
      [
        col('productName', 'Product'),
        col('sku', 'SKU'),
        col('categoryName', 'Category'),
        col('ordersCount', 'Frequency', 'number'),
        col('totalQty', 'Purchased Qty', 'number'),
        col('avgUnitCost', 'Avg Rate', 'currency'),
        col('lastUnitCost', 'Last Rate', 'currency'),
        col('totalDiscount', 'Discounts', 'currency'),
        col('totalTax', 'Tax', 'currency'),
        col('totalSpend', 'Total Spend', 'currency'),
      ],
      rows
    );
  }

  // =========================================================================
  // 10. INVENTORY & PURCHASE REPORTS
  // =========================================================================
  if (reportKey.startsWith('stk-')) {
    if (reportKey === 'stk-low-stock' || reportKey === 'stk-reorder') {
      const lowRows = stockBalances
        .filter((s: any) => Number(s.quantityOnHand || 0) <= Number(s.safetyStock || 10) * 1.5)
        .map((s: any) => {
          const prod = products.find((p: any) => p.id === s.productId);
          return {
            sku: s.sku,
            productName: s.productName,
            warehouseName: s.warehouseName,
            quantityOnHand: Number(s.quantityOnHand || 0),
            safetyStock: Number(s.safetyStock || prod?.minStock || 5),
            suggestedOrderQty: Math.max(0, Number(s.safetyStock || 10) * 2 - Number(s.quantityOnHand || 0)),
          };
        });
      return finalize(
        [
          col('sku', 'SKU'),
          col('productName', 'Product'),
          col('warehouseName', 'Warehouse'),
          col('quantityOnHand', 'On Hand', 'number'),
          col('safetyStock', 'Reorder Level', 'number'),
          col('suggestedOrderQty', 'Suggested PO Qty', 'number'),
        ],
        lowRows
      );
    }

    if (reportKey === 'stk-branch') {
      const grp = new Map<string, any>();
      stockBalances.forEach((s: any) => {
        const wh = warehouses.find((w: any) => w.id === s.warehouseId);
        const brName = branches.find((b: any) => b.id === wh?.branchId)?.name || 'Dhaka Corporate HQ & Showroom';
        const prod = products.find((p: any) => p.id === s.productId);
        const val = Number(s.quantityOnHand || 0) * Number(prod?.purchasePrice || 0);
        const cur = grp.get(brName) || { branchName: brName, skuCount: 0, totalQty: 0, stockValue: 0 };
        cur.skuCount += 1;
        cur.totalQty += Number(s.quantityOnHand || 0);
        cur.stockValue += val;
        grp.set(brName, cur);
      });
      return finalize(
        [
          col('branchName', 'Branch'),
          col('skuCount', 'SKUs', 'number'),
          col('totalQty', 'Total Units', 'number'),
          col('stockValue', 'Valuation', 'currency'),
        ],
        Array.from(grp.values())
      );
    }

    if (reportKey === 'stk-received-vs-purchased') {
      return finalize(
        [
          col('poNumber', 'PO No'),
          col('supplierName', 'Supplier'),
          col('orderedQty', 'PO Qty', 'number'),
          col('grnQty', 'GRN Received', 'number'),
          col('billedQty', 'Billed Qty', 'number'),
        ],
        activePos.map((o: any) => {
          const bill = activePurchases.find((b: any) => b.purchaseOrderId === o.id);
          return {
            poNumber: o.poNumber,
            supplierName: o.supplierName,
            orderedQty: Number(o.totalOrderedQty || 0),
            grnQty: Number(o.totalReceivedQty || 0),
            billedQty: Number(bill?.totalQty || 0),
          };
        })
      );
    }

    return finalize(
      [
        col('sku', 'SKU'),
        col('productName', 'Product Name'),
        col('warehouseName', 'Warehouse'),
        col('quantityOnHand', 'On Hand Qty', 'number'),
        col('safetyStock', 'Safety Stock', 'number'),
        col('unitCost', 'Unit Cost', 'currency'),
        col('stockValuation', 'Valuation', 'currency'),
      ],
      stockBalances
        .filter((s: any) => !warehouseId || s.warehouseId === warehouseId)
        .map((s: any) => {
          const prod = products.find((p: any) => p.id === s.productId);
          const cost = Number(prod?.purchasePrice || 0);
          return {
            sku: s.sku,
            productName: s.productName,
            warehouseName: s.warehouseName,
            quantityOnHand: Number(s.quantityOnHand || 0),
            safetyStock: Number(s.safetyStock || 0),
            unitCost: cost,
            stockValuation: round2(Number(s.quantityOnHand || 0) * cost),
          };
        })
    );
  }

  // =========================================================================
  // 11. PURCHASE EXPENSES & 12. TAX & COMPLIANCE
  // =========================================================================
  if (reportKey.startsWith('exp-') || reportKey.startsWith('tax-')) {
    const bills = activePurchases.filter(filterPurchase);
    if (reportKey.startsWith('exp-')) {
      return finalize(
        [
          col('invoiceNo', 'Bill No'),
          col('purchaseDate', 'Date', 'date'),
          col('supplierName', 'Supplier'),
          col('subTotal', 'Base Goods', 'currency'),
          col('shippingCost', 'Freight / Shipping', 'currency'),
          col('totalTax', 'Duties / Tax', 'currency'),
          col('grandTotal', 'Landed Total', 'currency'),
        ],
        bills.map((b: any) => ({
          invoiceNo: b.invoiceNo || b.invoiceNumber,
          purchaseDate: dateOnly(b.purchaseDate),
          supplierName: b.supplierName,
          subTotal: Number(b.subTotal || 0),
          shippingCost: Number(b.shippingCost || 0),
          totalTax: Number(b.totalTax || 0),
          grandTotal: Number(b.grandTotal || 0),
        }))
      );
    }

    const filteredTaxBills = reportKey === 'tax-exemption' ? bills.filter((b: any) => Number(b.totalTax || 0) === 0) : bills;
    return finalize(
      [
        col('invoiceNo', 'Invoice No'),
        col('purchaseDate', 'Date', 'date'),
        col('supplierName', 'Supplier'),
        col('taxableValue', 'Taxable Value', 'currency'),
        col('vatAmount', 'VAT / Tax Amount', 'currency'),
        col('effectiveTaxPct', 'Tax %', 'number'),
        col('grandTotal', 'Invoice Total', 'currency'),
      ],
      filteredTaxBills.map((b: any) => {
        const sub = Number(b.subTotal || 0);
        const tax = Number(b.totalTax || 0);
        return {
          invoiceNo: b.invoiceNo || b.invoiceNumber,
          purchaseDate: dateOnly(b.purchaseDate),
          supplierName: b.supplierName,
          taxableValue: sub,
          vatAmount: tax,
          effectiveTaxPct: sub > 0 ? round2((tax / sub) * 100) : 0,
          grandTotal: Number(b.grandTotal || 0),
        };
      })
    );
  }

  // =========================================================================
  // 13. AUDIT & CONTROL
  // =========================================================================
  if (reportKey.startsWith('aud-')) {
    let rows = [...auditLogs];
    if (reportKey === 'aud-approval-log') {
      rows = approvalsHistory.map((h: any) => ({
        entityType: h.documentType,
        documentNumber: h.documentNumber,
        action: h.action,
        performedByName: h.actionByName,
        details: h.comments || '-',
        createdAt: dateOnly(h.actionAt),
      }));
    } else if (reportKey === 'aud-delete-history') {
      const deletedDocs = [
        ...allPurchases.filter((x: any) => x.isDeleted).map((x: any) => ({ entityType: 'PurchaseBill', documentNumber: x.invoiceNo || x.invoiceNumber, action: 'SoftDelete', performedByName: 'System', details: 'Soft deleted bill', createdAt: dateOnly(x.deletedAt || x.createdAt) })),
        ...allPos.filter((x: any) => x.isDeleted).map((x: any) => ({ entityType: 'PurchaseOrder', documentNumber: x.poNumber, action: 'SoftDelete', performedByName: 'System', details: 'Soft deleted PO', createdAt: dateOnly(x.deletedAt || x.createdAt) })),
      ];
      rows = deletedDocs;
    } else if (reportKey === 'aud-edit-history') {
      rows = rows.filter((l: any) => /update|edit/i.test(String(l.action)));
    } else if (reportKey === 'aud-cancellation') {
      rows = rows.filter((l: any) => /cancel|reject/i.test(String(l.action)));
    }

    return finalize(
      [
        col('entityType', 'Module / Document'),
        col('documentNumber', 'Document No'),
        col('action', 'Action'),
        col('performedByName', 'Actor'),
        col('createdAt', 'Date', 'date'),
        col('details', 'Audit Details'),
      ],
      rows.map((r: any) => ({
        entityType: r.entityType,
        documentNumber: r.documentNumber,
        action: r.action,
        performedByName: r.performedByName,
        createdAt: dateOnly(r.createdAt),
        details: r.details,
      }))
    );
  }

  // =========================================================================
  // 14. RFQ & CS SAVINGS REPORTS
  // =========================================================================
  if (reportKey.startsWith('cs-') || reportKey.startsWith('rfq-')) {
    if (reportKey === 'cs-savings-award' || reportKey === 'rfq-comparison') {
      const benchmarkMode = status === 'approved_estimate' ? 'approved_estimate' : 'highest_quote';
      const rows = activeRfqs.map((rfq: any) => {
        const quotes = activeQuotes.filter((q: any) => q.rfqId === rfq.id);
        const awarded = quotes.find((q: any) => q.status === 'Selected') || quotes[0];
        const highestBid = quotes.reduce((m: number, q: any) => Math.max(m, Number(q.grandTotal || q.totalAmount || 0)), 0);
        const linkedPr = activePrs.find((p: any) => p.id === rfq.requisitionId);
        const benchmark = benchmarkMode === 'approved_estimate' && linkedPr ? Number(linkedPr.totalEstimated || highestBid) : highestBid;
        const awardedTotal = Number(awarded?.grandTotal || awarded?.totalAmount || 0);
        const savings = Math.max(0, benchmark - awardedTotal);
        return {
          rfqCode: rfq.rfqCode,
          rfqDate: dateOnly(rfq.rfqDate),
          office: rfq.office,
          quotesCount: quotes.length,
          awardedSupplier: awarded?.supplierName || 'Pending Award',
          benchmarkAmount: round2(benchmark),
          awardedAmount: round2(awardedTotal),
          savingsAmount: round2(savings),
          savingsPct: benchmark > 0 ? round2((savings / benchmark) * 100) : 0,
        };
      });
      return finalize(
        [
          col('rfqCode', 'RFQ Code'),
          col('rfqDate', 'RFQ Date', 'date'),
          col('office', 'Office'),
          col('quotesCount', 'Bids', 'number'),
          col('awardedSupplier', 'Awarded Supplier'),
          col('benchmarkAmount', 'Benchmark Value', 'currency'),
          col('awardedAmount', 'Awarded Value', 'currency'),
          col('savingsAmount', 'Cost Savings', 'currency'),
          col('savingsPct', 'Savings %', 'number'),
        ],
        rows
      );
    }

    return finalize(
      [
        col('quotationNo', 'Quotation No'),
        col('rfqCode', 'RFQ Code'),
        col('supplierName', 'Supplier'),
        col('quotationDate', 'Date', 'date'),
        col('leadTimeDays', 'Lead Time (Days)', 'number'),
        col('totalQty', 'Qty', 'number'),
        col('totalAmount', 'Bid Total', 'currency'),
        col('status', 'Status'),
      ],
      activeQuotes.map((q: any) => ({
        quotationNo: q.quotationNo || q.quotationNumber,
        rfqCode: q.rfqCode || '-',
        supplierName: q.supplierName,
        quotationDate: dateOnly(q.quotationDate),
        leadTimeDays: Number(q.leadTimeDays || 0),
        totalQty: Number(q.totalQty || 0),
        totalAmount: Number(q.totalAmount || q.grandTotal || 0),
        status: q.status,
      }))
    );
  }

  // =========================================================================
  // 15. WARRANTY & SERIAL REPORTS
  // =========================================================================
  if (reportKey.startsWith('war-')) {
    if (reportKey === 'war-claim-history') {
      return finalize(
        [
          col('claimNumber', 'Claim No'),
          col('claimDate', 'Claim Date', 'date'),
          col('customerName', 'Party / Customer'),
          col('customerIssue', 'Reported Issue'),
          col('status', 'Status'),
          col('resolution', 'Resolution'),
        ],
        warrantyClaims
      );
    }
    return finalize(
      [
        col('serialNumber', 'Serial Number'),
        col('productName', 'Product'),
        col('warehouseName', 'Warehouse'),
        col('status', 'Status'),
        col('createdAt', 'Registered Date', 'date'),
        col('notes', 'Notes'),
      ],
      serials.map((s: any) => ({
        serialNumber: s.serialNumber,
        productName: products.find((p: any) => p.id === s.productId)?.name || s.productName || 'Serialized Item',
        warehouseName: warehouses.find((w: any) => w.id === s.warehouseId)?.name || 'Central Warehouse',
        status: s.status || 'InStock',
        createdAt: dateOnly(s.createdAt),
        notes: s.notes || '-',
      }))
    );
  }

  // =========================================================================
  // 16. BUDGET & CONTRACT REPORTS
  // =========================================================================
  if (reportKey.startsWith('bud-')) {
    if (reportKey === 'bud-price-variance') {
      return finalize(
        [
          col('poNumber', 'PO No'),
          col('billNumber', 'Bill No'),
          col('supplierName', 'Supplier'),
          col('poTotalAmount', 'PO Price Total', 'currency'),
          col('invoicedTotalAmount', 'Billed Total', 'currency'),
          col('varianceAmount', 'Price Variance', 'currency'),
          col('matchStatus', 'Match Status'),
        ],
        threeWayMatches
      );
    }

    if (reportKey === 'bud-contract-purchase' || reportKey === 'bud-blanket-po') {
      return finalize(
        [
          col('lcNumber', 'LC / Contract No'),
          col('bankName', 'Bank / Issuer'),
          col('supplierName', 'Supplier'),
          col('issueDate', 'Start Date', 'date'),
          col('expiryDate', 'Expiry Date', 'date'),
          col('amount', 'Contract Value', 'currency'),
          col('currency', 'Currency'),
          col('status', 'Status'),
        ],
        importLcs
      );
    }

    return finalize(
      [
        col('fiscalYear', 'Fiscal Year', 'number'),
        col('departmentName', 'Department'),
        col('allocatedAmount', 'Allocated Budget', 'currency'),
        col('spentAmount', 'Actual Spend', 'currency'),
        col('remainingAmount', 'Remaining Budget', 'currency'),
        col('utilizationPct', 'Utilization %', 'number'),
        col('status', 'Status'),
      ],
      budgets.map((b: any) => {
        const allocated = Number(b.allocatedAmount || 0);
        const spent = Number(b.spentAmount || 0);
        return {
          fiscalYear: b.fiscalYear,
          departmentName: b.departmentName,
          allocatedAmount: allocated,
          spentAmount: spent,
          remainingAmount: round2(allocated - spent),
          utilizationPct: allocated > 0 ? round2((spent / allocated) * 100) : 0,
          status: b.status,
        };
      })
    );
  }

  // =========================================================================
  // 17. SPECIAL CONTROL REPORTS
  // =========================================================================
  if (reportKey === 'ctrl-three-way-match') {
    return finalize(
      [
        col('poNumber', 'PO No'),
        col('grnNumber', 'GRN No'),
        col('billNumber', 'Bill No'),
        col('supplierName', 'Supplier'),
        col('poQuantity', 'PO Qty', 'number'),
        col('grnQuantity', 'GRN Qty', 'number'),
        col('invoicedQuantity', 'Billed Qty', 'number'),
        col('poTotalAmount', 'PO Total', 'currency'),
        col('invoicedTotalAmount', 'Bill Total', 'currency'),
        col('varianceAmount', 'Variance', 'currency'),
        col('matchStatus', 'Status'),
      ],
      threeWayMatches
    );
  }

  if (reportKey === 'ctrl-duplicate-payment') {
    const groups = new Map<string, any[]>();
    activePayments.forEach((p: any) => {
      const k = `${p.supplierId}::${p.amount}::${dateOnly(p.paymentDate)}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(p);
    });
    const dupes = Array.from(groups.values()).filter((g) => g.length > 1).flat();
    return finalize(
      [
        col('paymentNumber', 'Voucher No'),
        col('paymentDate', 'Date', 'date'),
        col('supplierName', 'Supplier'),
        col('invoiceNo', 'Bill No'),
        col('amount', 'Amount', 'currency'),
        col('referenceNo', 'Ref'),
      ],
      dupes
    );
  }

  if (reportKey === 'ctrl-maverick-purchase') {
    const mavericks = activePurchases.filter((p: any) => !p.purchaseOrderId);
    return finalize(
      [
        col('invoiceNo', 'Bill No'),
        col('purchaseDate', 'Date', 'date'),
        col('supplierName', 'Supplier'),
        col('grandTotal', 'Direct Spend (No PO)', 'currency'),
        col('notes', 'Reason / Notes'),
      ],
      mavericks.map((p: any) => ({
        invoiceNo: p.invoiceNo || p.invoiceNumber,
        purchaseDate: dateOnly(p.purchaseDate),
        supplierName: p.supplierName,
        grandTotal: Number(p.grandTotal || 0),
        notes: p.notes || 'Direct bill without PO',
      }))
    );
  }

  if (reportKey === 'ctrl-supplier-concentration') {
    const grandSpend = Math.max(1, activePurchases.reduce((s: number, p: any) => s + Number(p.grandTotal || 0), 0));
    const supRows = suppliers.map((s: any) => {
      const spend = activePurchases.filter((p: any) => p.supplierId === s.id).reduce((sum: number, p: any) => sum + Number(p.grandTotal || 0), 0);
      return {
        code: s.code,
        supplierName: s.name,
        totalSpend: round2(spend),
        sharePct: round2((spend / grandSpend) * 100),
        riskTier: spend / grandSpend > 0.5 ? 'High Concentration' : spend / grandSpend > 0.25 ? 'Moderate' : 'Diversified',
      };
    });
    return finalize(
      [
        col('code', 'Code'),
        col('supplierName', 'Supplier'),
        col('totalSpend', 'Total Spend', 'currency'),
        col('sharePct', 'Spend Share %', 'number'),
        col('riskTier', 'Concentration Tier'),
      ],
      supRows
    );
  }

  if (reportKey === 'ctrl-purchase-commitment') {
    const openPos = activePos.filter((o: any) => !['Completed', 'Cancelled', 'Rejected'].includes(o.status));
    return finalize(
      [
        col('poNumber', 'PO No'),
        col('supplierName', 'Supplier'),
        col('orderDate', 'Order Date', 'date'),
        col('expectedDeliveryDate', 'Expected Date', 'date'),
        col('totalAmount', 'Committed Value', 'currency'),
        col('status', 'Status'),
      ],
      openPos.map((o: any) => ({
        poNumber: o.poNumber,
        supplierName: o.supplierName,
        orderDate: dateOnly(o.orderDate),
        expectedDeliveryDate: dateOnly(o.expectedDeliveryDate || o.expectedDate),
        totalAmount: Number(o.totalAmount || 0),
        status: o.status,
      }))
    );
  }

  if (reportKey === 'ctrl-unmatched-grn' || reportKey === 'ctrl-unbilled-receipt') {
    const billedGrnIds = new Set(activePurchases.map((p: any) => p.goodsReceivedNoteId).filter(Boolean));
    const unmatched = activeGrns.filter((g: any) => !billedGrnIds.has(g.id));
    return finalize(
      [
        col('grnNumber', 'GRN No'),
        col('poNumber', 'PO No'),
        col('receivedDate', 'Date', 'date'),
        col('supplierName', 'Supplier'),
        col('totalAcceptedQty', 'Accepted Qty', 'number'),
        col('grandTotal', 'Accrual Value', 'currency'),
      ],
      unmatched.map((g: any) => ({
        grnNumber: g.grnNumber,
        poNumber: g.poNumber,
        receivedDate: dateOnly(g.receivedDate),
        supplierName: g.supplierName,
        totalAcceptedQty: Number(g.totalAcceptedQty || 0),
        grandTotal: Number(g.grandTotal || 0),
      }))
    );
  }

  if (reportKey === 'ctrl-return-recovery') {
    return finalize(
      [
        col('returnNumber', 'Return No'),
        col('returnDate', 'Date', 'date'),
        col('supplierName', 'Supplier'),
        col('returnType', 'Recovery Method'),
        col('totalAmount', 'Recovery Amount', 'currency'),
        col('status', 'Settlement Status'),
      ],
      activeReturns
    );
  }

  if (reportKey === 'ctrl-price-change-alert') {
    const rows = threeWayMatches.map((m: any) => ({
      poNumber: m.poNumber,
      billNumber: m.billNumber,
      supplierName: m.supplierName,
      poUnitCost: Number(m.poUnitCost || 0),
      invoicedUnitCost: Number(m.invoicedUnitCost || 0),
      varianceAmount: Number(m.varianceAmount || 0),
      matchStatus: m.matchStatus,
    }));
    return finalize(
      [
        col('poNumber', 'PO No'),
        col('billNumber', 'Bill No'),
        col('supplierName', 'Supplier'),
        col('poUnitCost', 'PO Unit Cost', 'currency'),
        col('invoicedUnitCost', 'Invoiced Unit Cost', 'currency'),
        col('varianceAmount', 'Variance', 'currency'),
        col('matchStatus', 'Alert Status'),
      ],
      rows
    );
  }

  // ctrl-approval-bottleneck fallback (last special control report)
  return finalize(
    [
      col('documentType', 'Document Type'),
      col('documentNumber', 'Document No'),
      col('title', 'Title'),
      col('requestedBy', 'Requested By'),
      col('submittedAt', 'Submitted At', 'date'),
      col('amount', 'Value', 'currency'),
      col('status', 'Status'),
    ],
    approvalsPending.map((a: any) => ({
      documentType: a.documentType,
      documentNumber: a.documentNumber,
      title: a.title,
      requestedBy: a.requestedBy,
      submittedAt: dateOnly(a.submittedAt),
      amount: Number(a.amount || 0),
      status: a.status,
    }))
  );
}

export function exportRowsToBuffer(
  columns: Array<{ key: string; label: string }>,
  rows: Array<Record<string, any>>,
  sheetName: string,
  format: 'xlsx' | 'csv'
): Buffer {
  const header = columns.map((c) => c.label);
  const data = rows.map((r) => columns.map((c) => r[c.key] ?? ''));
  const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31) || 'Report');
  if (format === 'csv') {
    const csv = XLSX.utils.sheet_to_csv(ws);
    return Buffer.from(csv, 'utf-8');
  }
  return Buffer.from(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}
