import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Edit,
  Award,
  XCircle,
  Building2,
  Calendar,
  Layers,
  FileSpreadsheet,
  Clock,
  Truck,
  CreditCard,
  MapPin,
  CheckCircle,
} from 'lucide-react';
import {
  useGetSupplierQuotationByIdQuery,
  useSelectSupplierQuotationMutation,
  useRejectSupplierQuotationMutation,
} from './purchasingApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';

export function SupplierQuotationDetailView() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { confirm } = useConfirm();
  const toast = useToast();

  const { data: q, isLoading, refetch } = useGetSupplierQuotationByIdQuery(
    { id: id! },
    { skip: !id }
  );

  const [selectQuotation, { isLoading: isSelecting }] = useSelectSupplierQuotationMutation();
  const [rejectQuotation, { isLoading: isRejecting }] = useRejectSupplierQuotationMutation();

  const handlePrint = () => {
    window.print();
  };

  const handleSelect = async () => {
    if (!id) return;
    const confirmed = await confirm({
      title: 'Award Procurement Tender?',
      message: 'Award procurement tender and mark this supplier quotation as Selected?',
      recordName: q?.quotationNo,
      type: 'success',
      confirmText: 'Award Tender',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await selectQuotation(id).unwrap();
      toast.success('Quotation selected and awarded successfully.');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to select quotation');
    }
  };

  const handleReject = async () => {
    if (!id) return;
    const confirmed = await confirm({
      title: 'Reject Supplier Quotation?',
      message: 'Mark this quotation as Rejected? The vendor will be notified that their bid was not selected.',
      recordName: q?.quotationNo,
      type: 'danger',
      confirmText: 'Reject Quotation',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await rejectQuotation(id).unwrap();
      toast.success('Quotation marked as Rejected.');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to reject quotation');
    }
  };

  if (isLoading) {
    return (
      <div className="p-16 text-center text-slate-500">
        <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm">Loading supplier quotation voucher...</p>
      </div>
    );
  }

  if (!q) {
    return (
      <div className="p-16 text-center">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Quotation Not Found</h3>
        <button
          onClick={() => navigate('/purchasing/quotations')}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold"
        >
          Back to Quotations
        </button>
      </div>
    );
  }

  const items = q.items || [];
  const totalQty = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

  return (
    <div className="space-y-6">
      {/* Top Action Header (hidden in print) */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/purchasing/quotations')}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Quotation {q.quotationNo}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  q.status === 'Selected'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400'
                    : q.status === 'Rejected'
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400'
                }`}
              >
                {q.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Submitted by <strong className="text-slate-900 dark:text-white">{q.supplierName}</strong> on{' '}
              {new Date(q.quotationDate).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {q.status !== 'Selected' && (
            <button
              onClick={handleSelect}
              disabled={isSelecting}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs"
            >
              <Award className="w-4 h-4" /> Award / Select Bid
            </button>
          )}

          {q.status !== 'Rejected' && (
            <button
              onClick={handleReject}
              disabled={isRejecting}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs"
            >
              <XCircle className="w-4 h-4" /> Reject
            </button>
          )}

          <button
            onClick={() => navigate(`/purchasing/quotations/${q.id}/edit`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Edit className="w-4 h-4" /> Edit
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs"
          >
            <Printer className="w-4 h-4" /> Print Voucher
          </button>
        </div>
      </div>

      {/* Printable Quotation Sheet */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 sm:p-12 print:border-none print:shadow-none print:p-0">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-slate-200 dark:border-slate-800 pb-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                Q
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white uppercase">
                  {q.supplierName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Authorized Vendor & Industrial Supplier Bid
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 max-w-sm">
              Address: {q.supplierAddress || 'Corporate Vendor Headquarters'}<br />
              Email: {q.supplierEmail || 'sales@supplier.com'} | Phone: {q.supplierPhone || '+880 1700 000000'}
            </p>
          </div>

          <div className="text-right sm:min-w-[240px]">
            <span className="inline-block px-3 py-1 bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 rounded-lg text-xs font-bold uppercase tracking-wider mb-2">
              Supplier Quotation Voucher
            </span>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white">
              {q.quotationNo}
            </h3>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-2 space-y-1">
              <p>Quotation Date: <strong className="text-slate-900 dark:text-white">{new Date(q.quotationDate).toLocaleDateString()}</strong></p>
              {q.validUntil && (
                <p>Valid Until: <strong className="text-slate-900 dark:text-white">{new Date(q.validUntil).toLocaleDateString()}</strong></p>
              )}
              {q.rfqCode && (
                <p>RFQ Ref: <strong className="text-purple-700 dark:text-purple-300">{q.rfqCode}</strong></p>
              )}
              <p>PR Ref: <strong className="text-slate-900 dark:text-white">{q.requisitionNo || 'Direct RFQ'}</strong></p>
              <p>Currency: <strong className="text-slate-900 dark:text-white">{q.currency || 'BDT'}</strong></p>
            </div>
          </div>
        </div>

        {/* Commercial Specifications Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 py-6 border-b border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Lead Time
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {q.leadTimeDays || 7} Days
            </p>
            <p className="text-slate-500 mt-0.5">Prompt Delivery</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Payment Terms
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {q.paymentTerms || 'Standard Terms'}
            </p>
            <p className="text-slate-500 mt-0.5">Commercial invoice</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Delivery Terms
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {q.deliveryTerms || 'FOB Factory'}
            </p>
            <p className="text-slate-500 mt-0.5">Incoterms standard</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Delivery Location
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm truncate">
              {q.deliveryLocation || 'Central Depot'}
            </p>
            <p className="text-slate-500 mt-0.5">Specified consignee</p>
          </div>
        </div>

        {/* Supplier Notes */}
        {q.supplierNotes && (
          <div className="py-4 border-b border-slate-200 dark:border-slate-800 text-xs">
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Vendor Special Commercial Clauses
            </span>
            <p className="text-slate-700 dark:text-slate-300 italic bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl">
              &quot;{q.supplierNotes}&quot;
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
                <th className="py-3 px-4 w-24 text-center">Unit</th>
                <th className="py-3 px-4 w-24 text-center">Qty</th>
                <th className="py-3 px-4 w-32 text-right">Unit Price</th>
                <th className="py-3 px-4 w-28 text-right">Tax</th>
                <th className="py-3 px-4 w-28 text-right">Discount</th>
                <th className="py-3 px-4 w-36 text-right">Total Price</th>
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
                    {line.variantName && (
                      <span className="inline-block mt-0.5 mr-2 px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[11px] font-semibold">
                        Variant: {line.variantName}
                      </span>
                    )}
                    {line.sku && (
                      <span className="text-[11px] text-slate-400 font-mono">
                        SKU: {line.sku}
                      </span>
                    )}
                    {line.remarks && (
                      <p className="text-[11px] text-slate-500 italic mt-0.5">
                        Remarks: {line.remarks}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center font-medium text-slate-700 dark:text-slate-300">
                    {line.unitName || 'Pcs'}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-slate-900 dark:text-white">
                    {Number(line.quantity).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-medium text-slate-700 dark:text-slate-300">
                    ৳{Number(line.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-500">
                    ৳{Number(line.taxAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    {line.taxRate > 0 && <span className="block text-[10px]">({line.taxRate}%)</span>}
                  </td>
                  <td className="py-3 px-4 text-right text-rose-500">
                    ৳{Number(line.discountAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    {line.discountRate > 0 && <span className="block text-[10px]">({line.discountRate}%)</span>}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white">
                    ৳{Number(line.totalPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Financial Breakdown */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-t-2 border-slate-300 dark:border-slate-700 pt-6">
          <div className="text-xs text-slate-500 max-w-sm space-y-1">
            <p>• Prices include standard export-grade packaging and freight as indicated.</p>
            <p>• Bid valid until expiry date or contract award issuance.</p>
          </div>

          <div className="w-full sm:w-80 space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Items Subtotal:</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                ৳{Number(q.subTotal || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Shipping & Freight:</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                ৳{(Number(q.shippingCharges || 0) + Number(q.freightCharges || 0)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">VAT / Tax Surcharges:</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                ৳{(Number(q.vatAmount || 0) + Number(q.otherCharges || 0)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-2 border-t-2 border-slate-300 dark:border-slate-700 text-sm">
              <span className="font-bold text-slate-900 dark:text-white uppercase">Grand Total Bid:</span>
              <span className="font-black text-emerald-600 dark:text-emerald-400 text-xl">
                ৳{Number(q.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Bid Acceptance Signatures */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-12 pt-16 mt-8 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div className="text-center">
            <div className="border-b border-slate-400 w-3/4 mx-auto mb-2"></div>
            <p className="font-bold text-slate-900 dark:text-white">Vendor Authorized Signatory</p>
            <p className="text-slate-400">{q.supplierName}</p>
          </div>

          <div className="text-center">
            <div className="border-b border-slate-400 w-3/4 mx-auto mb-2"></div>
            <p className="font-bold text-slate-900 dark:text-white">Procurement Committee Award</p>
            <p className="text-slate-400">Enterprise Procurement Director</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SupplierQuotationDetailView;

