import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  CheckCircle2,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  useGetEcomSalesCartsQuery,
  useCheckoutEcomSalesCartMutation,
  useDeleteEcomSalesCartMutation,
} from './ecommerceSalesApi';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { EcomSalesCartFormView } from './EcomSalesCartFormView';

const CART_STATUS_STYLES: Record<string, string> = {
  ACTIVE: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  CHECKOUT: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  COMPLETED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  CANCELLED: 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300',
};

export function EcomSalesCartsListView() {
  const navigate = useNavigate();
  const toast = useToast();
  const { confirm } = useConfirm();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [modalCartId, setModalCartId] = useState<string | null | undefined>(undefined);

  const { data, isLoading, refetch } = useGetEcomSalesCartsQuery({
    search: search || undefined,
    status: status !== 'all' ? status : undefined,
    page,
    limit: 10,
  });

  const [checkoutCart] = useCheckoutEcomSalesCartMutation();
  const [deleteCart] = useDeleteEcomSalesCartMutation();

  const carts = data?.data || [];
  const total = data?.total || 0;
  const totalPage = data?.totalPage || 1;

  const handleCheckout = async (id: string) => {
    const ok = await confirm({
      title: 'Checkout Sales Cart',
      message: 'Are you sure you want to checkout and complete this sales cart?',
      confirmText: 'Checkout',
    });
    if (!ok) return;
    try {
      await checkoutCart(id).unwrap();
      toast.success('Cart checked out successfully.');
      refetch();
    } catch {
      toast.error('Failed to checkout cart.');
    }
  };

  const handleDelete = async (id: string) => {
    const ok = await confirm({
      title: 'Delete Sales Cart',
      message: 'Are you sure you want to delete this sales cart?',
      confirmText: 'Delete',
    });
    if (!ok) return;
    try {
      await deleteCart(id).unwrap();
      toast.success('Sales cart deleted.');
      refetch();
    } catch {
      toast.error('Failed to delete sales cart.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-indigo-600" />
            Sales Carts
          </h1>
          <p className="text-xs text-slate-500">Manage active customer shopping carts & convert to sales</p>
        </div>
        <button
          onClick={() => setModalCartId(null)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
        >
          <Plus className="w-4 h-4" />
          Create Cart
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search cart # or customer..."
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
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
          >
            <option value="all">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="CHECKOUT">Checkout</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          </div>
        ) : carts.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs">
            <p className="font-semibold text-sm">No sales carts found</p>
            <p className="mt-1">Create a new cart to get started</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">
                  <th className="px-3 py-2.5">Cart #</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Warehouse</th>
                  <th className="px-3 py-2.5 text-center">Items</th>
                  <th className="px-3 py-2.5 text-right">Grand Total</th>
                  <th className="px-3 py-2.5 text-center">Status</th>
                  <th className="px-3 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {carts.map((cart) => (
                  <tr key={cart.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5 font-semibold text-indigo-600">{cart.cart_number}</td>
                    <td className="px-3 py-2.5">{cart.customer_name || 'Walk-in Customer'}</td>
                    <td className="px-3 py-2.5">{cart.warehouse_name || '-'}</td>
                    <td className="px-3 py-2.5 text-center font-mono">{cart.items_count}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold">
                      ৳{Number(cart.grand_total || 0).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${CART_STATUS_STYLES[cart.status] || CART_STATUS_STYLES.ACTIVE}`}>
                        {cart.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => navigate(`/ecommerce/sales-carts/${cart.id}`)}
                          title="View Cart"
                          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setModalCartId(cart.id)}
                          title="Edit Cart"
                          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-600"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        {cart.status !== 'COMPLETED' && (
                          <button
                            onClick={() => handleCheckout(cart.id)}
                            title="Checkout Cart"
                            className="p-1.5 rounded hover:bg-emerald-50 dark:hover:bg-emerald-900/30 text-emerald-600"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(cart.id)}
                          title="Delete Cart"
                          className="p-1.5 rounded hover:bg-rose-50 dark:hover:bg-rose-900/30 text-rose-600"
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

        <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {carts.length} of {total} carts</span>
          <div className="flex items-center gap-1.5">
            <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40">
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span>Page {page} of {totalPage}</span>
            <button disabled={page >= totalPage} onClick={() => setPage((p) => Math.min(totalPage, p + 1))} className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40">
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {modalCartId !== undefined && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[90vh] overflow-y-auto p-5 shadow-2xl">
            <EcomSalesCartFormView
              cartId={modalCartId}
              isModal
              onClose={() => setModalCartId(undefined)}
              onSuccess={() => {
                setModalCartId(undefined);
                refetch();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
