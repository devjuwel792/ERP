import React, { useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Printer, Edit, CheckCircle2, Loader2 } from 'lucide-react';
import { useGetEcomSaleByIdQuery, useCompleteEcomSaleMutation } from './ecommerceSalesApi';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

export function EcomSaleDetailView() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { confirm } = useConfirm();

  const { data, isLoading, refetch } = useGetEcomSaleByIdQuery(id || '', { skip: !id });
  const [completeSale] = useCompleteEcomSaleMutation();

  const sale = data?.sale;
  const items = data?.items || [];
  const payments = data?.payments || [];

  useEffect(() => {
    if (searchParams.get('print') === '1' && sale) {
      setTimeout(() => window.print(), 300);
    }
  }, [searchParams, sale]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!sale) {
    return (
      <div className="p-8 text-center text-slate-500">
        <p className="text-sm font-semibold">Sale invoice not found.</p>
        <button
          onClick={() => navigate('/ecommerce/sales')}
          className="mt-3 text-xs text-indigo-600 hover:underline"
        >
          Back to Sales
        </button>
      </div>
    );
  }

  const handleComplete = async () => {
    const ok = await confirm({
      title: 'Complete Sale',
      message: `Mark invoice ${sale.invoice_no} as completed?`,
      confirmText: 'Complete',
    });
    if (!ok) return;
    try {
      await completeSale(sale.id).unwrap();
      toast.success('Sale completed.');
      refetch();
    } catch {
      toast.error('Failed to complete sale.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <button
          onClick={() => navigate('/ecommerce/sales')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Sales
        </button>
        <div className="flex items-center gap-2">
          {sale.sales_status === 'pending' && (
            <button
              onClick={handleComplete}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Complete Sale
            </button>
          )}
          <button
            onClick={() => navigate(`/ecommerce/sales/${sale.id}/edit`)}
            className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold"
          >
            <Edit className="w-3.5 h-3.5" />
            Edit
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Invoice
          </button>
        </div>
      </div>

      {/* Printable Invoice Container */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">SALE INVOICE</h1>
            <p className="text-sm font-semibold text-indigo-600 mt-1">{sale.invoice_no}</p>
            <p className="text-xs text-slate-500 mt-1">
              Date: {sale.sale_date ? new Date(sale.sale_date).toLocaleDateString() : '-'}
            </p>
          </div>
          <div className="text-left sm:text-right text-xs space-y-1">
            <div className="font-bold text-slate-800 dark:text-slate-200 text-sm">
              {sale.customer_name || 'Walk-in Customer'}
            </div>
            {sale.customer_phone && <div className="text-slate-500">Phone: {sale.customer_phone}</div>}
            {sale.customer_email && <div className="text-slate-500">Email: {sale.customer_email}</div>}
            <div className="text-slate-500">Warehouse: {sale.warehouse_name || 'Main Warehouse'}</div>
          </div>
        </div>

        {/* Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2">Unit</th>
                <th className="px-3 py-2 text-right">Qty</th>
                <th className="px-3 py-2 text-right">Unit Price</th>
                <th className="px-3 py-2 text-right">Discount</th>
                <th className="px-3 py-2 text-right">Tax</th>
                <th className="px-3 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((it: any, idx: number) => (
                <tr key={it.id || idx}>
                  <td className="px-3 py-2">{idx + 1}</td>
                  <td className="px-3 py-2 font-medium">
                    {it.product_name}
                    {it.sku && <span className="text-slate-400 ml-1">({it.sku})</span>}
                    {it.serial_numbers_json && (
                      <div className="text-[10px] text-indigo-600 mt-0.5">
                        Serials: {JSON.parse(it.serial_numbers_json).join(', ')}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2">{it.unit_name || 'Pcs'}</td>
                  <td className="px-3 py-2 text-right font-mono">{it.quantity}</td>
                  <td className="px-3 py-2 text-right font-mono">৳{Number(it.unit_price || 0).toLocaleString()}</td>
                  <td className="px-3 py-2 text-right font-mono">৳{Number(it.discount || 0).toLocaleString()}</td>
                  <td className="px-3 py-2 text-right font-mono">৳{Number(it.tax || 0).toLocaleString()}</td>
                  <td className="px-3 py-2 text-right font-mono font-semibold">
                    ৳{Number(it.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary & Payments */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-200 dark:border-slate-800 pt-4 text-xs">
          <div>
            <h3 className="font-bold text-slate-700 dark:text-slate-300 uppercase mb-2">Payments</h3>
            {payments.length === 0 ? (
              <p className="text-slate-400">No payments recorded yet.</p>
            ) : (
              <div className="space-y-1.5">
                {payments.map((pm: any) => (
                  <div key={pm.id} className="flex justify-between p-2 rounded bg-slate-50 dark:bg-slate-800/50">
                    <span className="capitalize font-medium">{pm.payment_method}</span>
                    <span className="font-mono font-semibold">৳{Number(pm.amount || 0).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="space-y-1.5 max-w-xs ml-auto w-full">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal:</span>
              <span className="font-mono">৳{Number(sale.sub_total || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Discount:</span>
              <span className="font-mono text-rose-600">-৳{Number(sale.total_discount || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tax / VAT:</span>
              <span className="font-mono">৳{Number(sale.total_tax || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Shipping:</span>
              <span className="font-mono">৳{Number(sale.shipping_cost || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm font-bold border-t border-slate-200 dark:border-slate-700 pt-2">
              <span>Grand Total:</span>
              <span className="font-mono text-indigo-600">৳{Number(sale.grand_total || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-emerald-600 font-semibold">
              <span>Paid:</span>
              <span className="font-mono">৳{Number(sale.paid_amount || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-rose-600 font-semibold">
              <span>Due:</span>
              <span className="font-mono">৳{Number(sale.due_amount || 0).toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
