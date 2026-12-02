import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useGetQuotationsQuery,
  useCreateQuotationMutation,
  useUpdateQuotationMutation,
  useDeleteQuotationMutation,
  useCreateSalesOrderMutation,
} from './salesApi';
import { useConfirm } from '../../context/ConfirmContext';
import {
  FileText,
  Plus,
  X,
  Search,
  ArrowRight,
  AlertCircle,
  Send,
  CheckCircle2,
  Clock,
  Download,
  ChevronLeft,
  ChevronRight,
  Printer,
  Eye,
  AlertTriangle,
  Edit,
  Trash2,
} from 'lucide-react';

export interface QuotationItem {
  id: string;
  quotationNo: string;
  customerName: string;
  date: string;
  validUntil: string;
  amount: number;
  discount: number;
  taxAmount: number;
  status: 'Draft' | 'Sent' | 'Accepted' | 'ConvertedToSO' | 'Expired';
  items: number;
  salesPerson: string;
}

const SEED_QUOTES: QuotationItem[] = [
  { id: 'Q001', quotationNo: 'QT-2026-0051', customerName: 'Apex Technologies Corp.', date: '2026-11-01', validUntil: '2026-12-01', amount: 285000, discount: 15000, taxAmount: 38100, status: 'Sent', items: 8, salesPerson: 'Rahul Hasan' },
  { id: 'Q002', quotationNo: 'QT-2026-0052', customerName: 'Bengal Pharma Ltd.', date: '2026-11-05', validUntil: '2026-12-05', amount: 125000, discount: 5000, taxAmount: 18000, status: 'Accepted', items: 4, salesPerson: 'Sakib Ahmed' },
  { id: 'Q003', quotationNo: 'QT-2026-0053', customerName: 'Dhaka Steel Mills', date: '2026-11-08', validUntil: '2026-11-30', amount: 540000, discount: 25000, taxAmount: 77250, status: 'ConvertedToSO', items: 12, salesPerson: 'Mita Roy' },
  { id: 'Q004', quotationNo: 'QT-2026-0054', customerName: 'Nordic Electronics BD', date: '2026-11-10', validUntil: '2026-12-10', amount: 95000, discount: 0, taxAmount: 14250, status: 'Draft', items: 3, salesPerson: 'Rahul Hasan' },
  { id: 'Q005', quotationNo: 'QT-2026-0055', customerName: 'Chittagong Port Authority', date: '2026-10-15', validUntil: '2026-11-15', amount: 320000, discount: 20000, taxAmount: 45000, status: 'Expired', items: 7, salesPerson: 'Sakib Ahmed' },
];

interface CreateQuoteForm {
  customerName: string;
  validUntil: string;
  discount: string;
  salesPerson: string;
  notes: string;
}

