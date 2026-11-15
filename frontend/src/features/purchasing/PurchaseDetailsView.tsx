import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Edit,
  Trash2,
  CheckCircle,
  CreditCard,
  Building2,
  Calendar,
  Package,
  Truck,
  Phone,
  Mail,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  XCircle,
  FileText,
} from 'lucide-react';
import {
  useGetPurchaseByIdQuery,
  useDeletePurchaseMutation,
  useCompletePurchaseMutation,
  useCancelPurchaseMutation,
  useRecordPurchasePaymentMutation,
} from './purchasingApi';

export function PurchaseDetailsView() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  // Payment modal state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Queries & Mutations
  const { data: purchase, isLoading, refetch } = useGetPurchaseByIdQuery({ id: id as string });
  const [deletePurchase, { isLoading: isDeleting }] = useDeletePurchaseMutation();
  const [completePurchase, { isLoading: isCompleting }] = useCompletePurchaseMutation();
  const [cancelPurchase, { isLoading: isCancelling }] = useCancelPurchaseMutation();
  const [recordPayment, { isLoading: isRecordingPayment }] = useRecordPurchasePaymentMutation();

  const showNotification = (message: string, isError = false) => {
    setNotification({ type: isError ? 'error' : 'success', message });
    setTimeout(() => setNotification(null), 4000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleComplete = async () => {
    if (!id) return;
    try {
      await completePurchase(id).unwrap();
      showNotification('Purchase invoice marked as completed.');
      refetch();
    } catch (err: any) {
      showNotification(err?.data?.message || 'Failed to complete purchase.', true);
    }
  };

  const handleCancel = async () => {
    if (!id) return;
    try {
      await cancelPurchase(id).unwrap();
      showNotification('Purchase invoice cancelled.');
      refetch();
    } catch (err: any) {
      showNotification(err?.data?.message || 'Failed to cancel purchase.', true);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    try {
      await deletePurchase({ id }).unwrap();
      showNotification('Purchase invoice deleted successfully.');
      setTimeout(() => navigate('/purchasing/purchases'), 1000);
    } catch (err: any) {
      showNotification(err?.data?.message || 'Failed to delete purchase.', true);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !purchase) return;
    const amountNum = parseFloat(paymentAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      showNotification('Please enter a valid amount.', true);
      return;
    }

    try {
      await recordPayment({
        id,
        data: {
          supplierId: purchase.supplierId,
          amount: amountNum,
          paymentMethod,
          referenceNo: paymentReference || undefined,
          note: paymentNote || undefined,
          paymentDate: new Date().toISOString(),
        },
      }).unwrap();

      showNotification(`Payment of ৳${amountNum.toLocaleString()} recorded successfully.`);
      setIsPaymentModalOpen(false);
      setPaymentAmount('');
      setPaymentReference('');
      setPaymentNote('');
      refetch();
    } catch (err: any) {
      showNotification(err?.data?.message || 'Failed to record payment.', true);
    }
  };

  if (isLoading) {
    return (
      <div className="p-16 text-center text-slate-500">
        <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm">Loading purchase bill voucher...</p>
      </div>
    );
  }

  if (!purchase) {
    return (
      <div className="p-16 text-center">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Purchase Invoice Not Found</h3>
        <button
          onClick={() => navigate('/purchasing/purchases')}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold shadow-xs"
        >
          Return to Purchases
        </button>
      </div>
    );
  }

  const items = purchase.items || [];

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`flex items-center gap-2 p-4 rounded-xl shadow-xs animate-in fade-in ${
            notification.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/50 dark:border-rose-800 dark:text-rose-200'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          )}
          <span className="text-sm font-medium">{notification.message}</span>
        </div>
      )}

      {/* Top Action Header (hidden in print) - matching SupplierQuotationDetailView */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/purchasing/purchases')}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Invoice {purchase.invoiceNo}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  purchase.paymentStatus === 'paid'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400'
                    : purchase.paymentStatus === 'partial'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400'
                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400'
                }`}
              >
                {purchase.paymentStatus.toUpperCase()}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
                {purchase.purchaseStatus.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Vendor: <strong className="text-slate-900 dark:text-white">{purchase.supplierName}</strong> | Created on {new Date(purchase.purchaseDate).toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          {purchase.dueAmount > 0 && (
            <button
              onClick={() => {
                setPaymentAmount(purchase.dueAmount.toString());
                setIsPaymentModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs"
            >
              <CreditCard className="w-4 h-4" /> Record Payment
            </button>
          )}

          {purchase.purchaseStatus !== 'completed' && (
            <button
              onClick={handleComplete}
              disabled={isCompleting}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <CheckCircle className="w-4 h-4 text-emerald-600" /> Mark Completed
            </button>
          )}

          <button
            onClick={() => navigate(`/purchasing/purchases/${purchase.id}/edit`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Edit className="w-4 h-4 text-blue-600" /> Edit
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs"
          >
            <Printer className="w-4 h-4" /> Print Invoice
          </button>

          <button
            onClick={() => setDeleteConfirmOpen(true)}
            className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-xl transition-colors"
            title="Delete Purchase"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Printable Invoice Paper Card (Matching SupplierQuotationDetailView layout) */}
      <div
        id="purchase-invoice-print-area"
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 sm:p-12 print:border-none print:shadow-none print:p-0 space-y-8"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-slate-200 dark:border-slate-800 pb-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                P
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white uppercase">
                  {purchase.supplierName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Certified Vendor & Supplier Commercial Bill
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 max-w-sm">
              Address: {purchase.supplierAddress || 'Corporate Vendor Headquarters'}<br />
              Email: {purchase.supplierEmail || 'billing@supplier.com'} | Phone: {purchase.supplierPhone || '+880 1700 000000'}
            </p>
          </div>

          <div className="text-right sm:min-w-[240px]">
            <span className="inline-block px-3 py-1 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 rounded-lg text-xs font-bold uppercase tracking-wider mb-2">
              Purchase Bill / Invoice
            </span>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white">
              {purchase.invoiceNo}
            </h3>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-2 space-y-1">
              <p>Invoice Date: <strong className="text-slate-900 dark:text-white">{new Date(purchase.purchaseDate).toLocaleDateString()}</strong></p>
              <p>Receiving Warehouse: <strong className="text-slate-900 dark:text-white">{purchase.warehouseName}</strong></p>
              <p>Settlement: <strong className="text-slate-900 dark:text-white uppercase">{purchase.paymentStatus}</strong></p>
            </div>
          </div>
        </div>

        {/* Commercial Specifications Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 py-6 border-b border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Receiving Warehouse
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {purchase.warehouseName || 'Central Logistics Depot'}
            </p>
            <p className="text-slate-500 mt-0.5">Physical Stock Location</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Purchase Status
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm capitalize">
              {purchase.purchaseStatus}
            </p>
            <p className="text-slate-500 mt-0.5">Procurement cycle state</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Payment Settlement
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm capitalize">
              {purchase.paymentStatus}
            </p>
            <p className="text-slate-500 mt-0.5">Ledger status</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Operating Branch
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm truncate">
              {purchase.branchName || 'Head Office'}
            </p>
            <p className="text-slate-500 mt-0.5">Corporate business unit</p>
          </div>
        </div>

        {/* Notes / Special Instructions */}
        {purchase.notes && (
          <div className="py-4 border-b border-slate-200 dark:border-slate-800 text-xs">
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Procurement & Receipt Notes
            </span>
            <p className="text-slate-700 dark:text-slate-300 italic bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl">
              &quot;{purchase.notes}&quot;
            </p>
          </div>
        )}

        {/* Items Table */}
        <div className="py-6 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4">Item & Specifications</th>
                <th className="py-3 px-4 w-28 text-center">Batch / Expiry</th>
                <th className="py-3 px-4 w-20 text-center">Unit</th>
                <th className="py-3 px-4 w-20 text-center">Qty</th>
                <th className="py-3 px-4 w-28 text-right">Unit Cost</th>
                <th className="py-3 px-4 w-24 text-right">Discount</th>
                <th className="py-3 px-4 w-24 text-right">Tax (VAT)</th>
                <th className="py-3 px-4 w-32 text-right">Total Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {items.map((line, idx) => (
                <tr key={line.id || idx}>
                  <td className="py-3 px-4 text-center text-slate-400 font-semibold">
                    {idx + 1}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900 dark:text-white text-sm">
                      {line.productName}
                    </p>
                    {line.sku && (
                      <span className="text-[11px] text-slate-400 font-mono">
                        SKU: {line.sku}
                      </span>
                    )}
                    {line.isWarranty && (
                      <div className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium ml-2">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {line.warrantyMonths} Mo Warranty
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                    <div>{line.batchNumber || '-'}</div>
                    {line.expiryDate && (
                      <div className="text-[10px] text-slate-400">
                        Exp: {new Date(line.expiryDate).toLocaleDateString()}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center font-medium text-slate-700 dark:text-slate-300">
                    {line.unitName || 'Pcs'}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-slate-900 dark:text-white">
                    {Number(line.quantity).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-medium text-slate-700 dark:text-slate-300">
                    ৳{Number(line.unitCost).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-right text-rose-500">
                    {line.totalDiscount > 0
                      ? `-৳${Number(line.totalDiscount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      : '—'}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-500">
                    {line.totalTax > 0
                      ? `+৳${Number(line.totalTax).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      : '—'}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white">
                    ৳{Number(line.total).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Financial Breakdown */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-t-2 border-slate-300 dark:border-slate-700 pt-6">
          <div className="text-xs text-slate-500 max-w-sm space-y-1">
            <p>• All received goods inspected against vendor delivery challan.</p>
            <p>• Subject to terms and conditions of enterprise purchasing protocol.</p>
          </div>

          <div className="w-full sm:w-80 space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Items Subtotal ({purchase.totalQty} items):</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                ৳{Number(purchase.subTotal || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Total Discount:</span>
              <span className="font-semibold text-rose-600">
                -৳{Number(purchase.totalDiscount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Tax / VAT:</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                +৳{Number(purchase.totalTax || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Shipping & Handling:</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                +৳{Number(purchase.shippingCost || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-2 border-t-2 border-slate-300 dark:border-slate-700 text-sm">
              <span className="font-bold text-slate-900 dark:text-white uppercase">Grand Total:</span>
              <span className="font-black text-emerald-600 dark:text-emerald-400 text-xl">
                ৳{Number(purchase.grandTotal || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1 text-emerald-600 font-semibold border-t border-slate-200 dark:border-slate-800 pt-1">
              <span>Paid Amount:</span>
              <span className="font-mono">
                ৳{Number(purchase.paidAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1 text-rose-600 font-bold">
              <span>Balance Due:</span>
              <span className="font-mono">
                ৳{Number(purchase.dueAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Payment History Log */}
        {purchase.payments && purchase.payments.length > 0 && (
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3">
              Payment Transaction Log ({purchase.payments.length})
            </h3>
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 uppercase text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Method</th>
                    <th className="px-3 py-2.5">Reference #</th>
                    <th className="px-3 py-2.5">Note</th>
                    <th className="px-3 py-2.5 text-right">Amount Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {purchase.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-3 py-2.5 whitespace-nowrap text-slate-500">
                        {new Date(p.paymentDate).toLocaleDateString()}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                        {p.paymentMethod}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500">
                        {p.referenceNo || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-500">{p.note || '—'}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-600">
                        ৳{Number(p.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Acceptance Signatures */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-12 pt-16 mt-8 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div className="text-center">
            <div className="border-b border-slate-400 w-3/4 mx-auto mb-2"></div>
            <p className="font-bold text-slate-900 dark:text-white">Store & Receiving In-Charge</p>
            <p className="text-slate-400">{purchase.warehouseName || 'Central Logistics Depot'}</p>
          </div>

          <div className="text-center">
            <div className="border-b border-slate-400 w-3/4 mx-auto mb-2"></div>
            <p className="font-bold text-slate-900 dark:text-white">Accounts & Finance Controller</p>
            <p className="text-slate-400">Enterprise Procurement Directorate</p>
          </div>
        </div>
      </div>

      {/* Record Payment Modal */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">Record Payment</h3>
                <p className="text-xs text-slate-500">Invoice: {purchase.invoiceNo}</p>
              </div>
              <button
                onClick={() => setIsPaymentModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="p-6 space-y-4">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Invoice:</span>
                  <span className="font-mono font-semibold">৳{purchase.grandTotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Already Paid:</span>
                  <span className="font-mono font-semibold text-emerald-600">
                    ৳{purchase.paidAmount.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-1 font-bold">
                  <span>Balance Due:</span>
                  <span className="font-mono text-rose-600">৳{purchase.dueAmount.toLocaleString()}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Payment Amount (৳) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  min="0.01"
                  max={purchase.dueAmount}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer (EFT)</option>
                  <option value="Cheque">Cheque</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="bKash">bKash Merchant</option>
                  <option value="Nagad">Nagad Enterprise</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Reference / Cheque #
                </label>
                <input
                  type="text"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder="e.g. TXN-8921829 or CHQ-00129"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Payment Note
                </label>
                <textarea
                  rows={2}
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="Optional note for finance audit"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRecordingPayment}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs disabled:opacity-50"
                >
                  {isRecordingPayment ? 'Recording...' : 'Confirm Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl w-full max-w-sm p-6 text-center space-y-4 animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">Delete Purchase Invoice?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to delete invoice <strong className="text-slate-900 dark:text-white">{purchase.invoiceNo}</strong>? This action will reverse stock additions and cannot be undone.
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-xs disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PurchaseDetailsView;
