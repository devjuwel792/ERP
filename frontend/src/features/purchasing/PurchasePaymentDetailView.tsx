import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  CreditCard,
  Building2,
  Calendar,
  FileText,
  DollarSign,
  CheckCircle,
  Truck,
  Hash,
} from 'lucide-react';
import {
  useGetPurchasePaymentByIdQuery,
  useGetPurchasePaymentsQuery,
} from './purchasingApi';

export function PurchasePaymentDetailView() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const { data: voucherSingle, isLoading } = useGetPurchasePaymentByIdQuery(id!, { skip: !id });
  const { data: paymentsData } = useGetPurchasePaymentsQuery({});

  const listVoucher = paymentsData?.items?.find((p) => p.id === id);
  const voucher = voucherSingle || listVoucher;

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="p-16 text-center text-slate-500">
        <div className="inline-block w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm">Loading payment money receipt voucher...</p>
      </div>
    );
  }

  if (!voucher) {
    return (
      <div className="p-16 text-center">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Payment Voucher Not Found</h3>
        <button
          onClick={() => navigate('/purchasing/payments')}
          className="mt-4 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-semibold shadow-xs"
        >
          Back to Payments
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Action Header (hidden in print) - matching SupplierQuotationDetailView */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/purchasing/payments')}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Payment Voucher
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
                Disbursed
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Paid to <strong className="text-slate-900 dark:text-white">{voucher.supplierName}</strong> on{' '}
              {new Date(voucher.paymentDate).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {voucher.purchaseId && (
            <button
              onClick={() => navigate(`/purchasing/purchases/${voucher.purchaseId}`)}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <FileText className="w-4 h-4 text-blue-600" /> View Invoice {voucher.invoiceNo}
            </button>
          )}

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs"
          >
            <Printer className="w-4 h-4" /> Print Money Receipt
          </button>
        </div>
      </div>

      {/* Printable Payment Voucher Sheet */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 sm:p-12 print:border-none print:shadow-none print:p-0 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-slate-200 dark:border-slate-800 pb-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                PAY
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white uppercase">
                  ENTERPRISE TREASURY & ACCOUNTS
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Official Vendor Disbursement & Settlement Receipt
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 max-w-sm">
              Head Office Treasury: Motijheel C/A, Dhaka-1000<br />
              Email: accounts@enterprise-erp.com | Phone: +880 2 9882233
            </p>
          </div>

          <div className="text-right sm:min-w-[240px]">
            <span className="inline-block px-3 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-lg text-xs font-bold uppercase tracking-wider mb-2">
              Payment Money Receipt
            </span>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              VOUCHER #{voucher.id.slice(0, 8).toUpperCase()}
            </h3>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-2 space-y-1">
              <p>Disbursement Date: <strong className="text-slate-900 dark:text-white">{new Date(voucher.paymentDate).toLocaleDateString()}</strong></p>
              <p>Method: <strong className="text-slate-900 dark:text-white uppercase">{voucher.paymentMethod}</strong></p>
              <p>Ref: <strong className="text-slate-900 dark:text-white">{voucher.referenceNo || 'Direct Payment'}</strong></p>
            </div>
          </div>
        </div>

        {/* Commercial Specifications Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 py-6 border-b border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Beneficiary Supplier
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm">
              {voucher.supplierName}
            </p>
            <p className="text-slate-500 mt-0.5">Corporate Payee</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Payment Instrument
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm capitalize">
              {voucher.paymentMethod}
            </p>
            <p className="text-slate-500 mt-0.5">Settlement Gateway</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Transaction / Reference #
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm font-mono">
              {voucher.referenceNo || 'TRX-DEFAULT'}
            </p>
            <p className="text-slate-500 mt-0.5">Bank / Cheque Track</p>
          </div>

          <div>
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Linked Purchase Bill
            </span>
            <p className="font-bold text-slate-900 dark:text-white text-sm font-mono">
              {voucher.invoiceNo || 'General Supplier Advance'}
            </p>
            <p className="text-slate-500 mt-0.5">Settlement Target</p>
          </div>
        </div>

        {/* Notes & Audit Instructions */}
        {voucher.note && (
          <div className="py-4 border-b border-slate-200 dark:border-slate-800 text-xs">
            <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Payment Narrative / Audit Note
            </span>
            <p className="text-slate-700 dark:text-slate-300 italic bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl">
              &quot;{voucher.note}&quot;
            </p>
          </div>
        )}

        {/* Financial Settlement Breakdown */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-slate-200 dark:border-slate-800 pb-8">
          <div className="text-xs text-slate-500 max-w-sm space-y-1">
            <p>• Official voucher generated from Enterprise ERP Treasury ledger.</p>
            <p>• Retain this disbursement receipt for reconciliation and tax filing.</p>
          </div>

          <div className="w-full sm:w-96 space-y-2 text-xs">
            {voucher.invoiceGrandTotal !== undefined && (
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Invoice Total Amount:</span>
                <span className="font-semibold text-slate-900 dark:text-white font-mono">
                  ৳{Number(voucher.invoiceGrandTotal || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            )}
            <div className="flex justify-between py-2 border-t-2 border-slate-300 dark:border-slate-700 text-sm">
              <span className="font-bold text-slate-900 dark:text-white uppercase">Amount Disbursed:</span>
              <span className="font-black text-emerald-600 dark:text-emerald-400 text-2xl font-mono">
                ৳{Number(voucher.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            {voucher.invoiceDueAmount !== undefined && (
              <div className="flex justify-between py-1 text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-1">
                <span>Remaining Due on Invoice:</span>
                <span className="font-mono font-semibold text-rose-600">
                  ৳{Number(voucher.invoiceDueAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Acceptance Signatures */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-12 pt-16 mt-8 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div className="text-center">
            <div className="border-b border-slate-400 w-3/4 mx-auto mb-2"></div>
            <p className="font-bold text-slate-900 dark:text-white">Authorized Treasury Officer</p>
            <p className="text-slate-400">Enterprise Accounts & Finance Division</p>
          </div>

          <div className="text-center">
            <div className="border-b border-slate-400 w-3/4 mx-auto mb-2"></div>
            <p className="font-bold text-slate-900 dark:text-white">Vendor Payment Received Acknowledgment</p>
            <p className="text-slate-400">{voucher.supplierName}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PurchasePaymentDetailView;
