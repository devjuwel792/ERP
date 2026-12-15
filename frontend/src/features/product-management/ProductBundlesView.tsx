import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Edit,
  Eye,
  Hash,
  Layers,
  Loader2,
  PackagePlus,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  type ProductBundleItem,
  useDeleteProductBundleMutation,
  useGetProductBundlesQuery,
} from './productManagementApi';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

export function ProductBundlesView() {
  const navigate = useNavigate();
  const toast = useToast();
  const { confirm } = useConfirm();

  const [search, setSearch] = useState('');
  const [inspectingBundle, setInspectingBundle] = useState<ProductBundleItem | null>(null);

  const { data: bundles = [], isLoading, refetch } = useGetProductBundlesQuery({
    search: search || undefined,
  });

  const [deleteBundle] = useDeleteProductBundleMutation();

  const handleDelete = async (b: ProductBundleItem) => {
    const ok = await confirm({
      title: 'Delete Bundle',
      message: `Are you sure you want to delete bundle "${b.name}"?`,
      confirmText: 'Delete',
    });
    if (!ok) return;
    try {
      await deleteBundle(b.id).unwrap();
      toast.success('Bundle deleted.');
      refetch();
    } catch {
      toast.error('Failed to delete bundle.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <PackagePlus className="w-5 h-5 text-indigo-600" />
            Product Bundles &amp; Kits
          </h1>
          <p className="text-xs text-slate-500">
            Create combo kits &amp; multi-product bundles with unit, variant, serial tracking, and special pricing
          </p>
        </div>
        <Link
          to="/product-management/bundles/create"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Create Bundle / Kit
        </Link>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search bundles by name, code, barcode, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          </div>
        ) : bundles.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs">
            No product bundles / kits found. Click "Create Bundle / Kit" to add one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">
                  <th className="px-3 py-2.5">Code / Barcode</th>
                  <th className="px-3 py-2.5">Bundle / Kit Name</th>
                  <th className="px-3 py-2.5 text-center">Unit &amp; Stock</th>
                  <th className="px-3 py-2.5 text-center">Components &amp; Specs</th>
                  <th className="px-3 py-2.5 text-right">Discount / Tax</th>
                  <th className="px-3 py-2.5 text-right">Bundle Price</th>
                  <th className="px-3 py-2.5 text-center">Status</th>
                  <th className="px-3 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {bundles.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5">
                      <div className="font-mono font-semibold text-indigo-600">{b.bundleCode}</div>
                      {b.barcode && (
                        <div className="text-[10px] font-mono text-slate-400">{b.barcode}</div>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900 dark:text-white">{b.name}</div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        {b.categoryName && (
                          <span className="text-[10px] text-slate-500">{b.categoryName}</span>
                        )}
                        {b.warrantyMonths ? (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-600 font-medium">
                            <ShieldCheck className="w-3 h-3" /> {b.warrantyMonths}m warranty
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="inline-block px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                        {b.stockQuantity ?? 0} {b.unitSymbol || 'KIT'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <div className="inline-flex flex-wrap items-center justify-center gap-1">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px]">
                          {b.itemCount ?? (b.items?.length || 0)} Items
                        </span>
                        {b.hasVariants && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-[10px] font-semibold">
                            <Layers className="w-2.5 h-2.5" /> Variants
                          </span>
                        )}
                        {b.hasSerials && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold">
                            <Hash className="w-2.5 h-2.5" />{' '}
                            {b.assignedSerialCount || b.kitSerialNumbers?.length || 0} SN
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono">
                      <div>-{Number(b.discountPercent || 0)}%</div>
                      {Number(b.taxRate || 0) > 0 && (
                        <div className="text-[10px] text-slate-400">VAT {b.taxRate}%</div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                      ৳{Number(b.bundlePrice || 0).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          b.isActive
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {b.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => setInspectingBundle(b)}
                          title="Inspect Kit Details"
                          className="p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => navigate(`/product-management/bundles/${b.id}/edit`)}
                          title="Edit Bundle / Kit"
                          className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(b)}
                          title="Delete Bundle / Kit"
                          className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Inspect Kit Modal */}
      {inspectingBundle && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-[11px] font-mono text-indigo-600 font-semibold">
                  {inspectingBundle.bundleCode}
                  {inspectingBundle.barcode ? ` · Barcode: ${inspectingBundle.barcode}` : ''}
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {inspectingBundle.name}
                </h3>
              </div>
              <button
                onClick={() => setInspectingBundle(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                  <div className="text-[10px] uppercase text-slate-500 font-semibold">Kit Unit &amp; Stock</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                    {inspectingBundle.stockQuantity ?? 0} {inspectingBundle.unitSymbol || 'KIT'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                  <div className="text-[10px] uppercase text-slate-500 font-semibold">Final Kit Price</div>
                  <div className="font-mono font-bold text-indigo-600 mt-0.5">
                    ৳{Number(inspectingBundle.bundlePrice || 0).toLocaleString()}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                  <div className="text-[10px] uppercase text-slate-500 font-semibold">Discount / VAT</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                    -{inspectingBundle.discountPercent || 0}% · {inspectingBundle.taxRate || 0}% VAT
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                  <div className="text-[10px] uppercase text-slate-500 font-semibold">Warranty</div>
                  <div className="font-mono font-bold text-emerald-600 mt-0.5">
                    {inspectingBundle.warrantyMonths || 0} Months
                  </div>
                </div>
              </div>

              {inspectingBundle.description && (
                <p className="text-slate-600 dark:text-slate-300">{inspectingBundle.description}</p>
              )}

              <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 font-bold text-slate-700 dark:text-slate-200">
                  Included Components ({inspectingBundle.items?.length || 0})
                </div>
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase text-slate-500">
                      <th className="px-3 py-2">Product &amp; Variant</th>
                      <th className="px-3 py-2">Unit</th>
                      <th className="px-3 py-2 text-center">Qty</th>
                      <th className="px-3 py-2">Assigned Serials</th>
                      <th className="px-3 py-2 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(inspectingBundle.items || []).map((it) => (
                      <tr key={it.id}>
                        <td className="px-3 py-2">
                          <div className="font-semibold text-slate-900 dark:text-white">{it.productName}</div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {it.sku}
                            {it.variantName ? ` · Variant: ${it.variantName}` : ''}
                          </div>
                        </td>
                        <td className="px-3 py-2 font-mono">{it.unitSymbol || 'PCS'}</td>
                        <td className="px-3 py-2 text-center font-mono">{it.quantity}</td>
                        <td className="px-3 py-2">
                          {it.serialNumbers && it.serialNumbers.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {it.serialNumbers.map((sn) => (
                                <span
                                  key={sn}
                                  className="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-mono text-[10px]"
                                >
                                  {sn}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400">
                              {it.isSerialProduct ? 'Unassigned' : 'N/A'}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-semibold">
                          ৳{((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0)).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {inspectingBundle.isSerialProduct && (inspectingBundle.kitSerialNumbers?.length || 0) > 0 && (
                <div className="p-3 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/50 space-y-1.5">
                  <div className="font-bold text-slate-800 dark:text-slate-200">
                    Kit-Level Serials ({inspectingBundle.kitSerialNumbers?.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {inspectingBundle.kitSerialNumbers?.map((ks) => (
                      <span
                        key={ks.id}
                        className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 font-mono text-[11px]"
                      >
                        {ks.serialNumber} ({ks.status})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <button
                onClick={() => {
                  const targetId = inspectingBundle.id;
                  setInspectingBundle(null);
                  navigate(`/product-management/bundles/${targetId}/edit`);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
              >
                <Edit className="w-3.5 h-3.5" /> Edit Kit
              </button>
              <button
                onClick={() => setInspectingBundle(null)}
                className="px-3.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductBundlesView;
