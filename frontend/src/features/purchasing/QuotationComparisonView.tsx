import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GitCompareArrows,
  ArrowLeft,
  Award,
  CheckCircle,
  TrendingDown,
  Clock,
  Building2,
  DollarSign,
  Package,
  Layers,
  FileSpreadsheet,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import {
  useGetSupplierQuotationsListQuery,
  useGetPurchaseRequisitionsDropdownQuery,
  useGetRfqsDropdownQuery,
  useSelectSupplierQuotationMutation,
  type SupplierQuotationRow,
} from './purchasingApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';

export function QuotationComparisonView() {
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const toast = useToast();
  const [selectedPrId, setSelectedPrId] = useState<string>('all');
  const [selectedRfqId, setSelectedRfqId] = useState<string>('all');

  const { data: requisitionsData } = useGetPurchaseRequisitionsDropdownQuery();
  const requisitions = requisitionsData || [];

  const { data: rfqsData } = useGetRfqsDropdownQuery();
  const rfqs = rfqsData || [];

  const { data: quotationsData, isLoading, refetch } = useGetSupplierQuotationsListQuery({
    requisitionId: selectedPrId !== 'all' ? selectedPrId : undefined,
    rfqId: selectedRfqId !== 'all' ? selectedRfqId : undefined,
  });

  const [selectQuotation, { isLoading: isSelecting }] = useSelectSupplierQuotationMutation();

  const quotations = quotationsData?.items || [];

  // Group quotations by Requisition / RFQ or view selected
  const filteredQuotations = useMemo(() => {
    return quotations.filter((q) => {
      if (selectedPrId !== 'all' && q.requisitionId !== selectedPrId) return false;
      if (selectedRfqId !== 'all' && q.rfqId !== selectedRfqId) return false;
      return true;
    });
  }, [quotations, selectedPrId, selectedRfqId]);

  // Find lowest price
  const lowestTotal = useMemo(() => {
    if (filteredQuotations.length === 0) return 0;
    return Math.min(...filteredQuotations.map((q) => Number(q.totalAmount) || 0));
  }, [filteredQuotations]);

  // Find fastest lead time
  const fastestLeadTime = useMemo(() => {
    if (filteredQuotations.length === 0) return 0;
    return Math.min(...filteredQuotations.map((q) => Number(q.leadTimeDays) || 999));
  }, [filteredQuotations]);

  const handleSelectBid = async (id: string, quotationNo: string, supplierName: string) => {
    const confirmed = await confirm({
      title: 'Award Procurement Contract?',
      message: `Confirm award of procurement contract to ${supplierName} on Quotation ${quotationNo}? This will mark other competing bids as Not Selected.`,
      recordName: `${quotationNo} (${supplierName})`,
      type: 'success',
      confirmText: 'Award Contract',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await selectQuotation(id).unwrap();
      refetch();
      toast.success(`Quotation ${quotationNo} successfully awarded to ${supplierName}!`);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to award quotation');
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-slate-900 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => navigate('/purchasing/quotations')}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <span className="p-1 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                <GitCompareArrows className="w-4 h-4" />
              </span>
              Quotation Comparison Matrix
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Side-by-side supplier bid analysis, commercial term contrast, and optimal vendor selection.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/purchasing/quotations/create')}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
          >
            Log New Bid
          </button>
        </div>
      </div>

      {/* Requisition & RFQ Filter Selector */}
      <div className="bg-white dark:bg-slate-900 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
            Compare By RFQ:
          </span>
          <select
            value={selectedRfqId}
            onChange={(e) => setSelectedRfqId(e.target.value)}
            className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-purple-500 min-w-[200px]"
          >
            <option value="all">All RFQs</option>
            {rfqs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.rfqCode} ({r.itemsCount} Items)
              </option>
            ))}
          </select>

          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap ml-1">
            By PR:
          </span>
          <select
            value={selectedPrId}
            onChange={(e) => setSelectedPrId(e.target.value)}
            className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-purple-500 min-w-[200px]"
          >
            <option value="all">All PRs ({quotations.length} Bids)</option>
            {requisitions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.requisitionNo} - {r.department}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Lowest Price
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> Fastest Lead Time
          </span>
        </div>
      </div>

      {/* Comparison Matrix Table Card */}
      {isLoading ? (
        <div className="p-8 text-center text-slate-500">
          <div className="inline-block w-6 h-6 border-3 border-purple-600 border-t-transparent rounded-full animate-spin mb-2"></div>
          <p className="text-xs">Building comparison matrix...</p>
        </div>
      ) : filteredQuotations.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center">
          <GitCompareArrows className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No Bids Available for Comparison
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-sm mx-auto">
            Log quotations from two or more suppliers against this requisition to compare offers side-by-side.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                  <th className="py-2 px-3 w-44 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider bg-slate-100/70 dark:bg-slate-800/80 sticky left-0 z-10">
                    Terms / Supplier
                  </th>
                  {filteredQuotations.map((q) => (
                    <th key={q.id} className="py-2 px-3 min-w-[175px] align-top">
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 truncate">
                            {q.quotationNo}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold leading-none ${
                              q.status === 'Selected'
                                ? 'bg-emerald-100 text-emerald-800'
                                : q.status === 'Rejected'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {q.status}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate" title={q.supplierName}>
                          {q.supplierName}
                        </h4>
                        <p className="text-[10px] text-slate-400 font-mono truncate">
                          PR: {q.requisitionNo || 'Direct'}
                        </p>
                        <div className="pt-1">
                          {q.status === 'Selected' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                              <CheckCircle className="w-3 h-3" /> Awarded
                            </span>
                          ) : (
                            <button
                              onClick={() => handleSelectBid(q.id, q.quotationNo, q.supplierName)}
                              disabled={isSelecting}
                              className="w-full inline-flex items-center justify-center gap-1 px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-semibold transition-colors shadow-xs"
                            >
                              <Award className="w-3 h-3" /> Award
                            </button>
                          )}
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {/* Grand Total Row */}
                <tr className="bg-purple-50/30 dark:bg-purple-950/20 font-bold">
                  <td className="py-1.5 px-3 font-bold text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Grand Total Bid
                  </td>
                  {filteredQuotations.map((q) => {
                    const isLowest = Number(q.totalAmount) === lowestTotal;
                    return (
                      <td key={q.id} className="py-1.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-sm font-extrabold ${
                              isLowest ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            ৳{Number(q.totalAmount || 0).toLocaleString()}
                          </span>
                          {isLowest && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-emerald-100 text-emerald-800 leading-none">
                              Best
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* Subtotal */}
                <tr>
                  <td className="py-1.5 px-3 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Base Subtotal
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-1.5 px-3 text-slate-700 dark:text-slate-300 font-medium">
                      ৳{Number(q.subTotal || 0).toLocaleString()}
                    </td>
                  ))}
                </tr>

                {/* Freight & Shipping */}
                <tr>
                  <td className="py-1.5 px-3 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Shipping & Freight
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-1.5 px-3 text-slate-700 dark:text-slate-300">
                      ৳{(Number(q.shippingCharges || 0) + Number(q.freightCharges || 0)).toLocaleString()}
                    </td>
                  ))}
                </tr>

                {/* Tax & Levies */}
                <tr>
                  <td className="py-1.5 px-3 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    VAT & Tax
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-1.5 px-3 text-slate-700 dark:text-slate-300">
                      ৳{(Number(q.vatAmount || 0) + Number(q.otherCharges || 0)).toLocaleString()}
                    </td>
                  ))}
                </tr>

                {/* Lead Time */}
                <tr>
                  <td className="py-1.5 px-3 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Lead Time
                  </td>
                  {filteredQuotations.map((q) => {
                    const isFastest = Number(q.leadTimeDays) === fastestLeadTime;
                    return (
                      <td key={q.id} className="py-1.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {q.leadTimeDays || 7}d
                          </span>
                          {isFastest && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-blue-100 text-blue-800 leading-none">
                              Fastest
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* Payment Terms */}
                <tr>
                  <td className="py-1.5 px-3 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Payment Terms
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-1.5 px-3 text-slate-700 dark:text-slate-300">
                      {q.paymentTerms || 'Standard Terms'}
                    </td>
                  ))}
                </tr>

                {/* Delivery Terms */}
                <tr>
                  <td className="py-1.5 px-3 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Delivery Terms
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-1.5 px-3 text-slate-700 dark:text-slate-300">
                      {q.deliveryTerms || 'FOB Factory'}
                    </td>
                  ))}
                </tr>

                {/* Delivery Location */}
                <tr>
                  <td className="py-1.5 px-3 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Destination
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-1.5 px-3 text-slate-700 dark:text-slate-300 truncate max-w-[175px]">
                      {q.deliveryLocation || 'Central Depot'}
                    </td>
                  ))}
                </tr>

                {/* Validity */}
                <tr>
                  <td className="py-1.5 px-3 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Validity
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-1.5 px-3 text-slate-600 dark:text-slate-400 text-[11px]">
                      {q.validUntil ? new Date(q.validUntil).toLocaleDateString() : '30 Days'}
                    </td>
                  ))}
                </tr>

                {/* View Details Link */}
                <tr>
                  <td className="py-1.5 px-3 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Voucher
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-1.5 px-3">
                      <button
                        onClick={() => navigate(`/purchasing/quotations/${q.id}`)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 hover:underline"
                      >
                        View <ExternalLink className="w-3 h-3" />
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default QuotationComparisonView;

