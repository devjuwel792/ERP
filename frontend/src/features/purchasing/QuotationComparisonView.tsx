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

  const { data: requisitionsData } = useGetPurchaseRequisitionsDropdownQuery();
  const requisitions = requisitionsData || [];

  const { data: quotationsData, isLoading, refetch } = useGetSupplierQuotationsListQuery({
    requisitionId: selectedPrId !== 'all' ? selectedPrId : undefined,
  });

  const [selectQuotation, { isLoading: isSelecting }] = useSelectSupplierQuotationMutation();

  const quotations = quotationsData?.items || [];

  // Group quotations by Requisition or view selected
  const filteredQuotations = useMemo(() => {
    if (selectedPrId === 'all') return quotations;
    return quotations.filter((q) => q.requisitionId === selectedPrId);
  }, [quotations, selectedPrId]);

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
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/purchasing/quotations')}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                <GitCompareArrows className="w-6 h-6" />
              </span>
              Quotation Comparison Matrix
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Side-by-side supplier bid analysis, commercial term contrast, and optimal vendor selection.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/purchasing/quotations/create')}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
          >
            Log New Bid
          </button>
        </div>
      </div>

      {/* Requisition Filter Selector */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <span className="text-sm font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
            Compare By Purchase Requisition:
          </span>
          <select
            value={selectedPrId}
            onChange={(e) => setSelectedPrId(e.target.value)}
            className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 min-w-[280px]"
          >
            <option value="all">All Requisitions ({quotations.length} Bids)</option>
            {requisitions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.requisitionNo} - {r.department} (Est: ৳{r.totalEstimated.toLocaleString()})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500"></span> Lowest Price Bid
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-blue-500"></span> Fastest Lead Time
          </span>
        </div>
      </div>

      {/* Comparison Matrix Table Card */}
      {isLoading ? (
        <div className="p-16 text-center text-slate-500">
          <div className="inline-block w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mb-3"></div>
          <p className="text-sm">Building comparison matrix...</p>
        </div>
      ) : filteredQuotations.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-16 text-center">
          <GitCompareArrows className="w-12 h-12 mx-auto mb-3 text-slate-300 dark:text-slate-700" />
          <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
            No Bids Available for Comparison
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Log quotations from two or more suppliers against this requisition to compare offers side-by-side.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                  <th className="py-5 px-6 w-56 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider bg-slate-100/50 dark:bg-slate-800/60 sticky left-0 z-10">
                    Commercial Terms / Supplier
                  </th>
                  {filteredQuotations.map((q) => (
                    <th key={q.id} className="py-5 px-6 min-w-[260px]">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                            {q.quotationNo}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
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
                        <h4 className="text-base font-bold text-slate-900 dark:text-white">
                          {q.supplierName}
                        </h4>
                        <p className="text-xs text-slate-400 font-mono">
                          PR: {q.requisitionNo || 'Direct'}
                        </p>
                        <div className="pt-2">
                          {q.status === 'Selected' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-lg">
                              <CheckCircle className="w-3.5 h-3.5" /> Awarded Bid
                            </span>
                          ) : (
                            <button
                              onClick={() => handleSelectBid(q.id, q.quotationNo, q.supplierName)}
                              disabled={isSelecting}
                              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
                            >
                              <Award className="w-3.5 h-3.5" /> Award Contract
                            </button>
                          )}
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {/* Grand Total Row */}
                <tr className="bg-purple-50/30 dark:bg-purple-950/20 font-bold">
                  <td className="py-4 px-6 font-bold text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Grand Total Bid
                  </td>
                  {filteredQuotations.map((q) => {
                    const isLowest = Number(q.totalAmount) === lowestTotal;
                    return (
                      <td key={q.id} className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-lg font-black ${
                              isLowest ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            ৳{Number(q.totalAmount || 0).toLocaleString()}
                          </span>
                          {isLowest && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800">
                              Best Price
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* Subtotal */}
                <tr>
                  <td className="py-3 px-6 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Items Base Subtotal
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-3 px-6 text-slate-700 dark:text-slate-300 font-medium">
                      ৳{Number(q.subTotal || 0).toLocaleString()}
                    </td>
                  ))}
                </tr>

                {/* Freight & Shipping */}
                <tr>
                  <td className="py-3 px-6 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Shipping & Freight
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-3 px-6 text-slate-700 dark:text-slate-300">
                      ৳{(Number(q.shippingCharges || 0) + Number(q.freightCharges || 0)).toLocaleString()}
                    </td>
                  ))}
                </tr>

                {/* Tax & Levies */}
                <tr>
                  <td className="py-3 px-6 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    VAT & Tax Surcharges
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-3 px-6 text-slate-700 dark:text-slate-300">
                      ৳{(Number(q.vatAmount || 0) + Number(q.otherCharges || 0)).toLocaleString()}
                    </td>
                  ))}
                </tr>

                {/* Lead Time */}
                <tr>
                  <td className="py-3 px-6 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Delivery Lead Time
                  </td>
                  {filteredQuotations.map((q) => {
                    const isFastest = Number(q.leadTimeDays) === fastestLeadTime;
                    return (
                      <td key={q.id} className="py-3 px-6">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {q.leadTimeDays || 7} Days
                          </span>
                          {isFastest && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-blue-100 text-blue-800">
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
                  <td className="py-3 px-6 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Payment Terms
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-3 px-6 text-slate-700 dark:text-slate-300">
                      {q.paymentTerms || 'Standard Terms'}
                    </td>
                  ))}
                </tr>

                {/* Delivery Terms */}
                <tr>
                  <td className="py-3 px-6 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Incoterms / Delivery Terms
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-3 px-6 text-slate-700 dark:text-slate-300">
                      {q.deliveryTerms || 'FOB Factory'}
                    </td>
                  ))}
                </tr>

                {/* Delivery Location */}
                <tr>
                  <td className="py-3 px-6 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Delivery Destination
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-3 px-6 text-slate-700 dark:text-slate-300 truncate max-w-[200px]">
                      {q.deliveryLocation || 'Central Depot'}
                    </td>
                  ))}
                </tr>

                {/* Validity */}
                <tr>
                  <td className="py-3 px-6 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Quotation Validity
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-3 px-6 text-slate-600 dark:text-slate-400 text-xs">
                      {q.validUntil ? new Date(q.validUntil).toLocaleDateString() : '30 Days'}
                    </td>
                  ))}
                </tr>

                {/* View Details Link */}
                <tr>
                  <td className="py-3 px-6 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 sticky left-0 z-10">
                    Full Printable Voucher
                  </td>
                  {filteredQuotations.map((q) => (
                    <td key={q.id} className="py-3 px-6">
                      <button
                        onClick={() => navigate(`/purchasing/quotations/${q.id}`)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
                      >
                        View Quotation <ExternalLink className="w-3.5 h-3.5" />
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

