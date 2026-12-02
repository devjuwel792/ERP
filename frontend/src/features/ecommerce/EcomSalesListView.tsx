import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Eye,
  Edit,
  Trash2,
  Search,
  Printer,
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  useGetEcomSalesQuery,
  useCompleteEcomSaleMutation,
  useCancelEcomSaleMutation,
  useDeleteEcomSaleMutation,
  useHardDeleteEcomSaleMutation,
} from './ecommerceSalesApi';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useModulePermission } from '../security/useModulePermission';
import { EcomAddEditSaleView } from './EcomAddEditSaleView';

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  completed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  cancelled: 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300',
};

const PAYMENT_STYLES: Record<string, string> = {
  unpaid: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  partial: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  paid: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
};

export function EcomSalesListView() {
  const navigate = useNavigate();
  const toast = useToast();
  const { confirm } = useConfirm();
  const perms = useModulePermission('Sales.Orders');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [modalSaleId, setModalSaleId] = useState<string | null | undefined>(undefined);

  const { data, isLoading, isError, refetch } = useGetEcomSalesQuery({
    search: search || undefined,
    status: status !== 'all' ? status : undefined,
    page,
    limit: 10,
  });

  const [completeSale] = useCompleteEcomSaleMutation();
  const [cancelSale] = useCancelEcomSaleMutation();
  const [deleteSale] = useDeleteEcomSaleMutation();
  const [hardDeleteSale] = useHardDeleteEcomSaleMutation();

  const sales = data?.data || [];
  const total = data?.total || 0;
  const totalPage = data?.totalPage || 1;

  const handleComplete = async (id: string) => {
    const ok = await confirm({
      title: 'Complete Sale',
      message: 'Are you sure you want to mark this sale as completed?',
      confirmText: 'Complete',
    });
    if (!ok) return;
    try {
      await completeSale(id).unwrap();
      toast.success('Sale completed successfully.');
      refetch();
    } catch {
      toast.error('Failed to complete sale.');
    }
  };

  const handleCancel = async (id: string) => {
    const ok = await confirm({
      title: 'Cancel Sale',
      message: 'Are you sure you want to cancel this sale invoice?',
      confirmText: 'Yes, Cancel',
    });
    if (!ok) return;
    try {
      await cancelSale(id).unwrap();
      toast.success('Sale cancelled.');
      refetch();
    } catch {
      toast.error('Failed to cancel sale.');
    }
  };

  const handleDelete = async (id: string) => {
    const ok = await confirm({
      title: 'Delete Sale',
      message: 'Are you sure you want to delete this sale record?',
      confirmText: 'Delete',
    });
    if (!ok) return;
    try {
      await deleteSale(id).unwrap();
      toast.success('Sale deleted successfully.');
      refetch();
    } catch {
      toast.error('Failed to delete sale.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Sales Management</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage e-commerce & POS sales invoices, payments, and fulfillment
          </p>
        </div>
        {perms.canCreate && (
          <button
            onClick={() => setModalSaleId(null)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Add Sale
          </button>
        )}
      </div>

      {/* Card */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        {/* Filters */}
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by invoice or customer..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          </div>
        ) : isError ? (
          <div className="text-center py-12 text-xs text-rose-500">Failed to load sales.</div>
        ) : sales.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <p className="text-sm font-semibold">No sales found</p>
            <p className="text-xs mt-1">Create your first sale to get started</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold uppercase text-[11px]">
                  <th className="px-3 py-2.5">Invoice No</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Warehouse</th>
                  <th className="px-3 py-2.5 text-right">Total</th>
                  <th className="px-3 py-2.5 text-center">Payment</th>
                  <th className="px-3 py-2.5 text-center">Status</th>
                  <th className="px-3 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5 font-semibold text-indigo-600 dark:text-indigo-400">
                      {sale.invoice_no}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                      {sale.customer_name || 'Walk-in Customer'}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">
                      {sale.sale_date ? new Date(sale.sale_date).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">
                      {sale.warehouse_name || '-'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-white">
                      ৳{Number(sale.grand_total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                          PAYMENT_STYLES[sale.payment_status] || PAYMENT_STYLES.unpaid
                        }`}
                      >
                        {sale.payment_status || 'unpaid'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                          STATUS_STYLES[sale.sales_status] || STATUS_STYLES.pending
                        }`}
                      >
                        {sale.sales_status || 'pending'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => navigate(`/ecommerce/sales/${sale.id}`)}
                          title="View Details"
                          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {perms.canUpdate && (
                          <button
                            onClick={() => setModalSaleId(sale.id)}
                            title="Edit Sale"
                            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-600"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {sale.sales_status === 'pending' && perms.canApprove && (
                          <button
                            onClick={() => handleComplete(sale.id)}
                            title="Complete Sale"
                            className="p-1.5 rounded hover:bg-emerald-50 dark:hover:bg-emerald-900/30 text-emerald-600"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {sale.sales_status === 'pending' && perms.canUpdate && (
                          <button
                            onClick={() => handleCancel(sale.id)}
                            title="Cancel Sale"
                            className="p-1.5 rounded hover:bg-amber-50 dark:hover:bg-amber-900/30 text-amber-600"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {perms.canPrint && (
                          <button
                            onClick={() => navigate(`/ecommerce/sales/${sale.id}?print=1`)}
                            title="Print Invoice (Main Content)"
                            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {perms.canDelete && (
                          <button
                            onClick={() => handleDelete(sale.id)}
                            title="Soft Delete Sale"
                            className="p-1.5 rounded hover:bg-rose-50 dark:hover:bg-rose-900/30 text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {perms.canHardDelete && (
                          <button
                            onClick={async () => {
                              const ok = await confirm({
                                title: 'Permanent Hard Delete?',
                                message: `Permanently purge sale ${sale.invoice_no} from PostgreSQL?`,
                                confirmText: 'Purge Permanently',
                              });
                              if (!ok) return;
                              await hardDeleteSale(sale.id).unwrap();
                              toast.success('Sale permanently purged.');
                              refetch();
                            }}
                            title="Hard Delete (Permanent Purge)"
                            className="p-1.5 rounded hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {sales.length} of {total} sales
          </span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-medium">
              Page {page} of {totalPage}
            </span>
            <button
              disabled={page >= totalPage}
              onClick={() => setPage((p) => Math.min(totalPage, p + 1))}
              className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {modalSaleId !== undefined && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-6xl max-h-[92vh] overflow-y-auto p-5 shadow-2xl">
            <EcomAddEditSaleView
              saleId={modalSaleId}
              isModal
              onClose={() => setModalSaleId(undefined)}
              onSuccess={() => {
                setModalSaleId(undefined);
                refetch();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