export function QuotationsListView() {
  const navigate = useNavigate();
  const { data: remoteQuotes, isLoading, refetch } = useGetQuotationsQuery();
  const [createQuotation] = useCreateQuotationMutation();
  const [updateQuotation] = useUpdateQuotationMutation();
  const [deleteQuotation] = useDeleteQuotationMutation();
  const [createSalesOrder] = useCreateSalesOrderMutation();
  const [localQuotes, setLocalQuotes] = useState<QuotationItem[]>(SEED_QUOTES);

  // Tabs
  const [activeTab, setActiveTab] = useState<'ALL' | 'DRAFT' | 'SENT' | 'ACCEPTED' | 'CONVERTED' | 'EXPIRED'>('ALL');

  // Filters
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [fromDate, setFromDate] = useState('2026-10-02');
  const [toDate, setToDate] = useState('2026-11-02');

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  const [form, setForm] = useState<CreateQuoteForm>({ customerName: '', validUntil: '', discount: '', salesPerson: '', notes: '' });
  const [toastMessage, setToastMessage] = useState<{ text: string; isError?: boolean } | null>(null);

  const showToast = (text: string, isError = false) => {
    setToastMessage({ text, isError });
    setTimeout(() => setToastMessage(null), 4000);
  };
  const { confirm } = useConfirm();

  const displayQuotes = useMemo(() => {
    const remapped: QuotationItem[] = (remoteQuotes || []).map((rq) => ({
      id: rq.id,
      quotationNo: rq.quotationNumber || `QT-${rq.id.slice(0, 6)}`,
      customerName: rq.customerName || 'Valued Enterprise Client',
      date: '2026-11-10',
      validUntil: rq.validUntil ? rq.validUntil.split('T')[0] : '2026-12-31',
      amount: Number(rq.totalAmount) || 0,
      discount: 0,
      taxAmount: 0,
      status: (rq.status as QuotationItem['status']) || 'Sent',
      items: 1,
      salesPerson: 'Sales Representative',
    }));
    return remapped.length > 0 ? remapped : localQuotes;
  }, [remoteQuotes, localQuotes]);

  const filtered = useMemo(() => {
    return displayQuotes.filter((q) => {
      const matchSearch = (q.quotationNo + ' ' + q.customerName + ' ' + q.salesPerson).toLowerCase().includes(search.toLowerCase());

      let matchesTab = true;
      if (activeTab === 'DRAFT') matchesTab = q.status === 'Draft';
      if (activeTab === 'SENT') matchesTab = q.status === 'Sent';
      if (activeTab === 'ACCEPTED') matchesTab = q.status === 'Accepted';
      if (activeTab === 'CONVERTED') matchesTab = q.status === 'ConvertedToSO';
      if (activeTab === 'EXPIRED') matchesTab = q.status === 'Expired';

      let matchesStatus = true;
      if (filterStatus !== 'All') matchesStatus = q.status === filterStatus;

      return matchSearch && matchesTab && matchesStatus;
    });
  }, [displayQuotes, search, activeTab, filterStatus]);

  // Paginated Slice
  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedQuotes = filtered.slice(startIndex, startIndex + rowsPerPage);

  const handleConvert = async (id: string) => {
    const q = displayQuotes.find((x) => x.id === id);
    if (!q) return;
    const ok = await confirm({
      title: 'Convert to Sales Order',
      message: `Convert quotation ${q.quotationNo} (${q.customerName}) into a live Sales Order?`,
      confirmText: 'Convert to SO',
    });
    if (!ok) return;
    try {
      await createSalesOrder({
        tenantId: '00000000-0000-0000-0000-000000000001',
        companyId: '11111111-1111-1111-1111-111111111111',
        orderNumber: `SO-QT-${Date.now().toString().slice(-5)}`,
        orderDate: new Date().toISOString().split('T')[0],
        customerId: '00000000-0000-0000-0000-000000000001',
        totalAmount: q.amount || 150000,
      }).unwrap();
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(id)) {
        await updateQuotation({
          id,
          body: {
            quotationNumber: q.quotationNo,
            customerName: q.customerName,
            validUntil: q.validUntil,
            totalAmount: q.amount,
            status: 'ConvertedToSO',
          },
        }).unwrap();
        refetch();
      } else {
        setLocalQuotes((prev) =>
          prev.map((x) => (x.id === id ? { ...x, status: 'ConvertedToSO' as const } : x))
        );
      }
      showToast(`Quotation ${q.quotationNo} converted to Sales Order successfully.`);
    } catch {
      showToast('Failed to convert quotation to Sales Order.', true);
    }
  };

  const handleCreate = async () => {
    if (!form.customerName || !form.validUntil) {
      showToast('Please fill in required fields.', true);
      return;
    }
    const isUuid = editingQuoteId && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(editingQuoteId);
    try {
      if (editingQuoteId) {
        if (isUuid) {
          await updateQuotation({
            id: editingQuoteId,
            body: {
              quotationNumber: `QT-${editingQuoteId.slice(0, 6)}`,
              customerName: form.customerName,
              validUntil: form.validUntil,
              totalAmount: Number(form.discount) || 150000,
              status: 'Draft',
              notes: form.notes,
            },
          }).unwrap();
          refetch();
        } else {
          setLocalQuotes((prev) =>
            prev.map((q) =>
              q.id === editingQuoteId
                ? {
                    ...q,
                    customerName: form.customerName,
                    validUntil: form.validUntil,
                    discount: Number(form.discount) || 0,
                    salesPerson: form.salesPerson || q.salesPerson,
                  }
                : q
            )
          );
        }
        showToast('Sales quotation updated successfully.');
      } else {
        const quotationNumber = `QT-2026-${String((remoteQuotes?.length || localQuotes.length) + 56).padStart(4, '0')}`;
        await createQuotation({
          tenantId: '00000000-0000-0000-0000-000000000001',
          companyId: '11111111-1111-1111-1111-111111111111',
          quotationNumber,
          customerName: form.customerName,
          validUntil: form.validUntil,
          totalAmount: 150000,
        }).unwrap();
        refetch();
        showToast('Sales quotation created successfully.');
      }
      setForm({ customerName: '', validUntil: '', discount: '', salesPerson: '', notes: '' });
      setEditingQuoteId(null);
      setShowModal(false);
    } catch {
      showToast('Failed to save quotation.', true);
    }
  };

  const handleDeleteQuote = async (q: QuotationItem) => {
    const ok = await confirm({
      title: 'Delete Quotation',
      message: `Are you sure you want to delete quotation ${q.quotationNo}?`,
      confirmText: 'Delete',
    });
    if (!ok) return;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(q.id);
    if (isUuid) {
      await deleteQuotation(q.id).unwrap();
      refetch();
    } else {
      setLocalQuotes((prev) => prev.filter((x) => x.id !== q.id));
    }
    showToast('Quotation deleted.');
  };

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,Quotation No,Customer Name,Sales Person,Date,Valid Until,Amount (BDT),Discount (BDT),Status']
        .concat(
          filtered.map((q, idx) =>
            [
              idx + 1,
              q.quotationNo,
              `"${q.customerName}"`,
              `"${q.salesPerson}"`,
              q.date,
              q.validUntil,
              q.amount,
              q.discount,
              q.status,
            ].join(',')
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Sales_Quotations_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusBadge = (status: QuotationItem['status']) => {
    switch (status) {
      case 'Accepted':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
            Accepted
          </span>
        );
      case 'ConvertedToSO':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-purple-100 text-purple-700 border border-purple-200">
            Converted to SO
          </span>
        );
      case 'Sent':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-blue-100 text-blue-700 border border-blue-200">
            Sent
          </span>
        );
      case 'Expired':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-rose-100 text-rose-700 border border-rose-200">
            Expired
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
            Draft
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-4 sm:p-6 space-y-4">
      {/* Toast */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded shadow-lg border text-sm font-medium animate-in fade-in ${
            toastMessage.isError
              ? 'bg-rose-50 border-rose-300 text-rose-800'
              : 'bg-emerald-50 border-emerald-300 text-emerald-800'
          }`}
        >
          {toastMessage.isError ? (
            <AlertTriangle className="w-5 h-5 text-rose-600" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          )}
          <span>{toastMessage.text}</span>
          <button onClick={() => setToastMessage(null)} className="ml-2 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">Sales Quotations</h1>
        <div className="flex items-center gap-2">
          {/* Live Search Box */}
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search...."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-3 pr-8 py-1.5 text-xs bg-white border border-slate-300 rounded shadow-xs focus:outline-hidden focus:border-blue-500"
            />
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          </div>

          {/* Excel Export Button */}
          <button
            onClick={handleExcelExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0070ba] hover:bg-[#005ea6] rounded shadow-xs transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>

          {/* Create Quotation Button */}
          <button
            onClick={() => navigate('/quotations/create')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0088cc] hover:bg-[#0077b5] rounded shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Create Quotation</span>
          </button>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-6 border-b border-slate-200 text-xs font-bold text-slate-600">
        <button
          onClick={() => setActiveTab('ALL')}
          className={`pb-2 transition ${
            activeTab === 'ALL'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          ALL QUOTATIONS
        </button>
        <button
          onClick={() => setActiveTab('DRAFT')}
          className={`pb-2 transition ${
            activeTab === 'DRAFT'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          DRAFT
        </button>
        <button
          onClick={() => setActiveTab('SENT')}
          className={`pb-2 transition ${
            activeTab === 'SENT'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          SENT
        </button>
        <button
          onClick={() => setActiveTab('ACCEPTED')}
          className={`pb-2 transition ${
            activeTab === 'ACCEPTED'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          ACCEPTED
        </button>
        <button
          onClick={() => setActiveTab('CONVERTED')}
          className={`pb-2 transition ${
            activeTab === 'CONVERTED'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          CONVERTED TO SO
        </button>
        <button
          onClick={() => setActiveTab('EXPIRED')}
          className={`pb-2 transition ${
            activeTab === 'EXPIRED'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          EXPIRED
        </button>
      </div>

      {/* Filter Bar Card */}
      <div className="bg-white p-3 rounded border border-slate-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
            >
              {['All', 'Draft', 'Sent', 'Accepted', 'ConvertedToSO', 'Expired'].map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'All Statuses' : s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() => refetch()}
              className="w-full sm:w-auto px-5 py-1.5 bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-semibold rounded shadow-xs transition"
            >
              View
            </button>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#e9f2fb] text-slate-700 font-bold border-b border-slate-300 select-none">
                <th className="px-3 py-2.5 text-center w-10">SL</th>
                <th className="px-3 py-2.5 text-center w-28">Actions</th>
                <th className="px-3 py-2.5">Date</th>
                <th className="px-3 py-2.5">Quotation #</th>
                <th className="px-3 py-2.5">Customer</th>
                <th className="px-3 py-2.5">Sales Person</th>
                <th className="px-3 py-2.5">Valid Until</th>
                <th className="px-3 py-2.5 text-right">Amount (BDT)</th>
                <th className="px-3 py-2.5 text-right">Discount (BDT)</th>
                <th className="px-3 py-2.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      Loading sales quotations...
                    </div>
                  </td>
                </tr>
              ) : paginatedQuotes.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    No sales quotations found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedQuotes.map((q, idx) => {
                  const sl = startIndex + idx + 1;

                  return (
                    <tr key={q.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="px-3 py-2 text-center text-slate-500">{sl}</td>
                      <td className="px-3 py-2 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-slate-500">
                          {q.status === 'Accepted' && (
                            <button
                              onClick={() => handleConvert(q.id)}
                              title="Convert to Sales Order"
                              className="hover:text-purple-600 transition"
                            >
                              <ArrowRight className="w-3.5 h-3.5 text-purple-600" />
                            </button>
                          )}
                          {q.status === 'Draft' && (
                            <button
                              onClick={async () => {
                                if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(q.id)) {
                                  await updateQuotation({
                                    id: q.id,
                                    body: {
                                      quotationNumber: q.quotationNo,
                                      customerName: q.customerName,
                                      validUntil: q.validUntil,
                                      totalAmount: q.amount,
                                      status: 'Sent',
                                    },
                                  }).unwrap();
                                  refetch();
                                  showToast('Quotation sent to customer.');
                                } else {
                                  setLocalQuotes((prev) =>
                                    prev.map((x) => (x.id === q.id ? { ...x, status: 'Sent' as const } : x))
                                  );
                                }
                              }}
                              title="Send to Customer"
                              className="hover:text-blue-600 transition"
                            >
                              <Send className="w-3.5 h-3.5 text-blue-600" />
                            </button>
                          )}
                          {q.status === 'Sent' && (
                            <button
                              onClick={async () => {
                                if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(q.id)) {
                                  await updateQuotation({
                                    id: q.id,
                                    body: {
                                      quotationNumber: q.quotationNo,
                                      customerName: q.customerName,
                                      validUntil: q.validUntil,
                                      totalAmount: q.amount,
                                      status: 'Accepted',
                                    },
                                  }).unwrap();
                                  refetch();
                                  showToast('Quotation marked as Accepted.');
                                } else {
                                  setLocalQuotes((prev) =>
                                    prev.map((x) => (x.id === q.id ? { ...x, status: 'Accepted' as const } : x))
                                  );
                                }
                              }}
                              title="Mark Accepted"
                              className="hover:text-emerald-600 transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(q.id)) {
                                navigate(`/quotations/${q.id}`);
                              } else {
                                showToast('Create a new quotation to view full database voucher details.');
                              }
                            }}
                            title="View Quotation Details"
                            className="hover:text-indigo-600 transition"
                          >
                            <Eye className="w-3.5 h-3.5 text-indigo-600" />
                          </button>
                          <button
                            onClick={() => {
                              if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(q.id)) {
                                navigate(`/quotations/${q.id}/edit`);
                                return;
                              }
                              setEditingQuoteId(q.id);
                              setForm({
                                customerName: q.customerName,
                                validUntil: q.validUntil,
                                discount: String(q.discount || 0),
                                salesPerson: q.salesPerson || '',
                                notes: '',
                              });
                              setShowModal(true);
                            }}
                            title="Edit Quotation"
                            className="hover:text-blue-600 transition"
                          >
                            <Edit className="w-3.5 h-3.5 text-blue-600" />
                          </button>
                          <button
                            onClick={() => handleDeleteQuote(q)}
                            title="Delete Quotation"
                            className="hover:text-rose-600 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                          </button>
                          <button
                            onClick={() => window.print()}
                            title="Print Quotation"
                            className="hover:text-slate-800 transition"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-700">{q.date}</td>
                      <td
                        onClick={() => {
                          if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(q.id)) navigate(`/quotations/${q.id}`);
                        }}
                        className="px-3 py-2 whitespace-nowrap font-medium text-blue-700 hover:underline cursor-pointer font-mono"
                      >
                        {q.quotationNo}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap font-medium text-slate-800 max-w-[200px] truncate" title={q.customerName}>
                        {q.customerName}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-600">{q.salesPerson}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-600">{q.validUntil}</td>
                      <td className="px-3 py-2 text-right whitespace-nowrap font-medium text-slate-800">
                        {q.amount.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap text-rose-600 font-medium">
                        {q.discount > 0 ? `-${q.discount.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '—'}
                      </td>
                      <td className="px-3 py-2 text-center whitespace-nowrap">
                        {renderStatusBadge(q.status)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        <div className="flex items-center justify-end gap-6 px-4 py-2.5 bg-white border-t border-slate-200 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="border border-slate-300 rounded px-1.5 py-0.5 text-xs bg-white text-slate-700"
            >
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
          <span>
            {totalItems === 0
              ? '0-0 of 0'
              : `${startIndex + 1}-${Math.min(startIndex + rowsPerPage, totalItems)} of ${totalItems}`}
          </span>
          <div className="flex items-center gap-1">
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-40 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-40 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Create Quotation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded border border-slate-200 shadow-2xl p-5 w-full max-w-md text-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" /> {editingQuoteId ? 'Edit Sales Quotation' : 'New Sales Quotation'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {[
                { label: 'Customer Name *', key: 'customerName', placeholder: 'Select or type customer...' },
                { label: 'Sales Person', key: 'salesPerson', placeholder: 'Assigned sales rep...' },
                { label: 'Discount Amount (৳)', key: 'discount', placeholder: '0' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="text-[11px] font-medium text-slate-600 block mb-1">{f.label}</label>
                  <input
                    value={form[f.key as keyof CreateQuoteForm]}
                    onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-800 focus:outline-hidden focus:border-blue-500"
                  />
                </div>
              ))}
              <div>
                <label className="text-[11px] font-medium text-slate-600 block mb-1">Valid Until *</label>
                <input
                  type="date"
                  value={form.validUntil}
                  onChange={(e) => setForm((p) => ({ ...p, validUntil: e.target.value }))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-800 focus:outline-hidden focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-600 block mb-1">Internal Notes</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Add internal notes or special terms..."
                  rows={2}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-800 focus:outline-hidden focus:border-blue-500 resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setShowModal(false)}
                className="px-3.5 py-1.5 border border-slate-300 text-slate-600 rounded text-xs font-semibold hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                className="px-4 py-1.5 bg-[#0088cc] hover:bg-[#0077b5] text-white rounded text-xs font-semibold shadow-xs transition"
              >
                {editingQuoteId ? 'Update Quotation' : 'Create Quotation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default QuotationsListView;
