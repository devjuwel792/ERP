import React, { useState } from 'react';
import {
  FileText,
  Plus,
  X,
  Search,
  Eye,
  CheckCircle2,
  Calendar,
  Building2,
  Trash2,
  ShieldAlert,
  Package,
  Users,
  Check,
  ChevronRight,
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

export function RfqTenderView() {
  const [search, setSearch] = useState('');
  const [itemTypeFilter, setItemTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingRfqId, setEditingRfqId] = useState<string | null>(null);
  const [viewingRfqId, setViewingRfqId] = useState<string | null>(null);

  // Queries
  const { data: rfqs = [], isLoading, refetch } = useGetRfqsQuery({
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
  const [termsAndConditions, setTermsAndConditions] = useState('1. Delivery within committed lead time.\n2. Payment within 30 days after GRN inspection.\n3. Standard OEM warranty applicable.');
  const [acceptanceCriteria, setAcceptanceCriteria] = useState('Strict adherence to technical specifications and physical inspection pass.');
  const [items, setItems] = useState<CreateRfqLinePayload[]>([]);

  // Fetch PR details when PR selected
  const { data: selectedPrDetail } = useGetPurchaseRequisitionByIdQuery(
    { id: selectedPrId },
    { skip: !selectedPrId }
  );

  // When PR detail loads, auto-populate line items
  React.useEffect(() => {
    if (createFromRequisition && selectedPrDetail && selectedPrDetail.items) {
      const mapped = selectedPrDetail.items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        uom: i.unitName || 'PCS',
        brand: '',
        specification: i.productName,
        description: i.note || i.productName,
      }));
      setItems(mapped);
      if (selectedPrDetail.note) {
        setPurpose(`Requisition Reference: ${selectedPrDetail.requisitionNo} - ${selectedPrDetail.note}`);
      }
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
    setTermsAndConditions('1. Delivery within committed lead time.\n2. Payment within 30 days after GRN inspection.\n3. Standard OEM warranty applicable.');
    setAcceptanceCriteria('Strict adherence to technical specifications and physical inspection pass.');
    setItems([]);
  };

  const handleOpenCreate = () => {
    resetForm();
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
          uom: (first as any).uomName || 'PCS',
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
      alert('Please add at least one item to the RFQ.');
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
        alert('RFQ updated successfully!');
      } else {
        await createRfq(payload).unwrap();
        alert('RFQ created successfully!');
      }
      setIsCreateOpen(false);
      resetForm();
      refetch();
    } catch (err: any) {
      alert(err?.data?.message || 'Failed to save RFQ');
    }
  };

  const handleDelete = async (id: string, code: string) => {
    if (confirm(`Are you sure you want to delete RFQ ${code}?`)) {
      try {
        await deleteRfq(id).unwrap();
        refetch();
      } catch (err: any) {
        alert(err?.data?.message || 'Failed to delete RFQ');
      }
    }
  };

  const handleApprove = async (id: string, code: string) => {
    if (confirm(`Approve RFQ ${code}?`)) {
      try {
        await approveRfq(id).unwrap();
        refetch();
      } catch (err: any) {
        alert(err?.data?.message || 'Failed to approve RFQ');
      }
    }
  };

  const handleClose = async (id: string, code: string) => {
    if (confirm(`Close RFQ ${code}?`)) {
      try {
        await closeRfq(id).unwrap();
        refetch();
      } catch (err: any) {
        alert(err?.data?.message || 'Failed to close RFQ');
      }
    }
  };

  // View Modal Query
  const { data: viewRfqDetail } = useGetRfqByIdQuery(viewingRfqId || '', {
    skip: !viewingRfqId,
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">
            <span>Procurement</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>Tenders & Sourcing</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <FileText className="w-6 h-6" />
            </span>
            Request For Quotation (RFQ)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage sourcing inquiries, open tenders, vendor bidding invitations, and terms compliance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-all shadow-xs hover:shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create RFQ
          </button>
        </div>
      </div>

      {/* Filter Bar (Matching Screenshot 1) */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Item Type <span className="text-rose-500">*</span>
            </label>
            <select
              value={itemTypeFilter}
              onChange={(e) => setItemTypeFilter(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white"
            >
              <option value="all">All Item Types</option>
              <option value="Inventory Item">Inventory Item</option>
              <option value="Asset Item">Asset Item</option>
              <option value="Service Item">Service Item</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white"
            >
              <option value="all">All Status</option>
              <option value="Approved">Approved</option>
              <option value="Closed">Closed</option>
              <option value="Draft">Draft</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              From Date
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              To Date
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Search Code / Purpose
            </label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search RFQ..."
                className="w-full pl-9 pr-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      </div>

      {/* RFQ List Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/50 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4 w-12 text-center">SL</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
                <th className="py-3.5 px-4">RFQ Code</th>
                <th className="py-3.5 px-4">Reference Document</th>
                <th className="py-3.5 px-4">RFQ Date</th>
                <th className="py-3.5 px-4">Expected Date</th>
                <th className="py-3.5 px-4">RFQ Type</th>
                <th className="py-3.5 px-4">Office</th>
                <th className="py-3.5 px-4 text-center">Items</th>
                <th className="py-3.5 px-4 text-center">Suppliers</th>
                <th className="py-3.5 px-4">Urgency</th>
                <th className="py-3.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs text-slate-700 dark:text-slate-300">
              {isLoading ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-400">
                    Loading Request For Quotations...
                  </td>
                </tr>
              ) : rfqs.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-400">
                    No RFQs found matching the filters.
                  </td>
                </tr>
              ) : (
                rfqs.map((rfq, idx) => (
                  <tr
                    key={rfq.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 text-center font-medium text-slate-400">{idx + 1}</td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setViewingRfqId(rfq.id)}
                          title="View Details"
                          className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {rfq.status !== 'Approved' && (
                          <button
                            onClick={() => handleApprove(rfq.id, rfq.rfqCode)}
                            title="Approve RFQ"
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                        {rfq.status !== 'Closed' && (
                          <button
                            onClick={() => handleClose(rfq.id, rfq.rfqCode)}
                            title="Close RFQ"
                            className="p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50 rounded-lg transition-colors cursor-pointer"
                          >
                            <ShieldAlert className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(rfq.id, rfq.rfqCode)}
                          title="Delete RFQ"
                          className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-blue-600 dark:text-blue-400">
                      {rfq.rfqCode}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">
                      {rfq.requisitionNo ? (
                        <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                          {rfq.requisitionNo}
                        </span>
                      ) : (
                        <span className="text-slate-400">Direct Sourcing</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {new Date(rfq.rfqDate).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {rfq.expectedDate ? new Date(rfq.expectedDate).toLocaleDateString() : '-'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                          rfq.rfqType === 'Close Method'
                            ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}
                      >
                        {rfq.rfqType}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{rfq.office}</td>
                    <td className="py-3.5 px-4 text-center font-bold">{rfq.itemsCount}</td>
                    <td className="py-3.5 px-4 text-center font-bold text-purple-600 dark:text-purple-400">
                      {rfq.suppliersCount}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          rfq.urgency === 'High' || rfq.urgency === 'Urgent'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                        }`}
                      >
                        {rfq.urgency}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          rfq.status === 'Approved'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : rfq.status === 'Closed'
                            ? 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {rfq.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE / EDIT RFQ MODAL (Matching Screenshot 2 & 4 & 5) */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 w-full max-w-5xl rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92vh] flex flex-col my-auto">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  {editingRfqId ? 'Edit RFQ' : 'Create Request For Quotation (RFQ)'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Specify sourcing parameters, invite multiple suppliers, and set submission rules.
                </p>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSubmitForm} className="overflow-y-auto p-6 space-y-6">
              {/* Checkbox Options */}
              <div className="flex flex-wrap items-center gap-6 p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800">
                <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createFromSalesOrder}
                    onChange={(e) => setCreateFromSalesOrder(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                  />
                  Create From Sales Order
                </label>

                <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createFromRequisition}
                    onChange={(e) => setCreateFromRequisition(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                  />
                  Create From Requisition
                </label>

                {createFromRequisition && (
                  <div className="flex-1 min-w-[240px]">
                    <select
                      value={selectedPrId}
                      onChange={(e) => setSelectedPrId(e.target.value)}
                      className="w-full px-3.5 py-1.5 text-sm bg-white dark:bg-slate-800 border border-blue-300 dark:border-blue-700 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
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
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    RFQ Type <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRfqType('Open Method')}
                      className={`px-3 py-2 text-xs font-bold rounded-xl border text-center transition-all cursor-pointer ${
                        rfqType === 'Open Method'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      Open Method
                    </button>
                    <button
                      type="button"
                      onClick={() => setRfqType('Close Method')}
                      className={`px-3 py-2 text-xs font-bold rounded-xl border text-center transition-all cursor-pointer ${
                        rfqType === 'Close Method'
                          ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      Close Method
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Item Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={itemType}
                    onChange={(e) => setItemType(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  >
                    <option value="Inventory Item">Inventory Item</option>
                    <option value="Asset Item">Asset Item</option>
                    <option value="Service Item">Service Item</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Office <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={office}
                    onChange={(e) => setOffice(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Urgency
                  </label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800/40 rounded-2xl">
                  <div>
                    <label className="block text-xs font-bold text-purple-900 dark:text-purple-200 mb-1.5">
                      Tender Open Date Time <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      value={tenderOpenDateTime}
                      onChange={(e) => setTenderOpenDateTime(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 border border-purple-300 dark:border-purple-700 rounded-xl text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-purple-900 dark:text-purple-200 mb-1.5">
                      Submission Deadline Date Time <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      value={submissionDateTime}
                      onChange={(e) => setSubmissionDateTime(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 border border-purple-300 dark:border-purple-700 rounded-xl text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              )}

              {/* Commercial Terms Row */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Expected Delivery Date
                  </label>
                  <input
                    type="date"
                    value={expectedDate}
                    onChange={(e) => setExpectedDate(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  >
                    <option value="BDT">BDT (৳)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Minimum Suppliers Required
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={minimumSupplier}
                    onChange={(e) => setMinimumSupplier(Number(e.target.value))}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Shipping / Delivery Address
                  </label>
                  <input
                    type="text"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Multi-Select Invited Suppliers (Chips) */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Invited Suppliers ({selectedSuppliers.length} selected)
                </label>
                <div className="flex flex-wrap gap-2 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 min-h-[48px]">
                  {suppliers.map((sup) => {
                    const isSelected = selectedSuppliers.includes(sup.id);
                    return (
                      <button
                        type="button"
                        key={sup.id}
                        onClick={() => handleToggleSupplier(sup.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-blue-400'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                        {sup.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Purpose & Terms & Conditions */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Purpose / Justification
                  </label>
                  <textarea
                    rows={3}
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="Procurement justification..."
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Terms And Conditions
                  </label>
                  <textarea
                    rows={3}
                    value={termsAndConditions}
                    onChange={(e) => setTermsAndConditions(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Acceptance Criteria
                  </label>
                  <textarea
                    rows={3}
                    value={acceptanceCriteria}
                    onChange={(e) => setAcceptanceCriteria(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Line Items Table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Package className="w-4 h-4 text-blue-600" />
                    Requested Items List ({items.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddItemRow}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 hover:bg-blue-100 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Item
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
                        <th className="py-2.5 px-3 w-10 text-center">SL</th>
                        <th className="py-2.5 px-3 min-w-[200px]">Product / Item *</th>
                        <th className="py-2.5 px-3 w-28">Quantity *</th>
                        <th className="py-2.5 px-3 w-24">UoM</th>
                        <th className="py-2.5 px-3 min-w-[150px]">Brand</th>
                        <th className="py-2.5 px-3 min-w-[200px]">Specification / Description</th>
                        <th className="py-2.5 px-3 w-12 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {items.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                          <td className="py-2 px-3 text-center text-slate-400 font-medium">{idx + 1}</td>
                          <td className="py-2 px-3">
                            <select
                              value={row.productId}
                              onChange={(e) => handleItemChange(idx, 'productId', e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            >
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.code ? `[${p.code}] ` : ''}{p.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min="1"
                              value={row.quantity}
                              onChange={(e) => handleItemChange(idx, 'quantity', Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white text-right"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={row.uom}
                              onChange={(e) => handleItemChange(idx, 'uom', e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={row.brand || ''}
                              onChange={(e) => handleItemChange(idx, 'brand', e.target.value)}
                              placeholder="e.g. Dell / HP"
                              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={row.specification || ''}
                              onChange={(e) => handleItemChange(idx, 'specification', e.target.value)}
                              placeholder="Detailed specifications"
                              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            />
                          </td>
                          <td className="py-2 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(idx)}
                              className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-md transition-colors"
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
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-5 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
                >
                  {isCreating || isUpdating ? 'Saving...' : 'Save & Publish RFQ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW RFQ MODAL (Matching Screenshot 3) */}
      {viewingRfqId && viewRfqDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92vh] flex flex-col my-auto">
            {/* Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                  {viewRfqDetail.rfqCode}
                </span>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                  Request For Quotation Details
                </h2>
              </div>
              <button
                onClick={() => setViewingRfqId(null)}
                className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="overflow-y-auto p-6 space-y-6">
              {/* Top Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400 block mb-0.5">RFQ Date</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {new Date(viewRfqDetail.rfqDate).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Expected Receive Date</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {viewRfqDetail.expectedDate ? new Date(viewRfqDetail.expectedDate).toLocaleDateString() : '-'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Method</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">{viewRfqDetail.rfqType}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Office</span>
                  <span className="font-bold text-slate-900 dark:text-white">{viewRfqDetail.office}</span>
                </div>
              </div>

              {/* Invited Suppliers Table */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-purple-600" />
                  Supplier Lists ({viewRfqDetail.suppliers?.length || 0})
                </h3>
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold uppercase text-[10px]">
                        <th className="py-2.5 px-3 w-10 text-center">SL</th>
                        <th className="py-2.5 px-3">Supplier Name</th>
                        <th className="py-2.5 px-3">Email</th>
                        <th className="py-2.5 px-3">Phone</th>
                        <th className="py-2.5 px-3">Address</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                      {viewRfqDetail.suppliers?.map((s, idx) => (
                        <tr key={s.id}>
                          <td className="py-2 px-3 text-center text-slate-400">{idx + 1}</td>
                          <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">
                            {s.supplierName}
                          </td>
                          <td className="py-2 px-3 text-slate-500">{s.email || '-'}</td>
                          <td className="py-2 px-3 text-slate-500">{s.phone || '-'}</td>
                          <td className="py-2 px-3 text-slate-500">{s.address || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Requested Items Table */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-blue-600" />
                  ITEM LIST ({viewRfqDetail.items?.length || 0})
                </h3>
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold uppercase text-[10px]">
                        <th className="py-2.5 px-3 w-10 text-center">SL</th>
                        <th className="py-2.5 px-3">Product Code</th>
                        <th className="py-2.5 px-3">Product Name</th>
                        <th className="py-2.5 px-3">Brand</th>
                        <th className="py-2.5 px-3">Specification</th>
                        <th className="py-2.5 px-3 text-right">Quantity</th>
                        <th className="py-2.5 px-3 text-center">UoM</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                      {viewRfqDetail.items?.map((item, idx) => (
                        <tr key={item.id}>
                          <td className="py-2 px-3 text-center text-slate-400">{idx + 1}</td>
                          <td className="py-2 px-3 font-mono font-medium text-blue-600">{item.productCode}</td>
                          <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">
                            {item.productName}
                          </td>
                          <td className="py-2 px-3">{item.brand || '-'}</td>
                          <td className="py-2 px-3 text-slate-500">{item.specification || item.description || '-'}</td>
                          <td className="py-2 px-3 text-right font-bold">{item.quantity}</td>
                          <td className="py-2 px-3 text-center">{item.uom}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Terms and Acceptance */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <span className="font-bold text-slate-900 dark:text-white block mb-1">
                    Terms & Conditions
                  </span>
                  <p className="text-slate-600 dark:text-slate-300 whitespace-pre-line">
                    {viewRfqDetail.termsAndConditions || 'No specific terms specified.'}
                  </p>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <span className="font-bold text-slate-900 dark:text-white block mb-1">
                    Acceptance Criteria
                  </span>
                  <p className="text-slate-600 dark:text-slate-300 whitespace-pre-line">
                    {viewRfqDetail.acceptanceCriteria || 'Standard inspection applies.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                onClick={() => setViewingRfqId(null)}
                className="px-5 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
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
