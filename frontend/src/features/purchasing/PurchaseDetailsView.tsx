import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Download,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  CreditCard,
  Building2,
  Calendar,
  Hash,
  Package,
  DollarSign,
  Truck,
  Phone,
  Mail,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  RefreshCw,
  ShieldCheck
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
      <div className="flex flex-col items-center justify-center p-16 space-y-3">
        <RefreshCw className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm text-slate-500">Loading purchase invoice details...</p>
      </div>
    );
  }

  if (!purchase) {
    return (
      <div className="p-8 max-w-xl mx-auto text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Purchase Invoice Not Found</h2>
        <p className="text-sm text-slate-500">The requested purchase record does not exist or has been removed.</p>
        <button
          onClick={() => navigate('/purchasing/purchases')}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium"
        >
          Return to Purchases
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-5xl mx-auto">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`flex items-center gap-2 p-4 rounded-lg shadow-sm animate-in fade-in ${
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

      {/* Top Header & Actions Bar (Hidden when printing) */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/purchasing/purchases')}
            className="p-2 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 uppercase tracking-wider font-semibold">
              <span>Purchases</span>
              <span>/</span>
              <span className="font-mono text-indigo-600 dark:text-indigo-400">{purchase.invoiceNo}</span>
            </div>
            <div className="flex items-center gap-3 mt-1">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-mono">
                {purchase.invoiceNo}
              </h1>
              {/* Payment status badge */}
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  purchase.paymentStatus === 'paid'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400'
                    : purchase.paymentStatus === 'partial'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-400'
                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-400'
                }`}
              >
                {purchase.paymentStatus.toUpperCase()}
              </span>
              {/* Purchase status badge */}
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-400">
                {purchase.purchaseStatus.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {purchase.dueAmount > 0 && (
            <button
              onClick={() => {
                setPaymentAmount(purchase.dueAmount.toString());
                setIsPaymentModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Record Payment</span>
            </button>
          )}

          {purchase.purchaseStatus !== 'completed' && (
            <button
              onClick={handleComplete}
              disabled={isCompleting}
              className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-medium transition-colors"
            >
              <CheckCircle className="w-3.5 h-3.5 text-blue-600" />
              <span>Mark Completed</span>
            </button>
          )}

          <button
            onClick={() => navigate(`/purchasing/purchases/${purchase.id}/edit`)}
            className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-medium transition-colors"
          >
            <Edit className="w-3.5 h-3.5 text-indigo-600" />
            <span>Edit</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Invoice</span>
          </button>

          <button
            onClick={() => setDeleteConfirmOpen(true)}
            className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
            title="Delete Purchase"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Printable Invoice Paper Card (Matching e-commerce-template layout) */}
      <div
        id="purchase-invoice-print-area"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 shadow-sm print:p-0 print:border-none print:shadow-none space-y-8"
      >
        {/* Invoice Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-slate-200 dark:border-slate-800 gap-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-lg">
                E
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                Enterprise ERP System
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Gulshan Corporate Center, Road 11, Dhaka-1212</p>
            <p className="text-xs text-slate-500">Phone: +880 2 9882233 | Email: procurement@enterprise.erp</p>
          </div>

          <div className="sm:text-right">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Purchase Invoice / Bill
            </h2>
            <p className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400 mt-1">
              {purchase.invoiceNo}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Date:{' '}
              {new Date(purchase.purchaseDate).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
            <p className="text-xs text-slate-500">
              Warehouse: <span className="font-medium text-slate-700 dark:text-slate-300">{purchase.warehouseName}</span>
            </p>
          </div>
        </div>

        {/* Vendor & Warehouse Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-xs">
          {/* Supplier details */}
          <div className="space-y-1.5">
            <span className="font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Vendor / Supplier:
            </span>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {purchase.supplierName}
            </div>
            {purchase.supplierPhone && (
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>{purchase.supplierPhone}</span>
              </div>
            )}
            {purchase.supplierEmail && (
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{purchase.supplierEmail}</span>
              </div>
            )}
            {purchase.supplierAddress && (
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{purchase.supplierAddress}</span>
              </div>
            )}
          </div>

          {/* Receiving Info */}
          <div className="space-y-1.5 sm:border-l sm:border-slate-200 dark:sm:border-slate-700 sm:pl-6">
            <span className="font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Receiving Destination:
            </span>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {purchase.warehouseName || 'Central Logistics Depot'}
            </div>
            <div className="text-slate-600 dark:text-slate-300">
              Branch: <span className="font-medium">{purchase.branchName || 'Headquarters'}</span>
            </div>
            <div className="text-slate-600 dark:text-slate-300">
              Purchase Status:{' '}
              <span className="font-semibold capitalize text-indigo-600">{purchase.purchaseStatus}</span>
            </div>
            <div className="text-slate-600 dark:text-slate-300">
              Payment Settlement:{' '}
              <span
                className={`font-semibold capitalize ${
                  purchase.paymentStatus === 'paid'
                    ? 'text-emerald-600'
                    : purchase.paymentStatus === 'partial'
                    ? 'text-amber-600'
                    : 'text-rose-600'
                }`}
              >
                {purchase.paymentStatus}
              </span>
            </div>
          </div>
        </div>

        {/* Itemized Line Items Table */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Purchased Items Breakdown
          </h3>
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 font-semibold text-slate-600 dark:text-slate-300 uppercase border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-3 py-3">#</th>
                  <th className="px-3 py-3">Product Description</th>
                  <th className="px-3 py-3">Batch / Expiry</th>
                  <th className="px-3 py-3 text-right">Qty</th>
                  <th className="px-3 py-3">Unit</th>
                  <th className="px-3 py-3 text-right">Unit Cost</th>
                  <th className="px-3 py-3 text-right">Discount</th>
                  <th className="px-3 py-3 text-right">Tax (VAT)</th>
                  <th className="px-3 py-3 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {purchase.items && purchase.items.length > 0 ? (
                  purchase.items.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                      <td className="px-3 py-3 text-slate-400 font-mono">{idx + 1}</td>
                      <td className="px-3 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {item.productName}
                        </div>
                        {item.sku && (
                          <div className="text-[10px] text-slate-400 font-mono">SKU: {item.sku}</div>
                        )}
                        {item.isWarranty && (
                          <div className="inline-flex items-center gap-1 text-[10px] text-emerald-600 font-medium mt-0.5">
                            <ShieldCheck className="w-3 h-3" />
                            {item.warrantyMonths} Months Warranty
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                        <div>{item.batchNumber || '-'}</div>
                        {item.expiryDate && (
                          <div className="text-[10px] text-slate-400">
                            Exp: {new Date(item.expiryDate).toLocaleDateString()}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-slate-900 dark:text-white">
                        {item.quantity}
                      </td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                        {item.unitName || 'Pcs'}
                      </td>
                      <td className="px-3 py-3 text-right font-mono">
                        ৳{item.unitCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-amber-600">
                        {item.totalDiscount > 0 ? `-৳${item.totalDiscount.toLocaleString()}` : '—'}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-blue-600">
                        {item.totalTax > 0 ? `+৳${item.totalTax.toLocaleString()}` : '—'}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                        ৳{item.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={9} className="py-4 text-center text-slate-400">
                      No items recorded on this purchase bill.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Totals & Notes Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {/* Notes & Terms */}
          <div className="space-y-3">
            {purchase.notes && (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-xs space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  Procurement Notes:
                </span>
                <p className="text-slate-600 dark:text-slate-300">{purchase.notes}</p>
              </div>
            )}
            <div className="p-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-[11px] text-slate-400 space-y-1">
              <span className="font-semibold text-slate-500 uppercase tracking-wider block">
                Verification & Warranty Note:
              </span>
              <p>
                All items received in good order and verified against supplier specifications. Any return or RMA claim must be filed within 7 days of warehouse entry.
              </p>
            </div>
          </div>

          {/* Calculations Summary Card */}
          <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-xl space-y-2 text-xs">
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Subtotal ({purchase.totalQty} items):</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                ৳{purchase.subTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Discount:</span>
              <span className="font-mono font-medium text-amber-600">
                -৳{purchase.totalDiscount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Tax / VAT:</span>
              <span className="font-mono font-medium text-blue-600">
                +৳{purchase.totalTax.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Shipping & Handling:</span>
              <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                +৳{purchase.shippingCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-2.5 border-t border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white">
              <span>Grand Total:</span>
              <span className="font-mono text-indigo-600 dark:text-indigo-400">
                ৳{purchase.grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1 text-emerald-600 font-semibold border-t border-slate-200 dark:border-slate-700 pt-2">
              <span>Paid Amount:</span>
              <span className="font-mono">
                ৳{purchase.paidAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1 text-rose-600 font-bold">
              <span>Balance Due:</span>
              <span className="font-mono">
                ৳{purchase.dueAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Payment History Log */}
        {purchase.payments && purchase.payments.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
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
                        {new Date(p.paymentDate).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                        {p.paymentMethod}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500">
                        {p.referenceNo || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-500">{p.note || '—'}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-600">
                        ৳{p.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Printable Signature Lines */}
        <div className="hidden print:grid grid-cols-3 gap-8 pt-16 text-center text-xs text-slate-500">
          <div>
            <div className="border-t border-slate-400 pt-2 font-semibold">Prepared By</div>
            <div>Procurement Officer</div>
          </div>
          <div>
            <div className="border-t border-slate-400 pt-2 font-semibold">Verified By</div>
            <div>Warehouse Manager</div>
          </div>
          <div>
            <div className="border-t border-slate-400 pt-2 font-semibold">Approved By</div>
            <div>Finance Director</div>
          </div>
        </div>
      </div>

      {/* Record Payment Modal */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">Record Payment</h3>
                <p className="text-xs text-slate-500">Invoice: {purchase.invoiceNo}</p>
              </div>
              <button
                onClick={() => setIsPaymentModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="p-6 space-y-4">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Invoice:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    ৳{purchase.grandTotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Already Paid:</span>
                  <span className="font-semibold text-emerald-600">
                    ৳{purchase.paidAmount.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between font-bold">
                  <span className="text-slate-700 dark:text-slate-300">Remaining Balance:</span>
                  <span className="text-rose-600">৳{purchase.dueAmount.toLocaleString()}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Payment Amount (৳) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Payment Method *
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer (EFTN/RTGS)</option>
                  <option value="Cheque">Cheque</option>
                  <option value="bKash / Nagad">Mobile Financial Services (bKash/Nagad)</option>
                  <option value="Corporate Card">Corporate Card</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Reference # / Cheque #
                </label>
                <input
                  type="text"
                  placeholder="e.g. CHQ-889911 or TRX-4433"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Payment Remarks
                </label>
                <textarea
                  rows={2}
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRecordingPayment}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
                >
                  {isRecordingPayment ? 'Recording...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl w-full max-w-sm p-6 text-center animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400 mx-auto flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-lg text-slate-900 dark:text-white">Delete Purchase Invoice?</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Are you sure you want to delete invoice {purchase.invoiceNo}? This cannot be undone.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

