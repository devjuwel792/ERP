import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  X,
  Search,
  Eye,
  Edit,
  CheckCircle2,
  Calendar,
  Building2,
  Trash2,
  ShieldAlert,
  Package,
  Users,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Printer,
  AlertTriangle,
} from 'lucide-react';
import {
  useGetRfqsQuery,
  useGetRfqByIdQuery,
  useCreateRfqMutation,
  useUpdateRfqMutation,
  useDeleteRfqMutation,
  useApproveRfqMutation,
  useCloseRfqMutation,
  useGetPurchaseRequisitionsDropdownQuery,
  useGetPurchaseRequisitionByIdQuery,
  useGetSuppliersQuery,
  type CreateRfqPayload,
  type CreateRfqLinePayload,
} from './purchasingApi';
import { useGetProductsDropdownQuery } from '../product-management/productManagementApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useModulePermission } from '../security/useModulePermission';

export function RfqTenderView() {
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const perms = useModulePermission('Purchasing.Quotations');

  // Tabs
  const [activeTab, setActiveTab] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'CLOSED' | 'DRAFT'>('ALL');

  // Filters
  const [search, setSearch] = useState('');
  const [itemTypeFilter, setItemTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [fromDate, setFromDate] = useState('2026-10-02');
  const [toDate, setToDate] = useState('2026-11-02');

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingRfqId, setEditingRfqId] = useState<string | null>(null);
  const [viewingRfqId, setViewingRfqId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ text: string; isError?: boolean } | null>(null);

  const showToast = (text: string, isError = false) => {
    setToastMessage({ text, isError });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Queries
  const { data: rfqs = [], isLoading, refetch, isFetching } = useGetRfqsQuery({
    search: search || undefined,
    itemType: itemTypeFilter !== 'all' ? itemTypeFilter : undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });

  const { data: suppliersData } = useGetSuppliersQuery();
  const suppliers = suppliersData || [];

  const { data: productsData } = useGetProductsDropdownQuery();
  const products = productsData || [];

  const { data: requisitionsDropdown = [] } = useGetPurchaseRequisitionsDropdownQuery();

  // Mutations
  const [createRfq, { isLoading: isCreating }] = useCreateRfqMutation();
  const [updateRfq, { isLoading: isUpdating }] = useUpdateRfqMutation();
  const [deleteRfq] = useDeleteRfqMutation();
  const [approveRfq] = useApproveRfqMutation();
  const [closeRfq] = useCloseRfqMutation();

  // Create/Edit Form State
  const [createFromRequisition, setCreateFromRequisition] = useState(false);
  const [createFromSalesOrder, setCreateFromSalesOrder] = useState(false);
  const [selectedPrId, setSelectedPrId] = useState<string>('');
  const [rfqType, setRfqType] = useState<'Open Method' | 'Close Method'>('Open Method');
  const [itemType, setItemType] = useState('Inventory Item');
  const [office, setOffice] = useState('MGM Head Office');
  const [selectedSuppliers, setSelectedSuppliers] = useState<string[]>([]);
  const [urgency, setUrgency] = useState('Medium');
  const [expectedDate, setExpectedDate] = useState('');
  const [tenderOpenDateTime, setTenderOpenDateTime] = useState('');
  const [submissionDateTime, setSubmissionDateTime] = useState('');
  const [currency, setCurrency] = useState('BDT');
  const [minimumSupplier, setMinimumSupplier] = useState(1);
  const [shippingAddress, setShippingAddress] = useState('Central Logistics Depot, Tejgaon I/A, Dhaka');
  const [purpose, setPurpose] = useState('');
  const [termsAndConditions, setTermsAndConditions] = useState(
    '1. Delivery within committed lead time.\n2. Payment within 30 days after GRN inspection.\n3. Standard OEM warranty applicable.'
  );
  const [acceptanceCriteria, setAcceptanceCriteria] = useState(
    'Strict adherence to technical specifications and physical inspection pass.'
  );
  const [items, setItems] = useState<CreateRfqLinePayload[]>([]);

  // Fetch PR details when PR selected
  const { data: selectedPrDetail } = useGetPurchaseRequisitionByIdQuery(
    { id: selectedPrId },
    { skip: !selectedPrId }
  );

  React.useEffect(() => {
    if (createFromRequisition && selectedPrDetail && selectedPrDetail.items) {
      const mapped = selectedPrDetail.items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        uom: i.unitName || 'PCS',
        brand: '',
        specification: i.productName,
        description: i.productName,
      }));
      setItems(mapped);
    }
  }, [createFromRequisition, selectedPrDetail]);

  const resetForm = () => {
    setEditingRfqId(null);
    setCreateFromRequisition(false);
    setCreateFromSalesOrder(false);
    setSelectedPrId('');
    setRfqType('Open Method');
    setItemType('Inventory Item');
    setOffice('MGM Head Office');
    setSelectedSuppliers([]);
    setUrgency('Medium');
    setExpectedDate('');
    setTenderOpenDateTime('');
    setSubmissionDateTime('');
    setCurrency('BDT');
    setMinimumSupplier(1);
    setShippingAddress('Central Logistics Depot, Tejgaon I/A, Dhaka');
    setPurpose('');
    setTermsAndConditions('1. Delivery within committed lead time.\n2. Payment within 30 days after GRN inspection.');
    setAcceptanceCriteria('Strict adherence to technical specifications.');
    setItems([]);
  };

  const handleOpenCreate = () => {
    resetForm();
    if (products.length > 0) {
      const first = products[0];
      setItems([
        {
          productId: first.id,
          quantity: 10,
          uom: 'PCS',
          brand: '',
          specification: first.name,
          description: first.name,
        },
      ]);
    }
    setIsCreateOpen(true);
  };

  const handleAddItemRow = () => {
    if (products.length > 0) {
      const first = products[0];
      setItems((prev) => [
        ...prev,
        {
          productId: first.id,
          quantity: 1,
          uom: 'PCS',
          brand: '',
          specification: first.name,
          description: first.name,
        },
      ]);
    }
  };

  const handleItemChange = (index: number, field: keyof CreateRfqLinePayload, value: any) => {
    setItems((prev) => {
      const updated = [...prev];
      if (field === 'productId') {
        const prod = products.find((p) => p.id === value);
        updated[index] = {
          ...updated[index],
          productId: value,
          specification: prod?.name || '',
          description: prod?.name || '',
          uom: (prod as any)?.uomName || 'PCS',
        };
      } else {
        updated[index] = { ...updated[index], [field]: value };
      }
      return updated;
    });
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleToggleSupplier = (supplierId: string) => {
    setSelectedSuppliers((prev) =>
      prev.includes(supplierId) ? prev.filter((id) => id !== supplierId) : [...prev, supplierId]
    );
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      showToast('Please add at least one item to the RFQ.', true);
      return;
    }

    const payload: CreateRfqPayload = {
      requisitionId: createFromRequisition && selectedPrId ? selectedPrId : undefined,
      rfqType,
      itemType,
      office,
      supplierIds: selectedSuppliers,
      urgency,
      expectedDate: expectedDate || undefined,
      tenderOpenDateTime: rfqType === 'Close Method' && tenderOpenDateTime ? tenderOpenDateTime : undefined,
      submissionDateTime: rfqType === 'Close Method' && submissionDateTime ? submissionDateTime : undefined,
      currency,
      minimumSupplier: Number(minimumSupplier) || 1,
      shippingAddress,
      purpose,
      termsAndConditions,
      acceptanceCriteria,
      items,
    };

    try {
      if (editingRfqId) {
        await updateRfq({ id: editingRfqId, body: payload }).unwrap();
        showToast('RFQ updated successfully!');
      } else {
        await createRfq(payload).unwrap();
        showToast('RFQ created successfully!');
      }
      setIsCreateOpen(false);
      resetForm();
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to save RFQ', true);
    }
  };

  const handleDelete = async (id: string, code: string) => {
    const confirmed = await confirm({
      title: 'Delete RFQ Tender?',
      message: `Are you sure you want to delete RFQ ${code}? This tender will be removed from bidding.`,
      recordName: code,
      type: 'danger',
      confirmText: 'Yes, Delete',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await deleteRfq(id).unwrap();
      showToast(`RFQ ${code} deleted.`);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to delete RFQ', true);
    }
  };

  const handleApprove = async (id: string, code: string) => {
    const confirmed = await confirm({
      title: 'Approve & Release RFQ Tender?',
      message: `Approve and release RFQ ${code} for supplier bids?`,
      recordName: code,
      type: 'success',
      confirmText: 'Yes, Approve',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      const res = await approveRfq(id).unwrap();
      showToast(res?.message || `RFQ ${code} approved.`);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to approve RFQ', true);
    }
  };

  const handleClose = async (id: string, code: string) => {
    const confirmed = await confirm({
      title: 'Close RFQ Tender?',
      message: `Close RFQ ${code}? No further supplier quotation submissions will be accepted.`,
      recordName: code,
      type: 'warning',
      confirmText: 'Yes, Close',
      cancelText: 'Keep Open',
    });
    if (!confirmed) return;

    try {
      await closeRfq(id).unwrap();
      showToast(`RFQ ${code} closed.`);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to close RFQ', true);
    }
  };

  // Filter items by tab
  const filteredRfqs = useMemo(() => {
    return rfqs.filter((r) => {
      if (activeTab === 'PENDING') return r.status === 'Pending' || r.status === 'UnderReview';
      if (activeTab === 'APPROVED') return r.status === 'Approved';
      if (activeTab === 'CLOSED') return r.status === 'Closed';
      if (activeTab === 'DRAFT') return r.status === 'Draft';
      return true;
    });
  }, [rfqs, activeTab]);

  // Paginated Slice
  const totalItems = filteredRfqs.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedRfqs = filteredRfqs.slice(startIndex, startIndex + rowsPerPage);

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,RFQ Code,Ref Document,RFQ Date,Expected Date,RFQ Type,Office,Items,Suppliers,Urgency,Status']
        .concat(
          filteredRfqs.map((r, idx) =>
            [
              idx + 1,
              r.rfqCode,
              r.requisitionNo || 'Direct Sourcing',
              r.rfqDate?.split('T')[0] || '',
              r.expectedDate?.split('T')[0] || '-',
              r.rfqType,
              r.office,
              r.itemsCount,
              r.suppliersCount,
              r.urgency,
              r.status,
            ].join(',')
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `RFQ_Tenders_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // View Modal Query
  const { data: viewRfqDetail } = useGetRfqByIdQuery(viewingRfqId || '', {
    skip: !viewingRfqId,
  });

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#1a1d21] text-slate-800 dark:text-white p-3 sm:p-4 space-y-2.5">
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
        <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">Request For Quotation (RFQ & Tenders)</h1>
        <div className="flex items-center gap-2">
          {/* Live Search Box */}
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search...."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-3 pr-8 py-1.5 text-xs bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded shadow-xs focus:outline-hidden focus:border-[var(--color-primary)]"
            />
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          </div>

          {/* Excel Export Button */}
          {perms.canExport && (
            <button
              onClick={handleExcelExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] opacity-90 hover:opacity-100 rounded-lg shadow-xs transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>
          )}

          {/* Create RFQ Button (Dedicated Page) */}
          {perms.canCreate && (
            <button
              onClick={() => navigate('/purchasing/rfqs/create')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Create RFQ</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-[#2a2f34] text-xs font-bold text-slate-600 dark:text-slate-400">
        <button
          onClick={() => setActiveTab('ALL')}
          className={`pb-2 transition ${
            activeTab === 'ALL'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          ALL RFQS
        </button>
        <button
          onClick={() => setActiveTab('PENDING')}
          className={`pb-2 transition ${
            activeTab === 'PENDING'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          PENDING / IN REVIEW
        </button>
        <button
          onClick={() => setActiveTab('APPROVED')}
          className={`pb-2 transition ${
            activeTab === 'APPROVED'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          APPROVED
        </button>
        <button
          onClick={() => setActiveTab('CLOSED')}
          className={`pb-2 transition ${
            activeTab === 'CLOSED'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          CLOSED
        </button>
        <button
          onClick={() => setActiveTab('DRAFT')}
          className={`pb-2 transition ${
            activeTab === 'DRAFT'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          DRAFT
        </button>
      </div>

      {/* Filter Bar Card */}
      <div className="bg-white dark:bg-[#262a2f] p-2.5 rounded-lg border border-slate-200 dark:border-[#2a2f34] shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Item Type</label>
            <select
              value={itemTypeFilter}
              onChange={(e) => setItemTypeFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            >
              <option value="all">All Item Types</option>
              <option value="Inventory Item">Inventory Item</option>
              <option value="Asset Item">Asset Item</option>
              <option value="Service Item">Service Item</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            >
              <option value="all">All Status</option>
              <option value="Pending">Pending</option>
              <option value="UnderReview">UnderReview</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Closed">Closed</option>
              <option value="Draft">Draft</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() => refetch()}
              className="w-full sm:w-auto px-5 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold rounded shadow-xs transition"
            >
              View
            </button>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs overflow-hidden">
        <div className="overflow-auto max-h-[calc(100vh-250px)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34] select-none">
                <th className="px-2 py-1.5 text-center w-10">SL</th>
                <th className="px-2 py-1.5 text-center w-28">Actions</th>
                <th className="px-2 py-1.5">RFQ Code</th>
                <th className="px-2 py-1.5">Reference Document</th>
                <th className="px-2 py-1.5">RFQ Date</th>
                <th className="px-2 py-1.5">Expected Date</th>
                <th className="px-2 py-1.5">RFQ Type</th>
                <th className="px-2 py-1.5">Office</th>
                <th className="px-2 py-1.5 text-center">Items</th>
                <th className="px-2 py-1.5 text-center">Suppliers</th>
                <th className="px-2 py-1.5">Urgency</th>
                <th className="px-2 py-1.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#2a2f34]">
              {isLoading ? (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center text-slate-400">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      Loading RFQs...
                    </div>
                  </td>
                </tr>
              ) : paginatedRfqs.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center text-slate-400">
                    No RFQs found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedRfqs.map((rfq, idx) => {
                  const sl = startIndex + idx + 1;
                  const rfqDate = rfq.rfqDate ? new Date(rfq.rfqDate).toLocaleDateString('en-GB') : '-';
                  const expectedDate = rfq.expectedDate ? new Date(rfq.expectedDate).toLocaleDateString('en-GB') : '-';

                  return (
                    <tr key={rfq.id} className="hover:bg-blue-50/40 dark:hover:bg-[#31363c]/50 transition-colors">
                      <td className="px-2 py-1 text-center text-slate-500 dark:text-slate-400">{sl}</td>
                      <td className="px-2 py-1 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-slate-500 dark:text-slate-400">
                          {perms.canDetailsView && (
                            <button
                              onClick={() => navigate(`/purchasing/rfqs/${rfq.id}`)}
                              title="View RFQ Details"
                              className="hover:text-indigo-600 transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {perms.canUpdate && (
                            <button
                              onClick={() => navigate(`/purchasing/rfqs/${rfq.id}/edit`)}
                              title="Edit RFQ"
                              className="hover:text-amber-600 transition"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {perms.canApprove && rfq.status !== 'Approved' && (
                            <button
                              onClick={() => handleApprove(rfq.id, rfq.rfqCode)}
                              title="Approve RFQ"
                              className="hover:text-emerald-600 transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {perms.canApprove && rfq.status !== 'Closed' && (
                            <button
                              onClick={() => handleClose(rfq.id, rfq.rfqCode)}
                              title="Close RFQ"
                              className="hover:text-amber-600 transition"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {perms.canDelete && (
                            <button
                              onClick={() => handleDelete(rfq.id, rfq.rfqCode)}
                              title="Delete RFQ"
                              className="hover:text-rose-600 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {perms.canPrint && (
                            <button
                              onClick={() => navigate(`/purchasing/rfqs/${rfq.id}`)}
                              title="Print RFQ Voucher (Details Page)"
                              className="hover:text-slate-800 dark:text-white transition"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td
                        className="px-2 py-1 whitespace-nowrap font-medium text-blue-700 hover:underline cursor-pointer font-mono"
                        onClick={() => navigate(`/purchasing/rfqs/${rfq.id}`)}
                      >
                        {rfq.rfqCode}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                        {rfq.requisitionNo ? rfq.requisitionNo : 'Direct Sourcing'}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">{rfqDate}</td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">{expectedDate}</td>
                      <td className="px-2 py-1 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold border ${
                            rfq.rfqType === 'Close Method'
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {rfq.rfqType}
                        </span>
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">{rfq.office}</td>
                      <td className="px-2 py-1 text-center whitespace-nowrap font-medium text-slate-800 dark:text-white">
                        {rfq.itemsCount}
                      </td>
                      <td className="px-2 py-1 text-center whitespace-nowrap font-medium text-indigo-700">
                        {rfq.suppliersCount}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold border ${
                            rfq.urgency === 'High' || rfq.urgency === 'Urgent'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          {rfq.urgency}
                        </span>
                      </td>
                      <td className="px-2 py-1 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium border ${
                            rfq.status === 'Approved'
                              ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                              : rfq.status === 'UnderReview'
                              ? 'bg-blue-100 text-blue-700 border-blue-200'
                              : rfq.status === 'Rejected'
                              ? 'bg-rose-100 text-rose-700 border-rose-200'
                              : rfq.status === 'Closed'
                              ? 'bg-slate-100 dark:bg-[#31363c] text-slate-700 dark:text-[#ced4da] border-slate-200 dark:border-[#2a2f34]'
                              : 'bg-amber-100 text-amber-700 border-amber-200'
                          }`}
                        >
                          {rfq.status}
                        </span>
                        {(rfq.status === 'Pending' || rfq.status === 'UnderReview' || rfq.status === 'Draft') && (rfq.totalApprovalSteps || 1) > 1 && (
                          <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">
                            Step {rfq.currentApprovalStep || 1}/{rfq.totalApprovalSteps} • {rfq.currentApproverRole || 'Approver'}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        <div className="flex items-center justify-end gap-6 px-3 py-1.5 bg-white dark:bg-[#262a2f] border-t border-slate-200 dark:border-[#2a2f34] text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="border border-slate-300 dark:border-[#2a2f34] rounded px-1.5 py-0.5 text-xs bg-white dark:bg-[#262a2f] text-slate-700 dark:text-[#ced4da]"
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
              className="p-1 rounded hover:bg-slate-100 dark:bg-[#31363c] disabled:opacity-40 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1 rounded hover:bg-slate-100 dark:bg-[#31363c] disabled:opacity-40 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* CREATE / EDIT RFQ MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-[#262a2f] w-full max-w-5xl rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xl max-h-[92vh] flex flex-col my-auto text-slate-800 dark:text-white">
            {/* Modal Header */}
            <div className="p-4 bg-[#f8fafc] dark:bg-[#1a1d21] border-b border-slate-200 dark:border-[#2a2f34] flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  {editingRfqId ? 'Edit RFQ' : 'Create Request For Quotation (RFQ)'}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Specify sourcing parameters, invite multiple suppliers, and set submission rules.
                </p>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSubmitForm} className="overflow-y-auto p-4 space-y-4 text-xs">
              {/* Checkbox Options */}
              <div className="flex flex-wrap items-center gap-6 p-3 bg-slate-50 dark:bg-[#1f2226] rounded border border-slate-200 dark:border-[#2a2f34]">
                <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-[#ced4da] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createFromSalesOrder}
                    onChange={(e) => setCreateFromSalesOrder(e.target.checked)}
                    className="rounded border-slate-300 dark:border-[#2a2f34] text-blue-600 focus:ring-blue-500"
                  />
                  Create From Sales Order
                </label>

                <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-[#ced4da] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createFromRequisition}
                    onChange={(e) => setCreateFromRequisition(e.target.checked)}
                    className="rounded border-slate-300 dark:border-[#2a2f34] text-blue-600 focus:ring-blue-500"
                  />
                  Create From Requisition
                </label>

                {createFromRequisition && (
                  <div className="flex-1 min-w-[240px]">
                    <select
                      value={selectedPrId}
                      onChange={(e) => setSelectedPrId(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)]"
                    >
                      <option value="">-- Select Approved Requisition --</option>
                      {requisitionsDropdown.map((pr) => (
                        <option key={pr.id} value={pr.id}>
                          {pr.requisitionNo} - {pr.department} (Est. {pr.totalEstimated} BDT)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Main Fields Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    RFQ Type *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRfqType('Open Method')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded border text-center transition ${
                        rfqType === 'Open Method'
                          ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                          : 'bg-white dark:bg-[#262a2f] text-slate-700 dark:text-[#ced4da] border-slate-300 dark:border-[#2a2f34] hover:bg-slate-50 dark:bg-[#1f2226]'
                      }`}
                    >
                      Open Method
                    </button>
                    <button
                      type="button"
                      onClick={() => setRfqType('Close Method')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded border text-center transition ${
                        rfqType === 'Close Method'
                          ? 'bg-purple-600 text-white border-purple-600'
                          : 'bg-white dark:bg-[#262a2f] text-slate-700 dark:text-[#ced4da] border-slate-300 dark:border-[#2a2f34] hover:bg-slate-50 dark:bg-[#1f2226]'
                      }`}
                    >
                      Close Method
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Item Type *
                  </label>
                  <select
                    value={itemType}
                    onChange={(e) => setItemType(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  >
                    <option value="Inventory Item">Inventory Item</option>
                    <option value="Asset Item">Asset Item</option>
                    <option value="Service Item">Service Item</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Office *
                  </label>
                  <input
                    type="text"
                    value={office}
                    onChange={(e) => setOffice(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Urgency
                  </label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  >
                    <option value="Normal">Normal</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              {/* Close Method Datetime Pickers */}
              {rfqType === 'Close Method' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-purple-50 border border-purple-200 rounded">
                  <div>
                    <label className="block text-[11px] font-bold text-purple-900 mb-1">
                      Tender Open Date Time *
                    </label>
                    <input
                      type="datetime-local"
                      value={tenderOpenDateTime}
                      onChange={(e) => setTenderOpenDateTime(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-purple-300 rounded text-slate-800 dark:text-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-purple-900 mb-1">
                      Submission Deadline Date Time *
                    </label>
                    <input
                      type="datetime-local"
                      value={submissionDateTime}
                      onChange={(e) => setSubmissionDateTime(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-purple-300 rounded text-slate-800 dark:text-white text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Commercial Terms Row */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Expected Delivery Date
                  </label>
                  <input
                    type="date"
                    value={expectedDate}
                    onChange={(e) => setExpectedDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  >
                    <option value="BDT">BDT (৳)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Minimum Suppliers Required
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={minimumSupplier}
                    onChange={(e) => setMinimumSupplier(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Shipping / Delivery Address
                  </label>
                  <input
                    type="text"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  />
                </div>
              </div>

              {/* Multi-Select Invited Suppliers (Chips) */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Invited Suppliers ({selectedSuppliers.length} selected)
                </label>
                <div className="flex flex-wrap gap-1.5 p-2.5 bg-slate-50 dark:bg-[#1f2226] rounded border border-slate-200 dark:border-[#2a2f34] min-h-[44px]">
                  {suppliers.map((sup) => {
                    const isSelected = selectedSuppliers.includes(sup.id);
                    return (
                      <button
                        type="button"
                        key={sup.id}
                        onClick={() => handleToggleSupplier(sup.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition ${
                          isSelected
                            ? 'bg-[var(--color-primary)] text-white'
                            : 'bg-white dark:bg-[#262a2f] text-slate-700 dark:text-[#ced4da] border border-slate-300 dark:border-[#2a2f34] hover:border-blue-400'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                        {sup.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Purpose & Terms & Conditions */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Purpose / Justification
                  </label>
                  <textarea
                    rows={2}
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="Procurement justification..."
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Terms And Conditions
                  </label>
                  <textarea
                    rows={2}
                    value={termsAndConditions}
                    onChange={(e) => setTermsAndConditions(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Acceptance Criteria
                  </label>
                  <textarea
                    rows={2}
                    value={acceptanceCriteria}
                    onChange={(e) => setAcceptanceCriteria(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  />
                </div>
              </div>

              {/* Line Items Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-blue-600" />
                    Requested Items List ({items.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddItemRow}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded text-xs font-semibold transition"
                  >
                    <Plus className="w-3 h-3" />
                    Add Item
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-200 dark:border-[#2a2f34] rounded">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34] text-[10px]">
                        <th className="py-1 px-2 w-10 text-center">SL</th>
                        <th className="py-1 px-2 min-w-[200px]">Product / Item *</th>
                        <th className="py-1 px-2 w-28">Quantity *</th>
                        <th className="py-1 px-2 w-24">UoM</th>
                        <th className="py-1 px-2 min-w-[150px]">Brand</th>
                        <th className="py-1 px-2 min-w-[200px]">Specification / Description</th>
                        <th className="py-1 px-2 w-12 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-[#2a2f34]">
                      {items.map((row, idx) => (
                        <tr key={idx} className="hover:bg-blue-50/30">
                          <td className="py-1 px-2 text-center text-slate-400 font-medium">{idx + 1}</td>
                          <td className="py-1 px-2">
                            <select
                              value={row.productId}
                              onChange={(e) => handleItemChange(idx, 'productId', e.target.value)}
                              className="w-full px-2 py-1 text-xs bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white"
                            >
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.code ? `[${p.code}] ` : ''}{p.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-1 px-2">
                            <input
                              type="number"
                              min="1"
                              value={row.quantity}
                              onChange={(e) => handleItemChange(idx, 'quantity', Number(e.target.value))}
                              className="w-full px-2 py-1 text-xs bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white text-right"
                            />
                          </td>
                          <td className="py-1 px-2">
                            <input
                              type="text"
                              value={row.uom}
                              onChange={(e) => handleItemChange(idx, 'uom', e.target.value)}
                              className="w-full px-2 py-1 text-xs bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white"
                            />
                          </td>
                          <td className="py-1 px-2">
                            <input
                              type="text"
                              value={row.brand || ''}
                              onChange={(e) => handleItemChange(idx, 'brand', e.target.value)}
                              placeholder="e.g. Dell / HP"
                              className="w-full px-2 py-1 text-xs bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white"
                            />
                          </td>
                          <td className="py-1 px-2">
                            <input
                              type="text"
                              value={row.specification || ''}
                              onChange={(e) => handleItemChange(idx, 'specification', e.target.value)}
                              placeholder="Detailed specifications"
                              className="w-full px-2 py-1 text-xs bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white"
                            />
                          </td>
                          <td className="py-1 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(idx)}
                              className="p-1 text-rose-500 hover:text-rose-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="pt-3 border-t border-slate-200 dark:border-[#2a2f34] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:bg-[#31363c] rounded border border-slate-300 dark:border-[#2a2f34] transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-5 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white rounded text-xs font-semibold shadow-xs transition disabled:opacity-50"
                >
                  {isCreating || isUpdating ? 'Saving...' : 'Save & Publish RFQ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW RFQ POPUP MODAL */}
      {/* ========================================================================= */}
      {viewingRfqId && viewRfqDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[92vh] flex flex-col my-auto text-slate-800 dark:text-slate-200 text-xs">
            {/* Header */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-800 dark:text-white">Request For Quotation Details</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                  {viewRfqDetail.rfqCode}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate(`/purchasing/rfqs/${viewRfqDetail.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-2xs transition"
                  title="Open Printable Details Page"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Voucher (Details Page)</span>
                </button>
                <button
                  onClick={() => setViewingRfqId(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="overflow-y-auto p-5 space-y-4">
              {/* Top Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">RFQ Date</span>
                  <span className="font-bold text-slate-800 dark:text-white">
                    {new Date(viewRfqDetail.rfqDate).toLocaleDateString('en-GB')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Expected Delivery</span>
                  <span className="font-bold text-slate-800 dark:text-white">
                    {viewRfqDetail.expectedDate ? new Date(viewRfqDetail.expectedDate).toLocaleDateString('en-GB') : '-'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Tender Method</span>
                  <span className="font-bold text-blue-700 dark:text-blue-400">{viewRfqDetail.rfqType}</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Issuing Office</span>
                  <span className="font-bold text-slate-800 dark:text-white">{viewRfqDetail.office}</span>
                </div>
              </div>

              {/* Invited Suppliers Table */}
              <div className="space-y-1.5">
                <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  Invited Supplier Bidders ({viewRfqDetail.suppliers?.length || 0})
                </h3>
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-[#e9f2fb] dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold border-b border-slate-300 dark:border-slate-700 text-[10px]">
                        <th className="py-1 px-2 w-10 text-center">SL</th>
                        <th className="py-1 px-2">Supplier Name</th>
                        <th className="py-1 px-2">Email</th>
                        <th className="py-1 px-2">Phone</th>
                        <th className="py-1 px-2">Address</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {viewRfqDetail.suppliers?.map((s, idx) => (
                        <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-1 px-2 text-center text-slate-400">{idx + 1}</td>
                          <td className="py-1 px-2 font-semibold text-slate-800 dark:text-white">
                            {s.supplierName}
                          </td>
                          <td className="py-1 px-2 text-slate-600 dark:text-slate-400">{s.email || '-'}</td>
                          <td className="py-1 px-2 text-slate-600 dark:text-slate-400">{s.phone || '-'}</td>
                          <td className="py-1 px-2 text-slate-600 dark:text-slate-400">{s.address || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Requested Items Table */}
              <div className="space-y-1.5">
                <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-blue-600" />
                  Item Requirements & Specifications ({viewRfqDetail.items?.length || 0})
                </h3>
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-[#e9f2fb] dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold border-b border-slate-300 dark:border-slate-700 text-[10px]">
                        <th className="py-1 px-2 w-10 text-center">SL</th>
                        <th className="py-1 px-2">Product Code</th>
                        <th className="py-1 px-2">Product Name</th>
                        <th className="py-1 px-2">Specification</th>
                        <th className="py-1 px-2 text-right">Quantity</th>
                        <th className="py-1 px-2 text-center">UoM</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {viewRfqDetail.items?.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-1 px-2 text-center text-slate-400">{idx + 1}</td>
                          <td className="py-1 px-2 font-mono font-medium text-blue-700 dark:text-blue-400">{item.productCode}</td>
                          <td className="py-1 px-2 font-semibold text-slate-800 dark:text-white">
                            {item.productName}
                          </td>
                          <td className="py-1 px-2 text-slate-600 dark:text-slate-400">{item.specification || item.description || '-'}</td>
                          <td className="py-1 px-2 text-right font-bold text-slate-900 dark:text-white">{item.quantity}</td>
                          <td className="py-1 px-2 text-center text-slate-600 dark:text-slate-400">{item.uom}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Terms and Acceptance */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-200 dark:border-slate-800">
                  <span className="font-bold text-slate-800 dark:text-white block mb-0.5">
                    Terms & Conditions
                  </span>
                  <p className="text-slate-600 dark:text-slate-400 whitespace-pre-line">
                    {viewRfqDetail.termsAndConditions || 'Standard tender commercial terms apply.'}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-200 dark:border-slate-800">
                  <span className="font-bold text-slate-800 dark:text-white block mb-0.5">
                    Acceptance Criteria
                  </span>
                  <p className="text-slate-600 dark:text-slate-400 whitespace-pre-line">
                    {viewRfqDetail.acceptanceCriteria || 'Standard quality and compliance inspection applies.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <button
                onClick={() => navigate(`/purchasing/rfqs/${viewRfqDetail.id}`)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Go to Print RFQ Voucher Details Page</span>
              </button>
              <button
                onClick={() => setViewingRfqId(null)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RfqTenderView;
