import { useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Edit,
  CheckCircle,
  XCircle,
  Building2,
  Calendar,
  Layers,
  FileText,
  User,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  useGetPurchaseRequisitionByIdQuery,
  useApprovePurchaseRequisitionMutation,
  useRejectPurchaseRequisitionMutation,
} from './purchasingApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';

export function PurchaseRequisitionDetailView() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { confirm, prompt } = useConfirm();
  const toast = useToast();

  const { data: req, isLoading, refetch } = useGetPurchaseRequisitionByIdQuery(
    { id: id! },
    { skip: !id }
  );

  const [approveRequisition, { isLoading: isApproving }] = useApprovePurchaseRequisitionMutation();
  const [rejectRequisition, { isLoading: isRejecting }] = useRejectPurchaseRequisitionMutation();

  const handlePrint = () => {
    window.print();
  };

  const handleApprove = async () => {
    if (!id) return;
    const confirmed = await confirm({
      title: 'Approve Requisition?',
      message: 'Are you sure you want to approve this purchase requisition? It will be cleared for quotation and tendering.',
      recordName: req?.requisitionNo,
      type: 'success',
      confirmText: 'Yes, Approve',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await approveRequisition(id).unwrap();
      toast.success('Purchase requisition approved successfully.');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to approve requisition');
    }
  };

  const handleReject = async () => {
    if (!id) return;
    const reason = await prompt({
      title: 'Reject Requisition?',
      message: 'Please provide a justification for rejecting this purchase requisition:',
      recordName: req?.requisitionNo,
      type: 'danger',
      inputPrompt: 'Rejection Reason',
      inputPlaceholder: 'Enter reason for rejection...',
      inputRequired: true,
      confirmText: 'Reject Requisition',
      cancelText: 'Cancel',
    });
    if (reason === null) return;

    try {
      await rejectRequisition({ id, reason }).unwrap();
      toast.success('Purchase requisition rejected.');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to reject requisition');
    }
  };

  if (isLoading) {
    return (
      <div className="p-16 text-center text-slate-500">
        <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm">Loading purchase requisition voucher...</p>
      </div>
    );
  }

  if (!req) {
    return (
      <div className="p-16 text-center">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Requisition Not Found</h3>
        <button
          onClick={() => navigate('/purchasing/requisitions')}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold"
        >
          Back to Requisitions
        </button>
      </div>
    );
  }

  const items = req.items || [];
  const totalQty = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const totalEstimated = req.totalEstimated || items.reduce((sum, item) => sum + (Number(item.totalEstimated) || 0), 0);

  return (
    <div className="space-y-6">
      {/* Top Action Header (hidden in print) */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/purchasing/requisitions')}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Requisition {req.requisitionNo}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  req.status === 'Approved'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400'
                    : req.status === 'Rejected'
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400'
                    : req.status === 'UnderReview'
                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400'
                }`}
              >
                {req.status}
              </span>
              {(req.status === 'Pending' || req.status === 'UnderReview') && (req.totalApprovalSteps || 1) > 1 && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                  Step {req.currentApprovalStep || 1}/{req.totalApprovalSteps} • {req.currentApproverRole || 'Approver'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Created on {new Date(req.createdAt).toLocaleDateString()} by {req.requesterName || 'Admin'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {(req.status === 'Pending' || req.status === 'UnderReview') && (
            <>
              <button
                onClick={handleApprove}
                disabled={isApproving}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs"
              >
                <CheckCircle className="w-4 h-4" /> {(req.totalApprovalSteps || 1) > 1 ? `Approve Step ${req.currentApprovalStep || 1}/${req.totalApprovalSteps}` : 'Approve'}
              </button>
              <button
                onClick={handleReject}
                disabled={isRejecting}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs"
              >
                <XCircle className="w-4 h-4" /> Reject
              </button>
            </>
          )}

          <button
            onClick={() => navigate(`/purchasing/requisitions/${req.id}/edit`)}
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

      {/* Printable Voucher Paper */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 sm:p-12 print:border-none print:shadow-none print:p-0">
        {/* Document Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-slate-200 dark:border-slate-800 pb-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                E
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white uppercase">
                  Enterprise ERP Corporation
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Central Logistics & Supply Chain Division
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 max-w-sm">
              Head Office: Motijheel C/A, Dhaka-1000, Bangladesh<br />
              Email: procurement@enterprise-erp.com | Phone: +880 2 9876543
            </p>
          </div>

          <div className="text-right sm:min-w-[240px]">
            <span className="inline-block px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold uppercase tracking-wider mb-2">
              Purchase Requisition Indent
            </span>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white">
              {req.requisitionNo}
            </h3>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-2 space-y-1">
              <p>Date: <strong className="text-slate-900 dark:text-white">{new Date(req.requisitionDate).toLocaleDateString()}</strong></p>
              {req.requiredDate && (
                <p>Required Date: <strong className="text-slate-900 dark:text-white">{new Date(req.requiredDate).toLocaleDateString()}</strong></p>
              )}
              <p>Priority: <strong className="text-slate-900 dark:text-white">{req.priority}</strong></p>
            </div>
          </div>
        </div>

        {/* Requisition Meta Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 py-6 border-b border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Office / Branch
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {req.branchName || 'Main Office'}
            </p>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
              Ref #: {req.referenceNumber || 'Direct'}
            </p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Requesting Department
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {req.departmentName || 'General Operations'}
            </p>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
              Requester: {req.requesterName || 'Enterprise Admin'}
            </p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Target Warehouse / Site
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {req.warehouseName || 'Central Logistics Depot'}
            </p>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
              Priority: {req.priority || 'Medium'}
            </p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Approval Status
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {req.status}
            </p>
            {req.rejectionReason && (
              <p className="text-rose-500 mt-0.5 font-medium">
                Reason: {req.rejectionReason}
              </p>
            )}
          </div>
        </div>

        {/* Note / Purpose */}
        {req.note && (
          <div className="py-4 border-b border-slate-200 dark:border-slate-800 text-xs">
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Operational Justification & Purpose
            </span>
            <p className="text-slate-700 dark:text-slate-300 italic bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl">
              &quot;{req.note}&quot;
            </p>
          </div>
        )}

        {/* Items Table */}
        <div className="py-6 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4">Item & Specification</th>
                <th className="py-3 px-4 w-28 text-center">Unit</th>
                <th className="py-3 px-4 w-28 text-center">Quantity</th>
                <th className="py-3 px-4 w-36 text-right">Est. Unit Price</th>
                <th className="py-3 px-4 w-40 text-right">Est. Total Amount</th>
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
                    {line.note && (
                      <p className="text-[11px] text-slate-500 italic mt-0.5">
                        Note: {line.note}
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
                    ৳{Number(line.estimatedPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white">
                    ৳{Number(line.totalEstimated || line.quantity * line.estimatedPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Voucher Grand Summary */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-t-2 border-slate-300 dark:border-slate-700 pt-6">
          <div className="text-xs text-slate-500 max-w-sm space-y-1">
            <p>• Estimated amounts are indicative for budget reservation and purchase order authority.</p>
            <p>• Official purchase orders will follow supplier quotation evaluation and tender bids.</p>
          </div>

          <div className="w-full sm:w-80 space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Total Items:</span>
              <span className="font-semibold text-slate-900 dark:text-white">{items.length} line item(s)</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Total Demand Quantity:</span>
              <span className="font-semibold text-slate-900 dark:text-white">{totalQty} units</span>
            </div>
            <div className="flex justify-between py-2 border-t-2 border-slate-300 dark:border-slate-700 text-sm">
              <span className="font-bold text-slate-900 dark:text-white uppercase">Total Estimated Cost:</span>
              <span className="font-black text-emerald-600 dark:text-emerald-400 text-lg">
                ৳{Number(totalEstimated).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Approval Signatures Section */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-16 mt-8 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div className="text-center">
            <div className="border-b border-slate-400 w-3/4 mx-auto mb-2"></div>
            <p className="font-bold text-slate-900 dark:text-white">Prepared By</p>
            <p className="text-slate-400">{req.requesterName || 'Department Officer'}</p>
          </div>

          <div className="text-center">
            <div className="border-b border-slate-400 w-3/4 mx-auto mb-2"></div>
            <p className="font-bold text-slate-900 dark:text-white">Department Head Verified</p>
            <p className="text-slate-400">Head of {req.departmentName || 'Operations'}</p>
          </div>

          <div className="text-center">
            <div className="border-b border-slate-400 w-3/4 mx-auto mb-2"></div>
            <p className="font-bold text-slate-900 dark:text-white">Approved Authority</p>
            <p className="text-slate-400">Chief Procurement Officer / Finance</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PurchaseRequisitionDetailView;

