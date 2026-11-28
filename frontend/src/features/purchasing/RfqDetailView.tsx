import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  FileSpreadsheet,
  Building2,
  Calendar,
  Layers,
  FileText,
  Clock,
  Truck,
  CheckCircle,
  XCircle,
  Plus,
  Send,
  Users,
  Award,
} from 'lucide-react';
import {
  useGetRfqByIdQuery,
  useApproveRfqMutation,
  useRejectRfqMutation,
  useCloseRfqMutation,
} from './purchasingApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';

export function RfqDetailView() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { confirm } = useConfirm();
  const toast = useToast();

  const { data: rfq, isLoading, refetch } = useGetRfqByIdQuery(id!, { skip: !id });
  const [approveRfq, { isLoading: isApproving }] = useApproveRfqMutation();
  const [rejectRfq, { isLoading: isRejecting }] = useRejectRfqMutation();
  const [closeRfq, { isLoading: isClosing }] = useCloseRfqMutation();

  const handlePrint = () => {
    window.print();
  };

  const handleApprove = async () => {
    if (!id) return;
    const isMultiStep = (rfq?.totalApprovalSteps || 1) > 1;
    const stepLabel = isMultiStep
      ? `Step ${rfq?.currentApprovalStep || 1}/${rfq?.totalApprovalSteps} (${rfq?.currentApproverRole || 'Approver'})`
      : 'Approve & Release RFQ';
    const confirmed = await confirm({
      title: `Approve ${stepLabel}?`,
      message: isMultiStep && (rfq?.currentApprovalStep || 1) < (rfq?.totalApprovalSteps || 1)
        ? 'Approve this layer and forward the RFQ tender to the next approver?'
        : 'Approve and release this RFQ tender for supplier bids? Invited vendors will be notified.',
      recordName: rfq?.rfqCode,
      type: 'info',
      confirmText: 'Yes, Approve',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      const res = await approveRfq(id).unwrap();
      toast.success(res?.message || 'RFQ approval processed.');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to approve RFQ');
    }
  };

  const handleReject = async () => {
    if (!id) return;
    const confirmed = await confirm({
      title: 'Reject RFQ Tender?',
      message: 'Reject this RFQ tender? It will be marked as Rejected.',
      recordName: rfq?.rfqCode,
      type: 'danger',
      confirmText: 'Yes, Reject',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await rejectRfq({ id, reason: 'Rejected during multi-layer review' }).unwrap();
      toast.success('RFQ tender rejected.');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to reject RFQ');
    }
  };

  const handleClose = async () => {
    if (!id) return;
    const confirmed = await confirm({
      title: 'Close RFQ Tender?',
      message: 'Close this RFQ tender for further bid submissions? No further supplier quotations can be submitted.',
      recordName: rfq?.rfqCode,
      type: 'warning',
      confirmText: 'Yes, Close Tender',
      cancelText: 'Keep Open',
    });
    if (!confirmed) return;

    try {
      await closeRfq(id).unwrap();
      toast.success('RFQ tender closed successfully.');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to close RFQ');
    }
  };

  if (isLoading) {
    return (
      <div className="p-16 text-center text-slate-500">
        <div className="inline-block w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm">Loading RFQ tender voucher...</p>
      </div>
    );
  }

  if (!rfq) {
    return (
      <div className="p-16 text-center">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">RFQ Tender Not Found</h3>
        <button
          onClick={() => navigate('/purchasing/rfqs')}
          className="mt-4 px-4 py-2 bg-purple-600 text-white rounded-xl text-sm font-semibold shadow-xs"
        >
          Back to RFQs
        </button>
      </div>
    );
  }

  const items = rfq.items || [];
  const suppliers = rfq.suppliers || [];

  return (
    <div className="space-y-6">
      {/* Top Action Header (hidden in print) - matching SupplierQuotationDetailView */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/purchasing/rfqs')}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                RFQ {rfq.rfqCode}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  rfq.status === 'Approved' || rfq.status === 'Published'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400'
                    : rfq.status === 'UnderReview'
                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400'
                    : rfq.status === 'Rejected'
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400'
                    : rfq.status === 'Closed'
                    ? 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400'
                }`}
              >
                {rfq.status || 'Pending'}
              </span>
              {(rfq.status === 'Pending' || rfq.status === 'UnderReview' || rfq.status === 'Draft') && (rfq.totalApprovalSteps || 1) > 1 && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                  Step {rfq.currentApprovalStep || 1}/{rfq.totalApprovalSteps} • {rfq.currentApproverRole || 'Approver'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Office: <strong className="text-slate-900 dark:text-white">{rfq.office}</strong> | Deadline:{' '}
              {rfq.expectedDate ? new Date(rfq.expectedDate).toLocaleDateString() : 'Open Submission'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => navigate(`/purchasing/quotations/create?rfqId=${rfq.id}`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" /> Log Supplier Bid
          </button>

          <button
            onClick={() => navigate(`/purchasing/advance-comparative-statement/${rfq.id}`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs"
          >
            <Award className="w-4 h-4" /> View ACS Statement
          </button>

          {(rfq.status === 'Draft' || rfq.status === 'Pending' || rfq.status === 'UnderReview') && (
            <>
              <button
                onClick={handleApprove}
                disabled={isApproving}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs disabled:opacity-50"
              >
                <Send className="w-4 h-4" /> {(rfq.totalApprovalSteps || 1) > 1 ? `Approve Step ${rfq.currentApprovalStep || 1}/${rfq.totalApprovalSteps}` : 'Approve & Release'}
              </button>
              <button
                onClick={handleReject}
                disabled={isRejecting}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" /> Reject
              </button>
            </>
          )}

          {(rfq.status === 'Published' || rfq.status === 'Approved') && (
            <button
              onClick={handleClose}
              disabled={isClosing}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <XCircle className="w-4 h-4 text-rose-600" /> Close Tender
            </button>
          )}

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs"
          >
            <Printer className="w-4 h-4" /> Print Tender
          </button>
        </div>
      </div>

      {/* Printable RFQ Sheet */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 sm:p-12 print:border-none print:shadow-none print:p-0 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-slate-200 dark:border-slate-800 pb-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                RFQ
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white uppercase">
                  ENTERPRISE PROCUREMENT TENDER
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Request for Quotation & Commercial Bid Invitation
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 max-w-sm">
              Issuing Unit: {rfq.office || 'Corporate Headquarters'}<br />
              Email: tenders@enterprise-erp.com | Hotline: +880 2 9882233
            </p>
          </div>

          <div className="text-right sm:min-w-[240px]">
            <span className="inline-block px-3 py-1 bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 rounded-lg text-xs font-bold uppercase tracking-wider mb-2">
              Request for Quotation
            </span>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {rfq.rfqCode}
            </h3>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-2 space-y-1">
              <p>Issue Date: <strong className="text-slate-900 dark:text-white">{new Date(rfq.rfqDate || rfq.createdAt).toLocaleDateString()}</strong></p>
              <p>Submission Deadline: <strong className="text-slate-900 dark:text-white">{rfq.expectedDate ? new Date(rfq.expectedDate).toLocaleDateString() : 'Open'}</strong></p>
              <p>Procurement Type: <strong className="text-slate-900 dark:text-white uppercase">{rfq.itemType}</strong></p>
            </div>
          </div>
        </div>

        {/* Commercial Specifications Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 py-6 border-b border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Issuing Office
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {rfq.office}
            </p>
            <p className="text-slate-500 mt-0.5">Originating Procurement Unit</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Tender Method
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {rfq.rfqType || 'Direct Commercial'}
            </p>
            <p className="text-slate-500 mt-0.5">Competitive Bidding Protocol</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Required Delivery Date
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {rfq.expectedDate ? new Date(rfq.expectedDate).toLocaleDateString() : 'As per quotation'}
            </p>
            <p className="text-slate-500 mt-0.5">Target fulfillment timeframe</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Invited Suppliers
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {suppliers.length} Certified Vendors
            </p>
            <p className="text-slate-500 mt-0.5">Shortlisted bidders</p>
          </div>
        </div>

        {/* Required Items & Technical Specifications */}
        <div className="py-6 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Bill of Quantities & Technical Specifications ({items.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                  <th className="py-3 px-4 w-12 text-center">#</th>
                  <th className="py-3 px-4">Required Item & Scope</th>
                  <th className="py-3 px-4 w-32">Brand / Model</th>
                  <th className="py-3 px-4 w-28 text-center">Unit</th>
                  <th className="py-3 px-4 w-32 text-center">Demand Qty</th>
                  <th className="py-3 px-4">Technical Specification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 px-4 text-center text-slate-500 dark:text-slate-400">
                      No items attached to this RFQ tender.
                    </td>
                  </tr>
                ) : (
                  items.map((line, idx) => (
                  <tr key={line.id || idx}>
                    <td className="py-3 px-4 text-center text-slate-400 font-semibold">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900 dark:text-white text-sm">
                        {line.productName}
                      </p>
                      {line.variantName && (
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-[11px] font-semibold">
                          Variant: {line.variantName}
                        </span>
                      )}
                      {line.description && (
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {line.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                      {line.brand || 'OEM Standard'}
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-slate-700 dark:text-slate-300">
                      {line.uom || 'Pcs'}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-slate-900 dark:text-white">
                      {Number(line.quantity).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 italic">
                      {line.specification || 'As per tender requirements'}
                    </td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Invited Suppliers Table */}
        {suppliers.length > 0 && (
          <div className="py-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Invited Bidder Roster ({suppliers.length})
            </h3>
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-3 py-2.5 w-12 text-center">#</th>
                    <th className="px-3 py-2.5">Supplier Name</th>
                    <th className="px-3 py-2.5">Contact Email</th>
                    <th className="px-3 py-2.5">Mobile #</th>
                    <th className="px-3 py-2.5 text-center">Invitation Date</th>
                    <th className="px-3 py-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {suppliers.map((s, idx) => (
                    <tr key={s.id || idx}>
                      <td className="px-3 py-2.5 text-center text-slate-400">{idx + 1}</td>
                      <td className="px-3 py-2.5 font-bold text-slate-900 dark:text-white">{s.supplierName}</td>
                      <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">{s.email || 'tender@supplier.com'}</td>
                      <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">{s.phone || '+880 1700 000000'}</td>
                      <td className="px-3 py-2.5 text-center text-slate-500">{new Date((s as any).invitationDate || rfq.createdAt).toLocaleDateString()}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold border ${
                            s.responseStatus === 'Quoted'
                              ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                          }`}
                        >
                          {s.responseStatus || 'Invited'}
                        </span>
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
            <p className="font-bold text-slate-900 dark:text-white">Procurement Committee Chairman</p>
            <p className="text-slate-400">Enterprise Tender Board</p>
          </div>

          <div className="text-center">
            <div className="border-b border-slate-400 w-3/4 mx-auto mb-2"></div>
            <p className="font-bold text-slate-900 dark:text-white">Commercial Audit & Compliance</p>
            <p className="text-slate-400">Internal Audit Directorate</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RfqDetailView;
