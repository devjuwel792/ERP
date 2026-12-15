import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Barcode,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Hash,
  Image as ImageIcon,
  Layers,
  Loader2,
  PackagePlus,
  Plus,
  RefreshCw,
  Ruler,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  type DropdownItem,
  type KitSerialRecord,
  type UnitDropdownItem,
  useCreateProductBundleMutation,
  useGetBrandsDropdownQuery,
  useGetCategoriesDropdownQuery,
  useGetProductBundleByIdQuery,
  useGetProductSerialsQuery,
  useGetProductsDropdownQuery,
  useGetUnitsDropdownQuery,
  useUpdateProductBundleMutation,
} from './productManagementApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { useToast } from '../../context/ToastContext';

interface BundleLineItem {
  id: string;
  productId: string;
  variantId: string;
  variantName: string;
  unitId: string;
  unitSymbol: string;
  conversionFactor: number;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  sku: string;
  barcode: string;
  isSerialProduct: boolean;
  serialNumbers: string[];
}

function generateKitCode() {
  return `KIT-${Math.floor(1000 + Math.random() * 9000)}`;
}

function generateBarcodeValue() {
  return `8909${Math.floor(100000000 + Math.random() * 900000000)}`;
}

function createEmptyLine(): BundleLineItem {
  return {
    id: `bi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    productId: '',
    variantId: '',
    variantName: '',
    unitId: '',
    unitSymbol: 'PCS',
    conversionFactor: 1,
    quantity: 1,
    unitPrice: 0,
    costPrice: 0,
    sku: '',
    barcode: '',
    isSerialProduct: false,
    serialNumbers: [],
  };
}

interface BundleComponentRowProps {
  item: BundleLineItem;
  products: DropdownItem[];
  units: UnitDropdownItem[];
  onChangeRow: (rowId: string, updater: (prev: BundleLineItem) => BundleLineItem) => void;
  onRemoveRow: (rowId: string) => void;
}

function BundleComponentRow({
  item,
  products,
  units,
  onChangeRow,
  onRemoveRow,
}: BundleComponentRowProps) {
  const [manualSerialInput, setManualSerialInput] = useState('');

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === item.productId),
    [products, item.productId]
  );

  const variants = useMemo(
    () => (selectedProduct?.variants || []).filter((v) => v.isActive !== false),
    [selectedProduct]
  );

  const selectedVariant = useMemo(
    () => variants.find((v) => v.id === item.variantId) || null,
    [variants, item.variantId]
  );

  const shouldLoadSerials = Boolean(
    item.productId && (selectedProduct?.isSerialProduct || item.isSerialProduct || item.serialNumbers.length > 0)
  );

  const { data: productSerials = [] } = useGetProductSerialsQuery(item.productId, {
    skip: !shouldLoadSerials,
  });

  const availableInStockSerials = useMemo(() => {
    return productSerials.filter((sn) => {
      if (sn.status !== 'InStock') return false;
      if (item.serialNumbers.includes(sn.serialNumber)) return false;
      if (item.variantId && sn.variantId && sn.variantId !== item.variantId) return false;
      return true;
    });
  }, [productSerials, item.serialNumbers, item.variantId]);

  const baseSalePrice = Number(selectedVariant?.price ?? selectedProduct?.salePrice ?? selectedProduct?.price ?? 0);
  const baseCostPrice = Number(selectedVariant?.costPrice ?? selectedProduct?.costPrice ?? 0);
  const availableStock = Number(selectedVariant?.currentStock ?? selectedProduct?.quantity ?? 0);
  const requiredBaseUnits = (Number(item.quantity) || 1) * (Number(item.conversionFactor) || 1);
  const isLowStock = Boolean(item.productId && availableStock > 0 && requiredBaseUnits > availableStock);
  const isOutOfStock = Boolean(item.productId && availableStock <= 0);
  const rowSubtotal = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);

  const handleSelectProduct = (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) {
      onChangeRow(item.id, (prev) => ({
        ...prev,
        productId: '',
        variantId: '',
        variantName: '',
        unitId: '',
        unitSymbol: 'PCS',
        conversionFactor: 1,
        unitPrice: 0,
        costPrice: 0,
        sku: '',
        barcode: '',
        isSerialProduct: false,
        serialNumbers: [],
      }));
      return;
    }

    const activeVariants = (prod.variants || []).filter((v) => v.isActive !== false);
    const defaultVariant = activeVariants.length > 0 ? activeVariants[0] : null;
    const prodUnit = units.find((u) => u.id === prod.unitId) || null;
    const factor = Number(prodUnit?.conversionFactor || 1) || 1;
    const unitPriceBase = Number(defaultVariant?.price ?? prod.salePrice ?? prod.price ?? 0);
    const costPriceBase = Number(defaultVariant?.costPrice ?? prod.costPrice ?? 0);

    onChangeRow(item.id, (prev) => ({
      ...prev,
      productId: prod.id,
      variantId: defaultVariant?.id || '',
      variantName: defaultVariant?.variantName || '',
      unitId: prod.unitId || prodUnit?.id || '',
      unitSymbol: prod.unitSymbol || prodUnit?.symbol || 'PCS',
      conversionFactor: factor,
      unitPrice: Math.round(unitPriceBase * factor * 100) / 100,
      costPrice: Math.round(costPriceBase * factor * 100) / 100,
      sku: defaultVariant?.sku || prod.sku || '',
      barcode: defaultVariant?.barcode || prod.barcode || '',
      isSerialProduct: Boolean(prod.isSerialProduct),
      serialNumbers: [],
    }));
  };

  const handleSelectVariant = (variantId: string) => {
    const matched = variants.find((v) => v.id === variantId) || null;
    const factor = Number(item.conversionFactor) || 1;
    const unitPriceBase = Number(matched?.price ?? selectedProduct?.salePrice ?? selectedProduct?.price ?? 0);
    const costPriceBase = Number(matched?.costPrice ?? selectedProduct?.costPrice ?? 0);

    onChangeRow(item.id, (prev) => ({
      ...prev,
      variantId: matched?.id || '',
      variantName: matched?.variantName || '',
      sku: matched?.sku || selectedProduct?.sku || '',
      barcode: matched?.barcode || selectedProduct?.barcode || '',
      unitPrice: Math.round(unitPriceBase * factor * 100) / 100,
      costPrice: Math.round(costPriceBase * factor * 100) / 100,
      serialNumbers: [],
    }));
  };

  const handleSelectUnit = (unitId: string) => {
    const unitObj = units.find((u) => u.id === unitId);
    const newFactor = Number(unitObj?.conversionFactor || 1) || 1;
    onChangeRow(item.id, (prev) => ({
      ...prev,
      unitId: unitObj?.id || unitId,
      unitSymbol: unitObj?.symbol || 'PCS',
      conversionFactor: newFactor,
      unitPrice: baseSalePrice > 0 ? Math.round(baseSalePrice * newFactor * 100) / 100 : prev.unitPrice,
      costPrice: baseCostPrice > 0 ? Math.round(baseCostPrice * newFactor * 100) / 100 : prev.costPrice,
    }));
  };

  const handleAddSerials = (rawText: string) => {
    const tokens = rawText
      .split(/[\n,;]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;
    onChangeRow(item.id, (prev) => {
      const merged = Array.from(new Set([...prev.serialNumbers, ...tokens]));
      return { ...prev, serialNumbers: merged };
    });
    setManualSerialInput('');
  };

  const handleAutoPickSerials = () => {
    const needed = Math.max(0, (Number(item.quantity) || 1) - item.serialNumbers.length);
    if (needed === 0 || availableInStockSerials.length === 0) return;
    const picks = availableInStockSerials.slice(0, needed).map((s) => s.serialNumber);
    onChangeRow(item.id, (prev) => ({
      ...prev,
      serialNumbers: Array.from(new Set([...prev.serialNumbers, ...picks])),
    }));
  };

  const handleRemoveSerial = (sn: string) => {
    onChangeRow(item.id, (prev) => ({
      ...prev,
      serialNumbers: prev.serialNumbers.filter((x) => x !== sn),
    }));
  };

  const isSerialTracked = Boolean(selectedProduct?.isSerialProduct || item.isSerialProduct);
  const serialsFulfilled = !isSerialTracked || item.serialNumbers.length >= (Number(item.quantity) || 1);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 p-3 space-y-3 text-xs">
      {/* Main Grid Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start">
        {/* Product */}
        <div className="lg:col-span-4">
          <label className="lg:hidden block text-[11px] font-semibold text-slate-500 mb-1">Product</label>
          <SearchableSelect
            size="sm"
            placeholder="Select Component Product..."
            value={item.productId}
            onChange={(v) => handleSelectProduct(v || '')}
            options={products.map((p) => ({
              value: p.id,
              label: p.name,
              sublabel: [
                p.sku,
                p.unitSymbol ? `Unit: ${p.unitSymbol}` : '',
                p.variants?.length ? `${p.variants.length} Var` : '',
                p.isSerialProduct ? 'SN' : '',
              ]
                .filter(Boolean)
                .join(' · '),
            }))}
          />
          {item.productId && (
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
              {item.sku && (
                <span className="font-mono text-slate-500 bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                  {item.sku}
                </span>
              )}
              <span
                className={`px-1.5 py-0.5 rounded font-semibold ${
                  isOutOfStock
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    : isLowStock
                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                }`}
              >
                Stock: {availableStock} {selectedProduct?.unitSymbol || item.unitSymbol}
              </span>
              {isSerialTracked && (
                <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold">
                  Serial Tracked
                </span>
              )}
            </div>
          )}
        </div>

        {/* Variant */}
        <div className="lg:col-span-3">
          <label className="lg:hidden block text-[11px] font-semibold text-slate-500 mb-1">Variant</label>
          {variants.length > 0 ? (
            <select
              value={item.variantId}
              onChange={(e) => handleSelectVariant(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-xs"
            >
              <option value="">Base Product (Standard)</option>
              {variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.variantName} — ৳{Number(v.price || 0).toLocaleString()} (Stock: {v.currentStock ?? 0})
                </option>
              ))}
            </select>
          ) : (
            <div className="px-2.5 py-1.5 border border-dashed border-slate-200 dark:border-slate-700 rounded-lg text-[11px] text-slate-400 bg-white/50 dark:bg-slate-900/30">
              No Variants
            </div>
          )}
        </div>

        {/* Unit */}
        <div className="lg:col-span-2">
          <label className="lg:hidden block text-[11px] font-semibold text-slate-500 mb-1">Unit</label>
          <select
            value={item.unitId}
            disabled={!item.productId}
            onChange={(e) => handleSelectUnit(e.target.value)}
            className="w-full px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-xs disabled:opacity-60"
          >
            {!item.unitId && <option value="">{item.unitSymbol || 'Unit'}</option>}
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.symbol} {u.conversionFactor && u.conversionFactor !== 1 ? `(×${u.conversionFactor})` : `— ${u.name}`}
              </option>
            ))}
          </select>
          {item.conversionFactor > 1 && (
            <div className="mt-1 text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">
              1 {item.unitSymbol} = {item.conversionFactor} {selectedProduct?.unitSymbol || 'PCS'}
            </div>
          )}
        </div>

        {/* Qty */}
        <div className="lg:col-span-1">
          <label className="lg:hidden block text-[11px] font-semibold text-slate-500 mb-1">Qty</label>
          <input
            type="number"
            min="1"
            step="1"
            value={item.quantity}
            onChange={(e) =>
              onChangeRow(item.id, (prev) => ({
                ...prev,
                quantity: Math.max(1, parseFloat(e.target.value) || 1),
              }))
            }
            className="w-full px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-center bg-white dark:bg-slate-800 font-mono"
          />
        </div>

        {/* Unit Price & Total */}
        <div className="lg:col-span-2 flex items-start gap-1.5">
          <div className="flex-1">
            <label className="lg:hidden block text-[11px] font-semibold text-slate-500 mb-1">Unit Price (৳)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={item.unitPrice}
              onChange={(e) =>
                onChangeRow(item.id, (prev) => ({
                  ...prev,
                  unitPrice: Math.max(0, parseFloat(e.target.value) || 0),
                }))
              }
              className="w-full px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-right font-mono bg-white dark:bg-slate-800"
            />
            <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 font-mono">
              <span>Cost: ৳{Number(item.costPrice || 0).toLocaleString()}</span>
              <span className="font-bold text-slate-700 dark:text-slate-200">
                = ৳{rowSubtotal.toLocaleString()}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onRemoveRow(item.id)}
            title="Remove component"
            className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg mt-0.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Component Serial Numbers Strip */}
      {isSerialTracked && item.productId && (
        <div className="rounded-lg border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Hash className="w-3.5 h-3.5 text-indigo-600" />
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                Component Serial Numbers / IMEI
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  serialsFulfilled
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
              >
                {serialsFulfilled ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <AlertTriangle className="w-3 h-3" />
                )}
                {item.serialNumbers.length} / {item.quantity} assigned
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {availableInStockSerials.length > 0 && item.serialNumbers.length < item.quantity && (
                <button
                  type="button"
                  onClick={handleAutoPickSerials}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[11px] font-semibold"
                >
                  <Wand2 className="w-3 h-3" /> Auto-Pick ({Math.min(availableInStockSerials.length, item.quantity - item.serialNumbers.length)})
                </button>
              )}

              {availableInStockSerials.length > 0 && (
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) handleAddSerials(e.target.value);
                  }}
                  className="px-2 py-1 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-[11px]"
                >
                  <option value="">+ Pick In-Stock Serial ({availableInStockSerials.length})</option>
                  {availableInStockSerials.map((sn) => (
                    <option key={sn.id} value={sn.serialNumber}>
                      {sn.serialNumber}
                      {sn.variantName ? ` (${sn.variantName})` : ''}
                      {sn.batchNumber ? ` · ${sn.batchNumber}` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Assigned serial chips */}
          {item.serialNumbers.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {item.serialNumbers.map((sn) => (
                <span
                  key={sn}
                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 rounded text-[11px] font-mono text-indigo-700 dark:text-indigo-300"
                >
                  {sn}
                  <button
                    type="button"
                    onClick={() => handleRemoveSerial(sn)}
                    className="text-slate-400 hover:text-rose-500"
                    title="Remove serial"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Manual serial entry */}
          <div className="flex gap-1.5">
            <input
              type="text"
              value={manualSerialInput}
              onChange={(e) => setManualSerialInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSerials(manualSerialInput);
                }
              }}
              placeholder="Scan or type serial / IMEI (comma-separated supported)..."
              className="flex-1 px-2.5 py-1 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-[11px] font-mono"
            />
            <button
              type="button"
              onClick={() => handleAddSerials(manualSerialInput)}
              disabled={!manualSerialInput.trim()}
              className="px-2.5 py-1 bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 disabled:opacity-40 text-white rounded text-[11px] font-semibold"
            >
              Add SN
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function ProductBundleCreateEditPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const toast = useToast();

  const [bundleCode, setBundleCode] = useState(() => (isEditMode ? '' : generateKitCode()));
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState(() => (isEditMode ? '' : generateBarcodeValue()));
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [unitId, setUnitId] = useState('uom-5');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [bundlePrice, setBundlePrice] = useState(0);
  const [taxRate, setTaxRate] = useState(0);
  const [warrantyMonths, setWarrantyMonths] = useState(12);
  const [stockQuantity, setStockQuantity] = useState(1);
  const [validFrom, setValidFrom] = useState('');
  const [validTo, setValidTo] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [isActive, setIsActive] = useState(true);

  const [isSerialProduct, setIsSerialProduct] = useState(false);
  const [kitSerialNumbers, setKitSerialNumbers] = useState<KitSerialRecord[]>([]);
  const [kitSerialDraft, setKitSerialDraft] = useState('');
  const [kitBatchDraft, setKitBatchDraft] = useState('KIT-B01');
  const [autoGenCount, setAutoGenCount] = useState(3);

  const [items, setItems] = useState<BundleLineItem[]>([createEmptyLine()]);

  const {
    data: bundleData,
    isLoading: isLoadingBundle,
    isError: isBundleError,
  } = useGetProductBundleByIdQuery(id || '', { skip: !id });

  const { data: productsData } = useGetProductsDropdownQuery({});
  const products: DropdownItem[] = useMemo(
    () => (productsData as any)?.data || productsData || [],
    [productsData]
  );

  const { data: unitsData } = useGetUnitsDropdownQuery();
  const units: UnitDropdownItem[] = useMemo(
    () => (unitsData as any)?.data || unitsData || [],
    [unitsData]
  );

  const { data: categoriesData } = useGetCategoriesDropdownQuery();
  const categories = useMemo(
    () => (categoriesData as any)?.data || categoriesData || [],
    [categoriesData]
  );

  const { data: brandsData } = useGetBrandsDropdownQuery();
  const brands = useMemo(
    () => (brandsData as any)?.data || brandsData || [],
    [brandsData]
  );

  const [createBundle, { isLoading: isCreating }] = useCreateProductBundleMutation();
  const [updateBundle, { isLoading: isUpdating }] = useUpdateProductBundleMutation();

  // Default kit unit if uom-5 not found
  useEffect(() => {
    if (isEditMode || units.length === 0) return;
    if (!units.some((u) => u.id === unitId)) {
      const kitUnit =
        units.find((u) => ['KIT', 'SET', 'BOX', 'PCS'].includes(String(u.symbol || '').toUpperCase())) ||
        units[0];
      if (kitUnit) setUnitId(kitUnit.id);
    }
  }, [isEditMode, units, unitId]);

  useEffect(() => {
    if (!isEditMode || !bundleData) return;
    const b = bundleData.bundle || bundleData;
    const rawItems = bundleData.items || b.items || [];
    setBundleCode(b.bundleCode || '');
    setSku(b.sku || b.bundleCode || '');
    setBarcode(b.barcode || '');
    setName(b.name || '');
    setDescription(b.description || '');
    setUnitId(b.unitId || 'uom-5');
    setCategoryId(b.categoryId || '');
    setBrandId(b.brandId || '');
    setDiscountPercent(Number(b.discountPercent || 0));
    setBundlePrice(Number(b.bundlePrice || 0));
    setTaxRate(Number(b.taxRate ?? 0));
    setWarrantyMonths(Number(b.warrantyMonths ?? 0));
    setStockQuantity(Number(b.stockQuantity ?? 0));
    setValidFrom(b.validFrom || '');
    setValidTo(b.validTo || '');
    setImageUrl(b.imageUrl || '');
    setNotes(b.notes || '');
    setIsActive(b.isActive ?? true);
    setIsSerialProduct(Boolean(b.isSerialProduct));
    setKitSerialNumbers(
      Array.isArray(b.kitSerialNumbers)
        ? b.kitSerialNumbers.map((ks: any, idx: number) =>
            typeof ks === 'string'
              ? { id: `ksn-${idx}-${Date.now()}`, serialNumber: ks, batchNumber: '', status: 'InStock', notes: '' }
              : {
                  id: ks.id || `ksn-${idx}-${Date.now()}`,
                  serialNumber: ks.serialNumber || '',
                  batchNumber: ks.batchNumber || '',
                  status: ks.status || 'InStock',
                  notes: ks.notes || '',
                }
          )
        : []
    );

    if (Array.isArray(rawItems) && rawItems.length > 0) {
      setItems(
        rawItems.map((it: any, idx: number) => ({
          id: it.id || `bi-${idx}-${Date.now()}`,
          productId: it.productId || '',
          variantId: it.variantId || '',
          variantName: it.variantName || '',
          unitId: it.unitId || '',
          unitSymbol: it.unitSymbol || 'PCS',
          conversionFactor: Number(it.conversionFactor || 1) || 1,
          quantity: Number(it.quantity) || 1,
          unitPrice: Number(it.unitPrice) || 0,
          costPrice: Number(it.costPrice) || 0,
          sku: it.sku || '',
          barcode: it.barcode || '',
          isSerialProduct: Boolean(it.isSerialProduct),
          serialNumbers: Array.isArray(it.serialNumbers) ? it.serialNumbers : [],
        }))
      );
    } else {
      setItems([createEmptyLine()]);
    }
  }, [isEditMode, bundleData]);

  const selectedKitUnit = useMemo(
    () => units.find((u) => u.id === unitId) || null,
    [units, unitId]
  );

  const calculatedValue = useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0),
    [items]
  );

  const totalCost = useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.costPrice) || 0), 0),
    [items]
  );

  const autoDiscountedPrice = useMemo(
    () => Math.max(0, Math.round(calculatedValue * (1 - (Number(discountPercent) || 0) / 100) * 100) / 100),
    [calculatedValue, discountPercent]
  );

  const effectiveFinalPrice = bundlePrice > 0 ? bundlePrice : autoDiscountedPrice;
  const savingsAmount = Math.max(0, calculatedValue - effectiveFinalPrice);
  const taxAmount = Math.round(effectiveFinalPrice * ((Number(taxRate) || 0) / 100) * 100) / 100;
  const priceWithTax = Math.round((effectiveFinalPrice + taxAmount) * 100) / 100;
  const estimatedProfit = Math.round((effectiveFinalPrice - totalCost) * 100) / 100;
  const profitMarginPercent =
    effectiveFinalPrice > 0 ? Math.round((estimatedProfit / effectiveFinalPrice) * 1000) / 10 : 0;

  const validItemCount = useMemo(
    () => items.filter((item) => item.productId && item.quantity > 0).length,
    [items]
  );

  const totalAssignedComponentSerials = useMemo(
    () => items.reduce((sum, it) => sum + it.serialNumbers.length, 0),
    [items]
  );

  const handleChangeRow = (rowId: string, updater: (prev: BundleLineItem) => BundleLineItem) => {
    setItems((prev) => prev.map((x) => (x.id === rowId ? updater(x) : x)));
  };

  const handleAddRow = () => {
    setItems((prev) => [...prev, createEmptyLine()]);
  };

  const handleRemoveRow = (rowId: string) => {
    setItems((prev) => {
      if (prev.length <= 1) return [createEmptyLine()];
      return prev.filter((item) => item.id !== rowId);
    });
  };

  const handleAddKitSerials = () => {
    const entries = kitSerialDraft
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (entries.length === 0) return;
    setKitSerialNumbers((prev) => {
      const existing = new Set(prev.map((x) => x.serialNumber.toLowerCase()));
      const next = [...prev];
      entries.forEach((sn) => {
        if (!existing.has(sn.toLowerCase())) {
          existing.add(sn.toLowerCase());
          next.unshift({
            id: `ksn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            serialNumber: sn,
            batchNumber: kitBatchDraft.trim(),
            status: 'InStock',
            notes: '',
          });
        }
      });
      return next;
    });
    setKitSerialDraft('');
  };

  const handleAutoGenerateKitSerials = () => {
    const count = Math.max(1, Math.min(50, Number(autoGenCount) || 1));
    const prefix = (bundleCode.trim() || 'KIT').toUpperCase();
    const existingSet = new Set(kitSerialNumbers.map((s) => s.serialNumber.toLowerCase()));
    const created: KitSerialRecord[] = [];
    let seq = kitSerialNumbers.length + 1;
    while (created.length < count) {
      const candidate = `${prefix}-SN-${String(seq).padStart(3, '0')}`;
      seq += 1;
      if (!existingSet.has(candidate.toLowerCase())) {
        existingSet.add(candidate.toLowerCase());
        created.push({
          id: `ksn-${Date.now()}-${seq}`,
          serialNumber: candidate,
          batchNumber: kitBatchDraft.trim(),
          status: 'InStock',
          notes: '',
        });
      }
    }
    setKitSerialNumbers((prev) => [...created, ...prev]);
    toast.success(`${created.length} kit serial number(s) generated.`);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Bundle / Kit name is required.');
      return;
    }
    const validItems = items.filter((item) => item.productId && item.quantity > 0);
    if (validItems.length === 0) {
      toast.error('Please add at least one component product.');
      return;
    }

    const payload = {
      bundleCode: bundleCode.trim() || generateKitCode(),
      sku: (sku.trim() || bundleCode.trim() || generateKitCode()).toUpperCase(),
      barcode: barcode.trim(),
      name: name.trim(),
      description: description.trim(),
      unitId,
      unitSymbol: selectedKitUnit?.symbol || 'KIT',
      categoryId: categoryId || '',
      brandId: brandId || '',
      bundlePrice: Math.round(effectiveFinalPrice * 100) / 100,
      discountPercent: Number(discountPercent) || 0,
      taxRate: Number(taxRate) || 0,
      warrantyMonths: Number(warrantyMonths) || 0,
      stockQuantity: Number(stockQuantity) || 0,
      validFrom,
      validTo,
      imageUrl: imageUrl.trim(),
      notes: notes.trim(),
      isSerialProduct,
      kitSerialNumbers: isSerialProduct ? kitSerialNumbers : [],
      isActive,
      items: validItems.map((item) => ({
        productId: item.productId,
        variantId: item.variantId || '',
        variantName: item.variantName || '',
        unitId: item.unitId || '',
        unitSymbol: item.unitSymbol || 'PCS',
        conversionFactor: Number(item.conversionFactor) || 1,
        quantity: Number(item.quantity) || 1,
        unitPrice: Number(item.unitPrice) || 0,
        costPrice: Number(item.costPrice) || 0,
        sku: item.sku || '',
        barcode: item.barcode || '',
        isSerialProduct: item.isSerialProduct,
        serialNumbers: item.serialNumbers,
      })),
    };

    try {
      if (isEditMode && id) {
        await updateBundle({ id, body: payload }).unwrap();
        toast.success('Product bundle / kit updated.');
      } else {
        await createBundle(payload).unwrap();
        toast.success('Product bundle / kit created.');
      }
      navigate('/product-management/bundles');
    } catch {
      toast.error('Failed to save product bundle / kit.');
    }
  };

  if (isEditMode && isLoadingBundle) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-xs font-medium">Loading bundle / kit details...</p>
      </div>
    );
  }

  if (isEditMode && isBundleError) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
        <p className="text-sm font-semibold text-rose-600">Unable to load this bundle / kit.</p>
        <Link
          to="/product-management/bundles"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Bundles &amp; Kits
        </Link>
      </div>
    );
  }

  const isSaving = isCreating || isUpdating;

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {/* Page Header & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Link to="/product-management/bundles" className="hover:text-indigo-600 font-medium">
              Product Bundles &amp; Kits
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-slate-700 dark:text-slate-300 font-semibold">
              {isEditMode ? 'Edit Bundle / Kit' : 'Create New Kit'}
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <PackagePlus className="w-5 h-5 text-indigo-600" />
            {isEditMode ? `Edit Bundle / Kit${bundleCode ? ` — ${bundleCode}` : ''}` : 'Create Product Bundle / Kit'}
          </h1>
          <p className="text-xs text-slate-500">
            Configure kit unit, barcode, component variants, units, serial numbers, and combo pricing
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/product-management/bundles"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to List
          </Link>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg text-xs font-semibold shadow-sm"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            {isEditMode ? 'Update Bundle / Kit' : 'Save Bundle / Kit'}
          </button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Kit Info, Components, Kit Serials */}
        <div className="lg:col-span-8 space-y-5">
          {/* Basic Kit Details Card */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Kit / Bundle Information</h2>
                <p className="text-[11px] text-slate-500">Identity, kit unit of measure, classification, and warranty</p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className={`text-xs font-semibold ${isActive ? 'text-emerald-600' : 'text-slate-500'}`}>
                  {isActive ? 'Active' : 'Inactive'}
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-6 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Bundle / Kit Code
                </label>
                <div className="flex gap-1.5">
                  <input
                    value={bundleCode}
                    onChange={(e) => setBundleCode(e.target.value)}
                    disabled={isEditMode}
                    placeholder="KIT-1001"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono disabled:opacity-70"
                  />
                  {!isEditMode && (
                    <button
                      type="button"
                      onClick={() => setBundleCode(generateKitCode())}
                      title="Generate new code"
                      className="px-2.5 py-2 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="sm:col-span-4">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Bundle / Kit Name <span className="text-rose-500">*</span>
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Executive Office Starter Kit"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                  <Barcode className="w-3.5 h-3.5 text-slate-400" /> Kit Barcode
                </label>
                <div className="flex gap-1.5">
                  <input
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="8909..."
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setBarcode(generateBarcodeValue())}
                    title="Generate barcode"
                    className="px-2.5 py-2 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                  <Ruler className="w-3.5 h-3.5 text-indigo-500" /> Kit Unit (UoM)
                </label>
                <select
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.symbol})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Kit Assembly Stock ({selectedKitUnit?.symbol || 'KIT'})
                </label>
                <input
                  type="number"
                  min="0"
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Category</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                >
                  <option value="">All / General Bundle</option>
                  {categories.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Brand</label>
                <select
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                >
                  <option value="">Multi-Brand / Custom</option>
                  {brands.map((b: any) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Kit Warranty (Months)
                </label>
                <input
                  type="number"
                  min="0"
                  value={warrantyMonths}
                  onChange={(e) => setWarrantyMonths(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" /> Valid From
                </label>
                <input
                  type="date"
                  value={validFrom}
                  onChange={(e) => setValidFrom(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" /> Valid Until
                </label>
                <input
                  type="date"
                  value={validTo}
                  onChange={(e) => setValidTo(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                  <ImageIcon className="w-3.5 h-3.5 text-slate-400" /> Kit Image URL
                </label>
                <input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="sm:col-span-6">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Description / Packaging Notes
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional details about included items, warranty coverage, or promotional terms..."
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 resize-y"
                />
              </div>
            </div>
          </div>

          {/* Components Card */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  Kit Components ({validItemCount} selected)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Pick component product, specific variant, unit of measure, quantity, and serial numbers
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddRow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 rounded-lg text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Component
              </button>
            </div>

            <div className="hidden lg:grid lg:grid-cols-12 gap-2.5 px-3 text-[11px] font-bold uppercase text-slate-500">
              <div className="col-span-4">Product</div>
              <div className="col-span-3">Variant</div>
              <div className="col-span-2">Unit (UoM)</div>
              <div className="col-span-1 text-center">Qty</div>
              <div className="col-span-2 text-right">Unit Price &amp; Total</div>
            </div>

            <div className="space-y-3">
              {items.map((item) => (
                <BundleComponentRow
                  key={item.id}
                  item={item}
                  products={products}
                  units={units}
                  onChangeRow={handleChangeRow}
                  onRemoveRow={handleRemoveRow}
                />
              ))}
            </div>
          </div>

          {/* Kit-Level Serial Number & Assembly Tracking Card */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Hash className="w-4 h-4 text-indigo-600" />
                  Kit-Level Serial Number / Assembly Registry
                </h2>
                <p className="text-[11px] text-slate-500">
                  Track unique serial numbers for assembled combo kits themselves (optional)
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer select-none px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <input
                  type="checkbox"
                  checked={isSerialProduct}
                  onChange={(e) => setIsSerialProduct(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Track Kit Serials
                </span>
              </label>
            </div>

            {!isSerialProduct ? (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-500">
                <span>
                  Kit-level serial tracking is currently off. Component serial numbers above are still tracked individually.
                </span>
                <button
                  type="button"
                  onClick={() => setIsSerialProduct(true)}
                  className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-lg font-semibold whitespace-nowrap"
                >
                  Enable Kit Serial Tracking
                </button>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Add Kit Serial(s) (comma/newline)
                    </label>
                    <input
                      value={kitSerialDraft}
                      onChange={(e) => setKitSerialDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddKitSerials();
                        }
                      }}
                      placeholder="e.g. KIT-EXEC-2026-002"
                      className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Batch #
                    </label>
                    <input
                      value={kitBatchDraft}
                      onChange={(e) => setKitBatchDraft(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={handleAddKitSerials}
                      disabled={!kitSerialDraft.trim()}
                      className="w-full px-3 py-1.5 bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 disabled:opacity-40 text-white rounded font-semibold"
                    >
                      + Add Kit SN
                    </button>
                  </div>
                  <div className="sm:col-span-3 flex gap-1.5">
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={autoGenCount}
                      onChange={(e) => setAutoGenCount(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-14 px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 font-mono text-center"
                    />
                    <button
                      type="button"
                      onClick={handleAutoGenerateKitSerials}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded font-semibold"
                    >
                      <Wand2 className="w-3.5 h-3.5" /> Auto-Gen
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    Total Registered Kit Serials: <strong className="text-slate-800 dark:text-slate-200">{kitSerialNumbers.length}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setStockQuantity(kitSerialNumbers.filter((k) => k.status === 'InStock').length)
                    }
                    className="text-indigo-600 hover:underline font-semibold"
                  >
                    Sync Assembly Stock with InStock Kit Serials ({kitSerialNumbers.filter((k) => k.status === 'InStock').length})
                  </button>
                </div>

                {kitSerialNumbers.length > 0 && (
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-lg">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-500">
                          <th className="px-3 py-2">Kit Serial Number</th>
                          <th className="px-3 py-2">Batch #</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2">Notes</th>
                          <th className="px-3 py-2 text-center">Del</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {kitSerialNumbers.map((ks) => (
                          <tr key={ks.id}>
                            <td className="px-3 py-2 font-mono font-semibold text-indigo-600">{ks.serialNumber}</td>
                            <td className="px-3 py-2 font-mono text-slate-500">{ks.batchNumber || '-'}</td>
                            <td className="px-3 py-2">
                              <select
                                value={ks.status}
                                onChange={(e) =>
                                  setKitSerialNumbers((prev) =>
                                    prev.map((x) => (x.id === ks.id ? { ...x, status: e.target.value } : x))
                                  )
                                }
                                className="px-2 py-1 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-[11px]"
                              >
                                <option value="InStock">InStock</option>
                                <option value="Reserved">Reserved</option>
                                <option value="Sold">Sold</option>
                                <option value="Defective">Defective</option>
                              </select>
                            </td>
                            <td className="px-3 py-2">
                              <input
                                value={ks.notes || ''}
                                onChange={(e) =>
                                  setKitSerialNumbers((prev) =>
                                    prev.map((x) => (x.id === ks.id ? { ...x, notes: e.target.value } : x))
                                  )
                                }
                                placeholder="Warehouse / QA note..."
                                className="w-full px-2 py-1 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-[11px]"
                              />
                            </td>
                            <td className="px-3 py-2 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  setKitSerialNumbers((prev) => prev.filter((x) => x.id !== ks.id))
                                }
                                className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Pricing, Tax & Profit Summary */}
        <div className="lg:col-span-4 space-y-5">
          {imageUrl && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <img
                src={imageUrl}
                alt={name || 'Kit Preview'}
                className="w-full h-36 object-cover rounded-lg border border-slate-100 dark:border-slate-800"
              />
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 text-xs">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Pricing, Tax &amp; Margin Summary</h2>
              <p className="text-[11px] text-slate-500">Compare component value, cost, VAT, and net kit margin</p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                <span className="text-slate-600 dark:text-slate-300 font-medium">Components Retail Total</span>
                <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                  ৳{calculatedValue.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-slate-50/60 dark:bg-slate-800/40">
                <span className="text-slate-500">Total Component Cost</span>
                <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                  ৳{totalCost.toLocaleString()}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Bundle Discount (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-right"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tax / VAT (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={taxRate}
                    onChange={(e) => setTaxRate(Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-right"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Fixed Override Price (৳)
                  </label>
                  {bundlePrice > 0 && (
                    <button
                      type="button"
                      onClick={() => setBundlePrice(0)}
                      className="text-[11px] text-indigo-600 hover:underline font-medium"
                    >
                      Use auto (৳{autoDiscountedPrice.toLocaleString()})
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={bundlePrice}
                  onChange={(e) => setBundlePrice(Math.max(0, parseFloat(e.target.value) || 0))}
                  placeholder={`Auto: ${autoDiscountedPrice}`}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-right"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Leave as 0 to auto-calculate from components total minus discount %.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300 font-semibold">
                  Final Kit Price ({selectedKitUnit?.symbol || 'KIT'})
                </span>
                <span className="font-mono font-bold text-lg text-indigo-600 dark:text-indigo-400">
                  ৳{effectiveFinalPrice.toLocaleString()}
                </span>
              </div>

              {taxRate > 0 && (
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Incl. {taxRate}% VAT (৳{taxAmount.toLocaleString()})</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                    ৳{priceWithTax.toLocaleString()}
                  </span>
                </div>
              )}

              {savingsAmount > 0 && (
                <div className="flex items-center justify-between text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1.5 rounded-lg">
                  <span>Customer Savings</span>
                  <span className="font-mono font-bold">৳{savingsAmount.toLocaleString()}</span>
                </div>
              )}

              <div
                className={`flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg ${
                  estimatedProfit >= 0
                    ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                }`}
              >
                <span>Estimated Kit Profit / Margin</span>
                <span className="font-mono font-bold">
                  ৳{estimatedProfit.toLocaleString()} ({profitMarginPercent}%)
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span>Component Serials Assigned</span>
                <span className="font-mono font-semibold">{totalAssignedComponentSerials}</span>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Internal Assembly Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Warehouse assembly or packing checklist..."
                className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 resize-y"
              />
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                type="submit"
                disabled={isSaving}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg text-xs font-semibold shadow-sm"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {isEditMode ? 'Update Bundle / Kit' : 'Create Bundle / Kit'}
              </button>
              <Link
                to="/product-management/bundles"
                className="w-full inline-flex items-center justify-center px-4 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Cancel
              </Link>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

export default ProductBundleCreateEditPage;
