import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit, CheckCircle2, Loader2 } from 'lucide-react';
import { useGetEcomSalesCartByIdQuery, useCheckoutEcomSalesCartMutation } from './ecommerceSalesApi';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

export function EcomSalesCartDetailView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { confirm } = useConfirm();

  const { data, isLoading, refetch } = useGetEcomSalesCartByIdQuery(id || '', { skip: !id });
  const [checkoutCart] = useCheckoutEcomSalesCartMutation();

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  const cart = data?.cart;
  const items = data?.items || [];

  if (!cart) {
    return <div className="p-8 text-center text-slate-500 text-xs">Cart not found.</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/ecommerce/sales-carts')} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <ArrowLeft className="w-4 h-4" /> Back to Carts
        </button>
        <div className="flex items-center gap-2">
          {cart.status !== 'COMPLETED' && (
            <button
              onClick={async () => {
                const ok = await confirm({
                  title: 'Checkout Cart',
                  message: `Checkout cart ${cart.cart_number}?`,
                  confirmText: 'Checkout',
                });
                if (!ok) return;
                await checkoutCart(cart.id).unwrap();
                toast.success('Cart checked out!');
                refetch();
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Checkout
            </button>
          )}
          <button
            onClick={() => navigate(`/ecommerce/sales-carts/${cart.id}/edit`)}
            className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold"
          >
            <Edit className="w-3.5 h-3.5" /> Edit
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
        <div className="flex justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">{cart.cart_number}</h1>
            <p className="text-slate-500">Customer: {cart.customer_name} | Warehouse: {cart.warehouse_name}</p>
          </div>
          <span className="px-2.5 py-1 h-fit rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-semibold">
            {cart.status}
          </span>
        </div>

        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">
              <th className="px-3 py-2">Product</th>
              <th className="px-3 py-2 text-right">Qty</th>
              <th className="px-3 py-2 text-right">Unit Price</th>
              <th className="px-3 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((it: any) => (
              <tr key={it.id}>
                <td className="px-3 py-2 font-medium">{it.product_name}</td>
                <td className="px-3 py-2 text-right font-mono">{it.quantity}</td>
                <td className="px-3 py-2 text-right font-mono">৳{Number(it.unit_price || 0).toLocaleString()}</td>
                <td className="px-3 py-2 text-right font-mono font-semibold">৳{Number(it.total || 0).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="text-right font-bold text-sm text-indigo-600">
          Grand Total: ৳{Number(cart.grand_total || 0).toLocaleString()}
        </div>
      </div>
    </div>
  );
}
