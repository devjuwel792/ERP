import React, { useMemo, useState } from 'react';
import {
  Upload,
  FileSpreadsheet,
  Download,
  X,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import {
  useCreateBulkProductsMutation,
  useGetCategoriesDropdownQuery,
  useGetBrandsDropdownQuery,
  useGetUnitsDropdownQuery,
  useGetProductsDropdownQuery,
} from './productManagementApi';
import { useToast } from '../../context/ToastContext';

interface BulkProductImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface ParsedCsvRow {
  rowNum: number;
  sku: string;
  code: string;
  name: string;
  barcode: string;
  categoryName: string;
  categoryId?: string;
  brandName: string;
  brandId?: string;
  unitSymbol: string;
  unitId?: string;
  productType: 'unmanufactured' | 'manufactured';
  purchasePrice: number;
  salePrice: number;
  quantity: number;
  taxRate: number;
  warrantyMonths: number;
  isSerialProduct: boolean;
  publishStatus: string;
  imageUrl: string;
  shortDescription: string;
  errors: string[];
}

const SAMPLE_CSV = [
  'sku,code,name,barcode,categoryName,brandName,unitSymbol,productType,purchasePrice,salePrice,quantity,taxRate,warrantyMonths,isSerialProduct,publishStatus,imageUrl,shortDescription',
  'SKU-LOGI-MX3S,PRD-PER-101,Logitech MX Master 3S Wireless Mouse,8901234569011,IT & Computing Hardware,Dell Enterprise,PCS,unmanufactured,9500,12800,25,15,12,false,publish,https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=500,Quiet ergonomic wireless performance mouse',
  'SKU-APC-1500VA,PRD-PWR-102,APC Smart-UPS 1500VA LCD,8901234569022,Networking & Telecom,Cisco Systems,UNIT,unmanufactured,28000,36500,10,15,24,true,publish,,Line-interactive sinewave enterprise UPS backup',
].join('\n');

function parseCsvLines(rawText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inQuotes) {
      if (ch === '"' && normalized[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);
  return rows;
}

export function BulkProductImportModal({
  isOpen,
  onClose,
  onSuccess,
}: BulkProductImportModalProps) {
  const toast = useToast();
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState('');

  const { data: categories = [] } = useGetCategoriesDropdownQuery(undefined, { skip: !isOpen });
  const { data: brands = [] } = useGetBrandsDropdownQuery(undefined, { skip: !isOpen });
  const { data: units = [] } = useGetUnitsDropdownQuery(undefined, { skip: !isOpen });
  const { data: existingProducts = [] } = useGetProductsDropdownQuery(undefined, { skip: !isOpen });
  const [createBulkProducts, { isLoading: isImporting }] = useCreateBulkProductsMutation();

  const existingSkus = useMemo(
    () => new Set(existingProducts.map((p) => String(p.sku || '').trim().toUpperCase())),
    [existingProducts]
  );

  const parsedRows: ParsedCsvRow[] = useMemo(() => {
    if (!csvText.trim()) return [];
    const matrix = parseCsvLines(csvText);
    if (matrix.length < 2) return [];

    const headers = matrix[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const findCol = (...aliases: string[]) => headers.findIndex((h) => aliases.includes(h));

    const idxSku = findCol('sku', 'productsku');
    const idxCode = findCol('code', 'productcode', 'systemcode');
    const idxName = findCol('name', 'productname', 'title');
    const idxBarcode = findCol('barcode', 'ean', 'ean13');
    const idxCat = findCol('categoryname', 'category', 'categoryid');
    const idxBrand = findCol('brandname', 'brand', 'brandid');
    const idxUnit = findCol('unitsymbol', 'unit', 'uom', 'unitname', 'unitid');
    const idxType = findCol('producttype', 'type');
    const idxCost = findCol('purchaseprice', 'cost', 'costprice', 'standardcost');
    const idxPrice = findCol('saleprice', 'price', 'sellingprice');
    const idxQty = findCol('quantity', 'qty', 'stock', 'openingstock');
    const idxTax = findCol('taxrate', 'tax', 'vat');
    const idxWarranty = findCol('warrantymonths', 'warranty');
    const idxSerial = findCol('isserialproduct', 'serial', 'serialized');
    const idxStatus = findCol('publishstatus', 'status');
    const idxImage = findCol('imageurl', 'image', 'thumbnail');
    const idxDesc = findCol('shortdescription', 'description', 'summary');

    const seenBatchSkus = new Set<string>();

    return matrix.slice(1).map((cols, index) => {
      const getVal = (idx: number) => (idx >= 0 && idx < cols.length ? cols[idx].trim() : '');
      const sku = getVal(idxSku).toUpperCase();
      const name = getVal(idxName);
      const code = getVal(idxCode) || (sku ? `PRD-${sku.slice(0, 6)}` : '');
      const barcode = getVal(idxBarcode);
      const catRaw = getVal(idxCat);
      const brandRaw = getVal(idxBrand);
      const unitRaw = getVal(idxUnit) || 'PCS';
      const typeRaw = getVal(idxType).toLowerCase();
      const purchasePrice = Number(getVal(idxCost) || 0);
      const salePrice = Number(getVal(idxPrice) || 0);
      const quantity = Number(getVal(idxQty) || 0);
      const taxRate = Number(getVal(idxTax) || 15);
      const warrantyMonths = Number(getVal(idxWarranty) || 0);
      const serialRaw = getVal(idxSerial).toLowerCase();
      const publishRaw = getVal(idxStatus).toLowerCase();

      const catMatch = categories.find(
        (c) =>
          c.id === catRaw ||
          c.name.toLowerCase() === catRaw.toLowerCase() ||
          c.code?.toLowerCase() === catRaw.toLowerCase()
      );
      const brandMatch = brands.find(
        (b) =>
          b.id === brandRaw ||
          b.name.toLowerCase() === brandRaw.toLowerCase() ||
          b.code?.toLowerCase() === brandRaw.toLowerCase()
      );
      const unitMatch =
        units.find(
          (u) =>
            u.id === unitRaw ||
            u.symbol.toLowerCase() === unitRaw.toLowerCase() ||
            u.name.toLowerCase() === unitRaw.toLowerCase()
        ) || units[0];

      const errors: string[] = [];
      if (!sku) errors.push('Missing SKU');
      if (!name) errors.push('Missing Name');
      if (sku && existingSkus.has(sku)) errors.push('SKU exists in catalog');
      if (sku && seenBatchSkus.has(sku)) errors.push('Duplicate SKU in CSV');
      if (sku) seenBatchSkus.add(sku);
      if (Number.isNaN(purchasePrice) || purchasePrice < 0) errors.push('Invalid cost');
      if (Number.isNaN(salePrice) || salePrice < 0) errors.push('Invalid price');

      return {
        rowNum: index + 2,
        sku,
        code,
        name,
        barcode,
        categoryName: catMatch?.name || catRaw || 'General',
        categoryId: catMatch?.id,
        brandName: brandMatch?.name || brandRaw || 'Unbranded',
        brandId: brandMatch?.id,
        unitSymbol: unitMatch?.symbol || unitRaw,
        unitId: unitMatch?.id,
        productType: typeRaw === 'manufactured' ? 'manufactured' : 'unmanufactured',
        purchasePrice: Number.isNaN(purchasePrice) ? 0 : purchasePrice,
        salePrice: Number.isNaN(salePrice) ? 0 : salePrice,
        quantity: Number.isNaN(quantity) ? 0 : quantity,
        taxRate: Number.isNaN(taxRate) ? 15 : taxRate,
        warrantyMonths: Number.isNaN(warrantyMonths) ? 0 : warrantyMonths,
        isSerialProduct: ['true', '1', 'yes', 'y'].includes(serialRaw),
        publishStatus: ['publish', 'draft', 'archived'].includes(publishRaw) ? publishRaw : 'publish',
        imageUrl: getVal(idxImage),
        shortDescription: getVal(idxDesc),
        errors,
      };
    });
  }, [csvText, categories, brands, units, existingSkus]);

  const validRows = useMemo(
    () => parsedRows.filter((r) => r.errors.length === 0),
    [parsedRows]
  );

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ''));
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'product_bulk_import_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportSubmit = async () => {
    if (validRows.length === 0) {
      toast.error('Please load a valid CSV with at least one error-free row.');
      return;
    }
    try {
      const created = await createBulkProducts({
        products: validRows.map((r) => ({
          code: r.code,
          sku: r.sku,
          name: r.name,
          barcode: r.barcode || undefined,
          shortDescription: r.shortDescription || undefined,
          description: r.shortDescription || undefined,
          categoryId: r.categoryId,
          categoryName: r.categoryName,
          brandId: r.brandId,
          brandName: r.brandName,
          unitId: r.unitId,
          unitSymbol: r.unitSymbol,
          productType: r.productType,
          purchasePrice: r.purchasePrice,
          salePrice: r.salePrice,
          standardCost: r.purchasePrice,
          minStock: 5,
          maxStock: 500,
          reorderPoint: 10,
          lowStockThreshold: 5,
          quantity: r.quantity,
          taxRate: r.taxRate,
          warrantyMonths: r.warrantyMonths,
          isSerialProduct: r.isSerialProduct,
          publishStatus: r.publishStatus,
          imageUrl: r.imageUrl || undefined,
          manageStock: true,
        })),
      }).unwrap();

      toast.success(
        `${created.length || validRows.length} products imported into the catalog.`,
        'Bulk Import Complete'
      );
      setCsvText('');
      setFileName('');
      onSuccess?.();
      onClose();
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || 'Bulk CSV import failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-5xl bg-white dark:bg-[#262a2f] rounded-xl border border-[#e9ebec] dark:border-[#2a2f34] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#e9ebec] dark:border-[#2a2f34] bg-[#f8f9fa] dark:bg-[#31363c] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-300 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#212529] dark:text-white">
                Bulk Product CSV Import
              </h3>
              <p className="text-[11px] text-[#878a99]">
                Upload a CSV file or paste rows to import multiple SKUs, prices, units, and categories at once.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#878a99] hover:text-[#212529] dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="px-3.5 py-2 rounded-lg bg-[var(--color-primary,#4a37b3)] text-white font-semibold cursor-pointer flex items-center gap-1.5 hover:opacity-90">
                <Upload className="w-3.5 h-3.5" />
                <span>{fileName ? `Loaded: ${fileName}` : 'Upload CSV File'}</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1.5 hover:bg-slate-100 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-indigo-500" />
                <span>Download Template</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCsvText(SAMPLE_CSV);
                  setFileName('sample_demo.csv');
                }}
                className="px-3 py-2 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold cursor-pointer hover:bg-indigo-100"
              >
                Load Sample CSV
              </button>
            </div>

            {csvText && (
              <button
                type="button"
                onClick={() => {
                  setCsvText('');
                  setFileName('');
                }}
                className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
              >
                Clear Data
              </button>
            )}
          </div>

          {/* Paste CSV Textarea */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              CSV Content (Columns: sku, code, name, barcode, categoryName, brandName, unitSymbol, productType, purchasePrice, salePrice, quantity, taxRate, warrantyMonths, isSerialProduct, publishStatus)
            </label>
            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="Paste CSV header and rows here, or upload a .csv file above..."
              className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Validation Summary & Preview Table */}
          {parsedRows.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    Parsed Rows: {parsedRows.length}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {validRows.length} Ready
                  </span>
                  {parsedRows.length - validRows.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-bold">
                      <AlertTriangle className="w-3.5 h-3.5" /> {parsedRows.length - validRows.length} Invalid / Skipped
                    </span>
                  )}
                </div>
              </div>

              <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                <div className="overflow-x-auto max-h-60">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 sticky top-0 border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-2.5 py-2">#</th>
                        <th className="px-2.5 py-2">SKU</th>
                        <th className="px-2.5 py-2">Product Name</th>
                        <th className="px-2.5 py-2">Category / Brand</th>
                        <th className="px-2.5 py-2">UOM</th>
                        <th className="px-2.5 py-2 text-right">Cost / Sale</th>
                        <th className="px-2.5 py-2 text-right">Stock</th>
                        <th className="px-2.5 py-2">Validation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {parsedRows.map((r) => (
                        <tr
                          key={r.rowNum}
                          className={
                            r.errors.length > 0
                              ? 'bg-rose-50/50 dark:bg-rose-950/20'
                              : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/40'
                          }
                        >
                          <td className="px-2.5 py-2 font-mono text-slate-400">{r.rowNum}</td>
                          <td className="px-2.5 py-2 font-mono font-bold">{r.sku || '—'}</td>
                          <td className="px-2.5 py-2 font-semibold">
                            {r.name || '—'}
                            {r.isSerialProduct && (
                              <span className="ml-1.5 text-[9px] px-1 py-0.2 rounded bg-amber-100 text-amber-800 font-bold">
                                SERIAL
                              </span>
                            )}
                          </td>
                          <td className="px-2.5 py-2">
                            <span>{r.categoryName}</span>
                            <span className="text-slate-400"> • {r.brandName}</span>
                          </td>
                          <td className="px-2.5 py-2 font-mono">{r.unitSymbol}</td>
                          <td className="px-2.5 py-2 text-right font-mono">
                            ৳{r.purchasePrice.toLocaleString()} / <strong>৳{r.salePrice.toLocaleString()}</strong>
                          </td>
                          <td className="px-2.5 py-2 text-right font-mono">{r.quantity}</td>
                          <td className="px-2.5 py-2">
                            {r.errors.length === 0 ? (
                              <span className="text-emerald-600 font-bold">✓ Valid</span>
                            ) : (
                              <span className="text-rose-600 font-semibold">{r.errors.join(', ')}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#e9ebec] dark:border-[#2a2f34] bg-[#f8f9fa] dark:bg-[#31363c] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg border border-[#e9ebec] dark:border-[#2a2f34] bg-white dark:bg-[#262a2f] text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isImporting || validRows.length === 0}
            onClick={handleImportSubmit}
            className="btn-vz-primary h-9 px-5 text-xs font-bold flex items-center gap-2 disabled:opacity-50"
          >
            {isImporting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Import {validRows.length} Valid Product{validRows.length === 1 ? '' : 's'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
