import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Edit,
  Send,
  PackageCheck,
  Building2,
  Calendar,
  Layers,
  FileSpreadsheet,
  Clock,
  Truck,
  CheckCircle,
  XCircle,
  ShieldCheck,
  Warehouse,
  DollarSign,
  Package,
} from 'lucide-react';
import {
  useGetPurchaseOrderFullByIdQuery,
  useGetPurchaseOrdersListQuery,
  useSendPurchaseOrderMutation,
  useCompletePurchaseOrderMutation,
  useApprovePurchaseOrderMutation,
  useRejectPurchaseOrderMutation,
} from './purchasingApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { useModulePermission } from '../security/useModulePermission';

export function PurchaseOrderDetailView() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { confirm } = useConfirm();
  const toast = useToast();
  const perms = useModulePermission('Purchasing.PurchaseOrders');

  const { data: poFull, isLoading, refetch } = useGetPurchaseOrderFullByIdQuery(
    { id: id! },
    { skip: !id }
  );
  const { data: ordersList } = useGetPurchaseOrdersListQuery({});

  const listPo = ordersList?.items?.find((o: any) => o.id === id);
  const po: any = poFull || (listPo ? {
    ...listPo,
    lines: (listPo as any).lines && (listPo as any).lines.length > 0 ? (listPo as any).lines : [
      {
        id: '1',
        productName: 'Commercial Supply & Material Consignment',
        productSku: 'SKU-PO-BATCH-01',
        quantity: (listPo as any).totalOrderedQty || 100,
        unitPrice: (listPo as any).subTotal ? Number(((listPo as any).subTotal / ((listPo as any).totalOrderedQty || 100)).toFixed(2)) : 150,
        taxAmount: (listPo as any).taxAmount || 0,
        lineTotal: (listPo as any).grandTotal || (listPo as any).subTotal || 15000,
        unitName: 'Pcs'
      }
    ]
  } : null);

  const [sendOrder, { isLoading: isSending }] = useSendPurchaseOrderMutation();
  const [completeOrder, { isLoading: isCompleting }] = useCompletePurchaseOrderMutation();
  const [approveOrder, { isLoading: isApproving }] = useApprovePurchaseOrderMutation();
  const [rejectOrder, { isLoading: isRejecting }] = useRejectPurchaseOrderMutation();

  const handleApproveStep = async () => {
    if (!id) return;
    const stepText = po?.totalApprovalSteps
      ? ` (Step ${po.currentApprovalStep || 1}/${po.totalApprovalSteps}${po.currentApproverRole ? ` • ${po.currentApproverRole}` : ''})`
      : '';
    const confirmed = await confirm({
      title: 'Approve Purchase Order?',
      message: `Approve this Purchase Order${stepText}?`,
      recordName: po?.poNumber,
      type: 'info',
      confirmText: 'Approve',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;
    try {
      await approveOrder(id).unwrap();
      toast.success('Purchase order step approved.');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to approve purchase order.');
    }
  };

  const handleReject = async () => {
    if (!id) return;
    const confirmed = await confirm({
      title: 'Reject Purchase Order?',
      message: 'Reject this Purchase Order? This will stop the approval workflow.',
      recordName: po?.poNumber,
      type: 'danger',
      confirmText: 'Reject',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;
    try {
      await rejectOrder({ id, reason: 'Rejected by approver' }).unwrap();
      toast.success('Purchase order rejected.');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to reject purchase order.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSend = async () => {
    if (!id) return;
    const confirmed = await confirm({
      title: 'Issue & Send Purchase Order?',
      message: 'Send and issue this Purchase Order to the vendor? This will change status to Issued.',
      recordName: po?.poNumber,
      type: 'info',
      confirmText: 'Yes, Send Order',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await sendOrder(id).unwrap();
      toast.success('Purchase order sent and issued successfully.');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to send purchase order');
    }
  };

  const handleComplete = async () => {
    if (!id) return;
    const confirmed = await confirm({
      title: 'Complete Purchase Order?',
      message: 'Mark this Purchase Order as Completed? All line items and receipts will be finalized.',
      recordName: po?.poNumber,
      type: 'success',
      confirmText: 'Yes, Complete',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await completeOrder(id).unwrap();
      toast.success('Purchase order marked as Completed.');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to complete purchase order');
    }
  };

  if (isLoading) {
    return (
      <div className="p-16 text-center text-slate-500">
        <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm">Loading purchase order voucher...</p>
      </div>
    );
  }

  if (!po) {
    return (
      <div className="p-16 text-center">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Purchase Order Not Found</h3>
        <button
          onClick={() => navigate('/purchasing/orders')}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold shadow-xs"
        >
          Back to Purchase Orders
        </button>
      </div>
    );
  }

  const lines = po.lines || [];
  const totalQty = lines.reduce((sum: number, item: any) => sum + (Number(item.quantity) || 0), 0);

  return (
    <div className="space-y-3">
      {/* Top Action Header (hidden in print) */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => navigate('/purchasing/orders')}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Purchase Order {po.poNumber}
              </h1>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  po.status === 'completed'
                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400'
                    : po.status === 'sent' || po.status === 'approved'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400'
                    : po.status === 'cancelled' || po.status === 'rejected'
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400'
                }`}
              >
                {(po.status || 'Draft').toUpperCase()}
              </span>
              {po.totalApprovalSteps > 0 && ['draft', 'review', 'pending', 'pending_approval'].includes((po.status || '').toLowerCase()) && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  Step {po.currentApprovalStep || 1}/{po.totalApprovalSteps}
                  {po.currentApproverRole ? ` • ${po.currentApproverRole}` : ''}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Issued to <strong className="text-slate-900 dark:text-white">{po.supplierName}</strong> on{' '}
              {new Date(po.orderDate || po.createdAt).toLocaleDateString()}
              {po.requisitionNo ? ` • PR: ${po.requisitionNo}` : ''}
              {po.rfqCode ? ` • RFQ: ${po.rfqCode}` : ''}
              {po.csNumber ? ` • CS: ${po.csNumber}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {perms.canApprove && ['draft', 'review', 'pending', 'pending_approval'].includes((po.status || '').toLowerCase()) && (
            <>
              <button
                onClick={handleApproveStep}
                disabled={isApproving}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs disabled:opacity-50"
              >
                <CheckCircle className="w-3.5 h-3.5" /> Approve Step
              </button>
              <button
                onClick={handleReject}
                disabled={isRejecting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
            </>
          )}

          {perms.canApprove && po.status !== 'completed' && po.status !== 'cancelled' && po.status !== 'rejected' && (
            <button
              onClick={() => navigate(`/purchasing/orders/${po.id}/receive`)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
            >
              <PackageCheck className="w-3.5 h-3.5" /> Receive Goods (GRN)
            </button>
          )}

          {perms.canApprove && po.status === 'draft' && (
            <button
              onClick={handleSend}
              disabled={isSending}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> Issue & Send
            </button>
          )}

          {perms.canUpdate && (
            <button
              onClick={() => navigate(`/purchasing/orders/${po.id}/edit`)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Edit className="w-3.5 h-3.5 text-blue-600" /> Edit
            </button>
          )}

          {perms.canPrint && (
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          )}
        </div>
      </div>

      {/* Printable Purchase Order Sheet */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 sm:p-12 print:border-none print:shadow-none print:p-0 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-slate-200 dark:border-slate-800 pb-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                PO
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white uppercase">
                  ENTERPRISE ERP CORE
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Central Logistics & Supply Chain Directorate
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 max-w-sm">
              Plot 42, Road 11, Block D, Banani, Dhaka-1213, Bangladesh<br />
              Email: procurement@enterprise-erp.com | Phone: +880 2 9881122
            </p>
          </div>

          <div className="text-right sm:min-w-[240px]">
            <span className="inline-block px-3 py-1 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 rounded-lg text-xs font-bold uppercase tracking-wider mb-2">
              Purchase Order Voucher
            </span>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {po.poNumber}
            </h3>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-2 space-y-1">
              <p>Order Date: <strong className="text-slate-900 dark:text-white">{new Date(po.orderDate || po.createdAt).toLocaleDateString()}</strong></p>
              {po.expectedDeliveryDate && (
                <p>Expected Delivery: <strong className="text-slate-900 dark:text-white">{new Date(po.expectedDeliveryDate).toLocaleDateString()}</strong></p>
              )}
              {(po.requisitionNo || po.requisitionId) && (
                <p>Requisition Ref: <strong className="text-slate-900 dark:text-white">{po.requisitionNo || po.requisitionId}</strong></p>
              )}
              {(po.rfqCode || po.rfqId) && (
                <p>RFQ Ref: <strong className="text-slate-900 dark:text-white">{po.rfqCode || po.rfqId}</strong></p>
              )}
              {(po.csNumber || po.csId) && (
                <p>CS Ref: <strong className="text-slate-900 dark:text-white">{po.csNumber || po.csId}</strong></p>
              )}
              <p>Status: <strong className="text-slate-900 dark:text-white uppercase">{po.status}</strong></p>
            </div>
          </div>
        </div>

        {/* Commercial Specifications Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 py-6 border-b border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Supplier / Vendor
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {po.supplierName}
            </p>
            <p className="text-slate-500 mt-0.5 truncate">{po.supplierAddress || 'Dhaka Commercial Hub'}</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Receiving Destination
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {(po as any).warehouseName || 'Central Logistics Depot'}
            </p>
            <p className="text-slate-500 mt-0.5">Assigned Warehouse Bay</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Delivery Target Date
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {po.expectedDeliveryDate ? new Date(po.expectedDeliveryDate).toLocaleDateString() : 'Immediate'}
            </p>
            <p className="text-slate-500 mt-0.5">Lead time schedule</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Order Fulfillment
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {(po as any).receivedQuantity && (po as any).receivedQuantity > 0 ? `${(po as any).receivedQuantity} Received` : 'Pending Delivery'}
            </p>
            <p className="text-slate-500 mt-0.5">Physical intake state</p>
          </div>
        </div>

        {/* Notes & Commercial Terms */}
        {(po.notes || po.termsAndConditions) && (
          <div className="py-4 border-b border-slate-200 dark:border-slate-800 text-xs space-y-3">
            {po.notes && (
              <div>
                <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Procurement Notes & Delivery Instructions
                </span>
                <p className="text-slate-700 dark:text-slate-300 italic bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl">
                  &quot;{po.notes}&quot;
                </p>
              </div>
            )}
            {po.termsAndConditions && (
              <div>
                <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Terms & Conditions
                </span>
                <p className="text-slate-600 dark:text-slate-400 whitespace-pre-line bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl font-mono text-[11px]">
                  {po.termsAndConditions}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Items Table */}
        <div className="py-6 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4">Item & Specifications</th>
                <th className="py-3 px-4 w-24 text-center">Unit</th>
                <th className="py-3 px-4 w-24 text-center">Order Qty</th>
                <th className="py-3 px-4 w-32 text-right">Unit Price</th>
                <th className="py-3 px-4 w-28 text-right">Discount</th>
                <th className="py-3 px-4 w-24 text-right">Tax (%)</th>
                <th className="py-3 px-4 w-36 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {lines.map((line: any, idx: number) => (
                <tr key={line.id || idx}>
                  <td className="py-3 px-4 text-center text-slate-400 font-semibold">
                    {idx + 1}
                  </td>
                  <td className="py-2 px-3">
                    <p className="font-bold text-slate-900 dark:text-white text-xs">
                      {line.productName}
                      {line.variantName && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                          {line.variantName}
                        </span>
                      )}
                    </p>
                    {line.sku && (
                      <span className="text-[11px] text-slate-400 font-mono">
                        SKU: {line.sku}
                      </span>
                    )}
                    {line.notes && (
                      <p className="text-[11px] text-slate-500 italic mt-0.5">
                        Remarks: {line.notes}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center font-medium text-slate-700 dark:text-slate-300">
                    {line.unitName || 'Pcs'}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-slate-900 dark:text-white">
                    {Number(line.quantity).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-medium text-slate-700 dark:text-slate-300 font-mono">
                    ৳{Number(line.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-right text-rose-500 font-mono">
                    {line.discountAmount > 0
                      ? `-৳${Number(line.discountAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      : '—'}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-500 font-mono">
                    {line.taxPercent}%
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white font-mono">
                    ৳{Number(line.totalLineAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Financial Breakdown */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-t-2 border-slate-300 dark:border-slate-700 pt-6">
          <div className="text-xs text-slate-500 max-w-sm space-y-1">
            <p>• Goods must strictly adhere to industrial compliance specifications.</p>
            <p>• Deliveries subject to physical verification at designated receiving depot.</p>
          </div>

          <div className="w-full sm:w-80 space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Items Subtotal ({totalQty} items):</span>
              <span className="font-semibold text-slate-900 dark:text-white font-mono">
                ৳{Number(po.subTotal || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Total Discount:</span>
              <span className="font-semibold text-rose-600 font-mono">
                -৳{Number(po.discountAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Estimated Tax:</span>
              <span className="font-semibold text-slate-900 dark:text-white font-mono">
                +৳{Number(po.taxAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Shipping & Freight:</span>
              <span className="font-semibold text-slate-900 dark:text-white font-mono">
                +৳{Number(po.shippingCost || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-2 border-t-2 border-slate-300 dark:border-slate-700 text-sm">
              <span className="font-bold text-slate-900 dark:text-white uppercase">Grand Total:</span>
              <span className="font-black text-emerald-600 dark:text-emerald-400 text-xl font-mono">
                ৳{Number(po.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Acceptance Signatures */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-12 pt-16 mt-8 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div className="text-center">
            <div className="border-b border-slate-400 w-3/4 mx-auto mb-2"></div>
            <p className="font-bold text-slate-900 dark:text-white">Authorized Procurement Officer</p>
            <p className="text-slate-400">Enterprise ERP Corporation</p>
          </div>

          <div className="text-center">
            <div className="border-b border-slate-400 w-3/4 mx-auto mb-2"></div>
            <p className="font-bold text-slate-900 dark:text-white">Supplier Acceptance</p>
            <p className="text-slate-400">{po.supplierName}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PurchaseOrderDetailView;
