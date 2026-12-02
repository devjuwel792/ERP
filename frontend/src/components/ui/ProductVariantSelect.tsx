import { useEffect, useMemo, useState } from 'react';
import { Plus, AlertTriangle } from 'lucide-react';
import {
  useGetProductVariantsQuery,
  useCreateProductVariantMutation,
} from '../../features/product-management/productManagementApi';
import { useToast } from '../../context/ToastContext';
import { SearchableSelect, type SelectOption } from './SearchableSelect';

export interface ProductVariantSelectProps {
  productId: string;
  productName?: string;
  variantId?: string;
  allowCreate?: boolean;
  onSelect: (variantId: string, variantName: string, costPrice?: number, currentStock?: number) => void;
}

/**
 * Shared searchable product variant selector with optional inline variant creation.
 */
export function ProductVariantSelect({
  productId,
  productName,
  variantId,
  allowCreate = true,
  onSelect,
}: ProductVariantSelectProps) {
  const toast = useToast();
  const { data: rawVariants, isFetching } = useGetProductVariantsQuery(productId, {
    skip: !productId,
  });
  const variants = Array.isArray(rawVariants) ? rawVariants : [];

  // Auto-select the first variant when a product has variants and none is selected yet
  useEffect(() => {
    if (productId && !isFetching && variants.length > 0 && !variantId) {
      const first = variants[0];
      onSelect(first.id, first.variantName, first.costPrice, first.currentStock);
    }
  }, [productId, isFetching, variants, variantId]);
  const [createVariant, { isLoading: isSaving }] = useCreateProductVariantMutation();
  const [showAddModal, setShowAddModal] = useState(false);
  const [variantName, setVariantName] = useState('');
  const [sku, setSku] = useState('');
  const [costPrice, setCostPrice] = useState('');

  const variantOptions = useMemo<SelectOption[]>(
    () =>
      variants.map((v) => ({
        value: v.id,
        label: v.variantName,
        sublabel: v.sku || undefined,
      })),
    [variants]
  );

  const handleCreate = async () => {
    if (!variantName.trim()) {
      toast.error('Variant name is required.');
      return;
    }
    try {
      const created = await createVariant({
        productId,
        variantName: variantName.trim(),
        sku: sku.trim() || undefined,
        costPrice: costPrice ? Number(costPrice) : undefined,
      }).unwrap();
      toast.success(`Variant "${created.variantName}" added.`);
      onSelect(created.id, created.variantName, created.costPrice);
      setVariantName('');
      setSku('');
      setCostPrice('');
      setShowAddModal(false);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to add variant');
    }
  };

  const selectedVariant = useMemo(
    () => variants.find((v) => v.id === variantId),
    [variants, variantId]
  );

  if (!productId) {
    return (
      <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">
        Select product first
      </span>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1">
        <div className="flex-1 min-w-[130px]">
          <SearchableSelect
            size="sm"
            options={variantOptions}
            value={variantId || ''}
            onChange={(val) => {
              const v = variants.find((x) => x.id === val);
              onSelect(val, v?.variantName || '', v?.costPrice, v?.currentStock);
            }}
            isLoading={isFetching}
            placeholder={variants.length > 0 ? 'Select Variant...' : 'No variant'}
            searchPlaceholder="Search variant..."
            isClearable
          />
        </div>
        {allowCreate && (
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            title="Add New Variant"
            className="p-1.5 bg-slate-100 dark:bg-[#31363c] hover:bg-[var(--color-primary)] hover:text-white text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-[#2a2f34] rounded-lg transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {!isFetching && variants.length === 0 && (
        <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
          <AlertTriangle className="w-3 h-3 shrink-0" /> No variants configured
        </div>
      )}
      {selectedVariant && Number(selectedVariant.currentStock ?? 0) <= 0 && (
        <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
          <AlertTriangle className="w-3 h-3 shrink-0" /> Variant out of stock (0)
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#262a2f] rounded-xl border border-slate-200 dark:border-[#2a2f34] shadow-xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Add New Variant
              </h3>
              {productName && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Product: <span className="font-semibold text-slate-700 dark:text-slate-200">{productName}</span>
                </p>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Variant Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={variantName}
                  onChange={(e) => setVariantName(e.target.value)}
                  placeholder="e.g., 16GB / Red / 500ml"
                  autoFocus
                  className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Variant SKU (Optional)
                  </label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="Auto if empty"
                    className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Est. Cost Price (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#2a2f34]">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3 py-1.5 border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#31363c]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreate}
                disabled={isSaving}
                className="px-3 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white rounded-lg text-xs font-semibold disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : 'Save & Select'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
