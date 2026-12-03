import { useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Edit,
  CheckCircle2,
  PackageCheck,
  Truck,
  Receipt,
  Ban,
  Trash2,
  Building2,
  Calendar,
  FileSpreadsheet,
  CreditCard,
  Loader2,
} from 'lucide-react';
import {
  useGetSalesOrderByIdQuery,
  useApproveSalesOrderMutation,
  useProcessSalesOrderMutation,
  useDeliverSalesOrderMutation,
  useCancelSalesOrderMutation,
  useInvoiceSalesOrderMutation,
  useDeleteSalesOrderMutation,
  useHardDeleteSalesOrderMutation,
} from './salesApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { useModulePermission } from '../security/useModulePermission';

export function SalesOrderDetailView() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { confirm } = useConfirm();
  const toast = useToast();
  const perms = useModulePermission('Sales.Orders');

  const { data, isLoading, refetch } = useGetSalesOrderByIdQuery(
    { id: id || '' },
    { skip: !id }
  );

  const [approveOrder] = useApproveSalesOrderMutation();
  const [processOrder] = useProcessSalesOrderMutation();
  const [deliverOrder] = useDeliverSalesOrderMutation();
  const [cancelOrder] = useCancelSalesOrderMutation();
  const [invoiceOrder] = useInvoiceSalesOrderMutation();
  const [deleteOrder] = useDeleteSalesOrderMutation();
  const [hardDeleteOrder] = useHardDeleteSalesOrderMutation();

  useEffect(() => {
    if (searchParams.get('print') === '1' && data?.order) {
      const t = setTimeout(() => window.print(), 300);
      return () => clearTimeout(t);
    }
  }, [searchParams, data]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const o = data?.order;
  const items = data?.items || [];

  if (!o) {
    return (
      <div className="p-16 text-center space-y-3">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Sales Order Not Found</h3>
        <button
          onClick={() => navigate('/sales/orders')}
          className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold"
        >
          Back to Sales Orders
        </button>
      </div>
    );
  }

  const runAction = async (
    title: string,
    message: string,
    confirmText: string,
    fn: () => Promise<any>,
    successMsg: string,
    _variant: 'primary' | 'danger' = 'primary',
    redirectAfter = false
  ) => {
    const ok = await confirm({ title, message, confirmText });
    if (!ok) return;
    try {
      await fn();
      toast.success(successMsg);
      if (redirectAfter) navigate('/sales/orders');
      else refetch();
    } catch {
      toast.error(`Failed: ${title}`);
    }
  };

  const canEdit = perms.canUpdate && ['Draft', 'Confirmed', 'CreditHold'].includes(o.status);
  const canApprove = perms.canApprove && ['Draft', 'Pending', 'CreditHold'].includes(o.status);
  const canProcess = perms.canUpdate && o.status === 'Confirmed';
  const canDeliver = perms.canUpdate && ['Confirmed', 'Processing'].includes(o.status);
  const canInvoice = perms.canCreate && ['Confirmed', 'Processing', 'Delivered'].includes(o.status) && o.paymentStatus === 'Pending';
  const canCancel = perms.canUpdate && !['Delivered', 'Cancelled'].includes(o.status);
  const canSoftDelete = perms.canDelete && ['Draft', 'Cancelled'].includes(o.status);

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Action Bar (hidden when printing) */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button
          type="button"
          onClick={() => navigate('/sales/orders')}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Orders
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {perms.canPrint && (
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={() => navigate(`/sales/orders/${o.id}/edit`)}
              className="px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-700 text-xs font-semibold hover:bg-amber-100 flex items-center gap-1.5"
            >
              <Edit className="w-3.5 h-3.5" /> Edit
            </button>
          )}
          {canApprove && (
            <button
              type="button"
              onClick={() =>
                runAction(
                  'Approve & Confirm Order',
                  `Approve and confirm Sales Order ${o.orderNumber}?`,
                  'Approve',
                  () => approveOrder(o.id).unwrap(),
                  'Sales Order approved and confirmed.'
                )
              }
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
            </button>
          )}
          {canProcess && (
            <button
              type="button"
              onClick={() =>
                runAction(
                  'Process Order',
                  `Move Sales Order ${o.orderNumber} to Processing?`,
                  'Start Processing',
                  () => processOrder(o.id).unwrap(),
                  'Order moved to Processing.'
                )
              }
              className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <PackageCheck className="w-3.5 h-3.5" /> Process
            </button>
          )}
          {canDeliver && (
            <button
              type="button"
              onClick={() =>
                runAction(
                  'Deliver Order & Create DO',
                  `Mark ${o.orderNumber} as Delivered and record a Delivery Challan?`,
                  'Deliver',
                  () => deliverOrder(o.id).unwrap(),
                  'Order delivered and Delivery Challan recorded.'
                )
              }
              className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Truck className="w-3.5 h-3.5" /> Deliver (DO)
            </button>
          )}
          {canInvoice && (
            <button
              type="button"
              onClick={() =>
                runAction(
                  'Generate Invoice',
                  `Generate Tax Invoice for Sales Order ${o.orderNumber}?`,
                  'Generate Invoice',
                  () => invoiceOrder(o.id).unwrap(),
                  'Sales Invoice generated.'
                )
              }
              className="px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Receipt className="w-3.5 h-3.5" /> Invoice
            </button>
          )}
          {canCancel && (
            <button
              type="button"
              onClick={() =>
                runAction(
                  'Cancel Sales Order',
                  `Cancel Sales Order ${o.orderNumber}?`,
                  'Cancel Order',
                  () => cancelOrder(o.id).unwrap(),
                  'Sales Order cancelled.',
                  'danger'
                )
              }
              className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 flex items-center gap-1.5"
            >
              <Ban className="w-3.5 h-3.5" /> Cancel
            </button>
          )}
          {canSoftDelete && (
            <button
              type="button"
              onClick={() =>
                runAction(
                  'Soft Delete Sales Order',
                  `Move Sales Order ${o.orderNumber} to trash?`,
                  'Delete',
                  () => deleteOrder({ id: o.id }).unwrap(),
                  'Sales Order soft-deleted.',
                  'danger',
                  true
                )
              }
              className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          )}
          {perms.canHardDelete && (
            <button
              type="button"
              onClick={() =>
                runAction(
                  'Permanent Hard Delete',
                  `Permanently purge ${o.orderNumber} from database? This cannot be undone.`,
                  'Purge Forever',
                  () => hardDeleteOrder(o.id).unwrap(),
                  'Sales Order permanently deleted.',
                  'danger',
                  true
                )
              }
              className="px-3 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Hard Delete
            </button>
          )}
        </div>
      </div>

      {/* Printable Document */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-2xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
              <FileSpreadsheet className="w-3 h-3" /> SALES ORDER
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{o.orderNumber}</h1>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" /> {o.branchName || 'Head Office'}
              {o.quotationNumber && <span>• From Quotation: {o.quotationNumber}</span>}
            </p>
          </div>
          <div className="text-left sm:text-right space-y-1 text-xs">
            <div>
              <span className="px-2.5 py-1 rounded-full font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                Status: {o.status}
              </span>
              <span className="ml-2 px-2.5 py-1 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Payment: {o.paymentStatus}
              </span>
            </div>
            <div className="text-slate-500 flex sm:justify-end items-center gap-1 pt-1">
              <Calendar className="w-3.5 h-3.5" /> Order Date: <strong className="text-slate-800 dark:text-slate-200">{o.orderDate}</strong>
            </div>
            <div className="text-slate-500">
              Delivery Due: <strong className="text-slate-800 dark:text-slate-200">{o.deliveryDate}</strong>
            </div>
          </div>
        </div>

        {/* Customer & Terms */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
            <div className="text-[11px] font-bold uppercase text-slate-400 mb-1">Bill / Ship To</div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">{o.customerName}</div>
            {o.referenceNo && <div className="text-slate-500 mt-1">Ref: {o.referenceNo}</div>}
            {o.salesPerson && <div className="text-slate-500">Sales Rep: {o.salesPerson}</div>}
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1">
            <div className="text-[11px] font-bold uppercase text-slate-400 mb-1">Commercial Terms</div>
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <CreditCard className="w-3.5 h-3.5 text-slate-400" /> Payment: {o.paymentTerms || 'Net 30 Days'}
            </div>
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <Truck className="w-3.5 h-3.5 text-slate-400" /> Delivery: {o.deliveryTerms || 'Ex-Warehouse'}
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <th className="px-3 py-2.5 w-10 text-center">#</th>
                <th className="px-3 py-2.5">Product</th>
                <th className="px-3 py-2.5">Unit</th>
                <th className="px-3 py-2.5 text-right">Qty</th>
                <th className="px-3 py-2.5 text-right">Unit Price</th>
                <th className="px-3 py-2.5 text-right">Disc</th>
                <th className="px-3 py-2.5 text-right">Tax</th>
                <th className="px-3 py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-400">
                    Summary-only order (no line items recorded).
                  </td>
                </tr>
              ) : (
                items.map((it: any, idx: number) => (
                  <tr key={it.id || idx}>
                    <td className="px-3 py-2.5 text-center text-slate-500">{idx + 1}</td>
                    <td className="px-3 py-2.5 font-semibold text-slate-800 dark:text-slate-100">
                      {it.productName}
                      {it.variantName && <div className="text-[11px] font-normal text-slate-500">{it.variantName}</div>}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{it.unitName}</td>
                    <td className="px-3 py-2.5 text-right font-mono">{Number(it.quantity)}</td>
                    <td className="px-3 py-2.5 text-right font-mono">৳ {Number(it.unitPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    <td className="px-3 py-2.5 text-right font-mono">৳ {Number(it.discountAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    <td className="px-3 py-2.5 text-right font-mono">৳ {Number(it.taxAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold">৳ {Number(it.totalPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex flex-col sm:flex-row justify-between gap-4 pt-2">
          <div className="text-xs text-slate-500 max-w-md">
            {o.notes && (
              <>
                <div className="font-bold text-slate-700 dark:text-slate-300 mb-1">Notes</div>
                <p>{o.notes}</p>
              </>
            )}
          </div>
          <div className="w-full sm:w-72 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Subtotal</span>
              <span className="font-mono">৳ {Number(o.subTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Discount</span>
              <span className="font-mono">- ৳ {Number(o.discountAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Tax / VAT</span>
              <span className="font-mono">+ ৳ {Number(o.taxAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            </div>
            {Number(o.shippingCost || 0) > 0 && (
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Shipping</span>
                <span className="font-mono">+ ৳ {Number(o.shippingCost).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-sm text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-700">
              <span>Total Amount</span>
              <span className="font-mono text-blue-600">৳ {Number(o.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SalesOrderDetailView;
