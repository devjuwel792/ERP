import { useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Edit,
  Send,
  CheckCircle2,
  ArrowRight,
  Building2,
  Calendar,
  FileSpreadsheet,
  CreditCard,
  Truck,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  useGetQuotationByIdQuery,
  useUpdateQuotationMutation,
  useApproveQuotationMutation,
  useDeleteQuotationMutation,
  useHardDeleteQuotationMutation,
  useCreateSalesOrderMutation,
} from './salesApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { useModulePermission } from '../security/useModulePermission';

export function SalesQuotationDetailView() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { confirm } = useConfirm();
  const toast = useToast();
  const perms = useModulePermission('Sales.Quotations');

  const { data, isLoading, refetch } = useGetQuotationByIdQuery(id || '', { skip: !id });
  const [updateQuotation] = useUpdateQuotationMutation();
  const [approveQuotation] = useApproveQuotationMutation();
  const [deleteQuotation] = useDeleteQuotationMutation();
  const [hardDeleteQuotation] = useHardDeleteQuotationMutation();
  const [createSalesOrder, { isLoading: isConverting }] = useCreateSalesOrderMutation();

  useEffect(() => {
    if (searchParams.get('print') === '1' && data?.quotation) {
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

  const q = data?.quotation;
  const items = data?.items || [];

  if (!q) {
    return (
      <div className="p-16 text-center space-y-3">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Sales Quotation Not Found</h3>
        <button
          onClick={() => navigate('/quotations')}
          className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold"
        >
          Back to Quotations
        </button>
      </div>
    );
  }

  const handleStatusChange = async (newStatus: string, label: string) => {
    const ok = await confirm({
      title: `${label}?`,
      message: `Mark quotation ${q.quotationNumber} as ${newStatus}?`,
      confirmText: label,
    });
    if (!ok) return;
    try {
      await updateQuotation({
        id: q.id,
        body: {
          quotationNumber: q.quotationNumber,
          customerName: q.customerName,
          validUntil: q.validUntil,
          totalAmount: Number(q.totalAmount) || 0,
          status: newStatus,
        },
      }).unwrap();
      toast.success(`Quotation marked as ${newStatus}.`);
      refetch();
    } catch {
      toast.error('Failed to update quotation status.');
    }
  };

  const handleConvertToSo = async () => {
    const ok = await confirm({
      title: 'Convert to Sales Order',
      message: `Create a live Sales Order from quotation ${q.quotationNumber}?`,
      confirmText: 'Convert to SO',
    });
    if (!ok) return;
    try {
      await createSalesOrder({
        tenantId: '00000000-0000-0000-0000-000000000001',
        companyId: '11111111-1111-1111-1111-111111111111',
        orderNumber: `SO-QT-${Date.now().toString().slice(-5)}`,
        orderDate: new Date().toISOString().split('T')[0],
        customerId: q.customerId || '00000000-0000-0000-0000-000000000001',
        totalAmount: Number(q.totalAmount) || 0,
      }).unwrap();
      await updateQuotation({
        id: q.id,
        body: {
          quotationNumber: q.quotationNumber,
          customerName: q.customerName,
          validUntil: q.validUntil,
          totalAmount: Number(q.totalAmount) || 0,
          status: 'ConvertedToSO',
        },
      }).unwrap();
      toast.success('Converted to Sales Order successfully.');
      navigate('/sales/orders');
    } catch {
      toast.error('Failed to convert quotation.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="print:hidden bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/quotations')}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-blue-600" />
              {q.quotationNumber}
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                {q.status}
              </span>
            </h1>
            <p className="text-xs text-slate-500">Customer: {q.customerName}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {perms.canUpdate && (
            <button
              onClick={() => navigate(`/quotations/${q.id}/edit`)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Edit className="w-3.5 h-3.5" /> Edit
            </button>
          )}
          {perms.canUpdate && q.status === 'Draft' && (
            <button
              onClick={() => handleStatusChange('Sent', 'Send Quotation')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-semibold"
            >
              <Send className="w-3.5 h-3.5" /> Send
            </button>
          )}
          {perms.canApprove && (q.status === 'Draft' || q.status === 'Sent') && (
            <button
              onClick={async () => {
                const ok = await confirm({
                  title: 'Approve Quotation',
                  message: `Approve quotation ${q.quotationNumber}?`,
                  confirmText: 'Approve',
                });
                if (!ok) return;
                await approveQuotation(q.id).unwrap();
                toast.success('Quotation approved.');
                refetch();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
            </button>
          )}
          {perms.canCreate && q.status !== 'ConvertedToSO' && (
            <button
              disabled={isConverting}
              onClick={handleConvertToSo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-semibold"
            >
              <ArrowRight className="w-3.5 h-3.5" /> Convert to SO
            </button>
          )}
          {perms.canDelete && (
            <button
              onClick={async () => {
                const ok = await confirm({
                  title: 'Soft Delete Quotation',
                  message: `Move quotation ${q.quotationNumber} to trash?`,
                  confirmText: 'Soft Delete',
                });
                if (!ok) return;
                await deleteQuotation(q.id).unwrap();
                toast.success('Quotation soft-deleted.');
                navigate('/quotations');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-rose-200 text-rose-600 rounded-xl font-semibold hover:bg-rose-50"
            >
              <Trash2 className="w-3.5 h-3.5" /> Soft Delete
            </button>
          )}
          {perms.canHardDelete && (
            <button
              onClick={async () => {
                const ok = await confirm({
                  title: 'Permanent Hard Delete?',
                  message: `Permanently purge quotation ${q.quotationNumber} from PostgreSQL? This cannot be undone.`,
                  confirmText: 'Purge Permanently',
                });
                if (!ok) return;
                await hardDeleteQuotation(q.id).unwrap();
                toast.success('Quotation permanently purged.');
                navigate('/quotations');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" /> Hard Delete
            </button>
          )}
          {perms.canPrint && (
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 dark:bg-slate-700 text-white rounded-xl font-semibold"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          )}
        </div>
      </div>

      {/* Printable Voucher */}
      <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 shadow-xs">
        <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">SALES QUOTATION</h2>
            <p className="text-xs text-slate-500 mt-1">Quotation #: <strong className="font-mono text-slate-800 dark:text-slate-200">{q.quotationNumber}</strong></p>
            {q.referenceNo && <p className="text-xs text-slate-500">Reference: {q.referenceNo}</p>}
          </div>
          <div className="text-xs sm:text-right space-y-1 text-slate-600 dark:text-slate-300">
            <div className="flex sm:justify-end items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-500" /> Date: <strong>{q.quotationDate || '-'}</strong>
            </div>
            <div className="flex sm:justify-end items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-500" /> Valid Until: <strong>{q.validUntil || '-'}</strong>
            </div>
            {q.branchName && (
              <div className="flex sm:justify-end items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-400" /> Office: <strong>{q.branchName}</strong>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Quoted To</div>
            <div className="font-bold text-sm text-slate-900 dark:text-white">{q.customerName}</div>
            {q.salesPerson && <div className="text-slate-500 mt-1">Sales Rep: {q.salesPerson}</div>}
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <div className="text-[10px] font-bold uppercase text-slate-400 mb-1 flex items-center gap-1">
              <CreditCard className="w-3 h-3" /> Payment Terms
            </div>
            <div className="font-semibold text-slate-800 dark:text-slate-200">{q.paymentTerms || 'Standard'}</div>
            <div className="text-slate-500 mt-1">Currency: {q.currency || 'BDT'}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <div className="text-[10px] font-bold uppercase text-slate-400 mb-1 flex items-center gap-1">
              <Truck className="w-3 h-3" /> Delivery Terms
            </div>
            <div className="font-semibold text-slate-800 dark:text-slate-200">{q.deliveryTerms || 'Ex-Warehouse'}</div>
            <div className="text-slate-500 mt-1">Lead Time: {q.deliveryDays || 0} day(s)</div>
          </div>
        </div>

        {/* Items */}
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-3 py-2.5">#</th>
                <th className="px-3 py-2.5">Product &amp; Variant</th>
                <th className="px-3 py-2.5">Unit</th>
                <th className="px-3 py-2.5 text-right">Qty</th>
                <th className="px-3 py-2.5 text-right">Unit Price</th>
                <th className="px-3 py-2.5 text-right">Discount</th>
                <th className="px-3 py-2.5 text-right">Tax</th>
                <th className="px-3 py-2.5 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-400">
                    No line items recorded for this quotation.
                  </td>
                </tr>
              ) : (
                items.map((it: any, idx: number) => (
                  <tr key={it.id || idx}>
                    <td className="px-3 py-2.5 font-mono text-slate-400">{idx + 1}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900 dark:text-white">{it.productName}</div>
                      {it.variantName && <div className="text-[11px] text-slate-500">{it.variantName}</div>}
                    </td>
                    <td className="px-3 py-2.5">{it.unitName || 'Pcs'}</td>
                    <td className="px-3 py-2.5 text-right font-mono">{Number(it.quantity).toLocaleString()}</td>
                    <td className="px-3 py-2.5 text-right font-mono">{Number(it.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-rose-600">{Number(it.discountAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-emerald-600">{Number(it.taxAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold">{Number(it.totalPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Totals & Terms */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="text-xs space-y-2">
            {q.termsAndConditions && (
              <div>
                <div className="font-bold text-slate-700 dark:text-slate-300 mb-1">Terms &amp; Conditions</div>
                <p className="text-slate-500 whitespace-pre-line">{q.termsAndConditions}</p>
              </div>
            )}
            {q.notes && (
              <div>
                <div className="font-bold text-slate-700 dark:text-slate-300 mb-1">Notes</div>
                <p className="text-slate-500">{q.notes}</p>
              </div>
            )}
          </div>
          <div className="space-y-1.5 text-xs bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal:</span>
              <span className="font-mono">{Number(q.subTotal || q.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Discount:</span>
              <span className="font-mono text-rose-600">-{Number(q.totalDiscount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tax:</span>
              <span className="font-mono text-emerald-600">+{Number(q.totalTax || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Shipping:</span>
              <span className="font-mono">{Number(q.shippingCost || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-sm font-bold border-t border-slate-200 dark:border-slate-700 pt-2">
              <span>Grand Total:</span>
              <span className="font-mono text-blue-600">{q.currency || 'BDT'} {Number(q.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
