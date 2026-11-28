import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Save,
  Trash2,
  Package,
  Building2,
  RefreshCw,
  Users,
  Search,
} from 'lucide-react';
import {
  useGetRfqByIdQuery,
  useCreateRfqMutation,
  useUpdateRfqMutation,
  useGetPurchaseRequisitionsDropdownQuery,
  useGetPurchaseRequisitionByIdQuery,
  useGetSuppliersQuery,
  type CreateRfqPayload,
  type CreateRfqLinePayload,
} from './purchasingApi';
import {
  useGetProductsDropdownQuery,
  useGetUnitsDropdownQuery,
} from '../product-management/productManagementApi';
import { useGetBranchesQuery } from '../organization/organizationApi';
import { useToast } from '../../context/ToastContext';
import { SearchableSelect, type SelectOption } from '../../components/ui/SearchableSelect';
import { ProductVariantSelect } from '../../components/ui/ProductVariantSelect';

export function RfqCreateEditView() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const isEditing = Boolean(id);

  // Server-side search states for DB dropdowns
  const [productSearch, setProductSearch] = useState('');
  const [unitSearch, setUnitSearch] = useState('');
  const [branchSearch, setBranchSearch] = useState('');
  const [supplierSearch, setSupplierSearch] = useState('');

  // Queries
  const { data: rfqDetail, isLoading: isLoadingRfq } = useGetRfqByIdQuery(id!, { skip: !isEditing });
  const { data: suppliers = [], isFetching: isFetchingSuppliers } = useGetSuppliersQuery({
    search: supplierSearch || undefined,
  });
  const { data: products = [], isFetching: isFetchingProducts } = useGetProductsDropdownQuery({
    search: productSearch || undefined,
  });
  const { data: units = [], isFetching: isFetchingUnits } = useGetUnitsDropdownQuery({
    search: unitSearch || undefined,
  });
  const { data: branches = [], isFetching: isFetchingBranches } = useGetBranchesQuery({
    search: branchSearch || undefined,
  });
  const { data: requisitionsDropdown = [] } = useGetPurchaseRequisitionsDropdownQuery();

  // Mutations
  const [createRfq, { isLoading: isCreating }] = useCreateRfqMutation();
  const [updateRfq, { isLoading: isUpdating }] = useUpdateRfqMutation();

  // Form State — default to linking from Approved PR when creating
  const [createFromRequisition, setCreateFromRequisition] = useState(!isEditing);
  const [selectedPrId, setSelectedPrId] = useState('');
  const [rfqType, setRfqType] = useState<'Open Method' | 'Close Method'>('Open Method');
  const [itemType, setItemType] = useState('Inventory Item');
  const [office, setOffice] = useState('');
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
  const [items, setItems] = useState<CreateRfqLinePayload[]>([
    { productId: '', quantity: 1, uom: 'pcs', brand: '', specification: '', description: '' },
  ]);

  const defaultUom = useMemo(
    () => units.find((u) => u.symbol?.toLowerCase() === 'pcs')?.symbol || units[0]?.symbol || units[0]?.name || 'pcs',
    [units]
  );

  const resolveUomValue = (rawUom?: string | null, unitId?: string | null): string => {
    if (unitId) {
      const byId = units.find((u) => u.id === unitId);
      if (byId) return byId.symbol || byId.name;
    }
    if (rawUom) {
      const target = rawUom.trim().toLowerCase();
      const byText = units.find(
        (u) => u.symbol?.toLowerCase() === target || u.name?.toLowerCase() === target
      );
      if (byText) return byText.symbol || byText.name;
      return rawUom;
    }
    return defaultUom;
  };

  const { data: selectedPrDetail } = useGetPurchaseRequisitionByIdQuery(
    { id: selectedPrId },
    { skip: !selectedPrId || isEditing }
  );

  useEffect(() => {
    if (createFromRequisition && selectedPrDetail?.items) {
      setItems(
        selectedPrDetail.items.map((i) => ({
          productId: i.productId,
          productVariantId: i.productVariantId || undefined,
          variantName: i.variantName || undefined,
          quantity: i.quantity,
          uom: resolveUomValue(i.unitName, (i as any).unitId),
          brand: '',
          specification: i.variantName ? `${i.productName} (${i.variantName})` : i.productName,
          description: i.productName,
        }))
      );
    }
  }, [createFromRequisition, selectedPrDetail, units]);

  useEffect(() => {
    if (rfqDetail) {
      setRfqType((rfqDetail.rfqType as 'Open Method' | 'Close Method') || 'Open Method');
      setItemType(rfqDetail.itemType || 'Inventory Item');
      setOffice(rfqDetail.office || '');
      setUrgency(rfqDetail.urgency || 'Medium');
      setExpectedDate(rfqDetail.expectedDate ? new Date(rfqDetail.expectedDate).toISOString().split('T')[0] : '');
      setCurrency(rfqDetail.currency || 'BDT');
      setMinimumSupplier(rfqDetail.minimumSupplier || 1);
      setShippingAddress(rfqDetail.shippingAddress || '');
      setPurpose(rfqDetail.purpose || '');
      setTermsAndConditions(rfqDetail.termsAndConditions || '');
      setAcceptanceCriteria(rfqDetail.acceptanceCriteria || '');
      if (rfqDetail.requisitionId) {
        setCreateFromRequisition(true);
        setSelectedPrId(rfqDetail.requisitionId);
      }
      if ((rfqDetail as any).suppliers?.length) {
        setSelectedSuppliers((rfqDetail as any).suppliers.map((s: any) => s.supplierId || s.id));
      }
      if (rfqDetail.items?.length) {
        setItems(
          rfqDetail.items.map((i: any) => ({
            productId: i.productId,
            productVariantId: i.productVariantId || undefined,
            variantName: i.variantName || undefined,
            quantity: Number(i.quantity) || 1,
            uom: resolveUomValue(i.uom),
            brand: i.brand || '',
            specification: i.specification || i.productName || '',
            description: i.description || i.productName || '',
          }))
        );
      }
    }
  }, [rfqDetail, units]);

  const branchOptions = useMemo<SelectOption[]>(
    () => branches.map((b) => ({ value: b.name, label: b.name, sublabel: b.code || 'BR' })),
    [branches]
  );

  const prOptions = useMemo<SelectOption[]>(
    () =>
      requisitionsDropdown.map((pr: any) => ({
        value: pr.id,
        label: pr.requisitionNo,
        sublabel: pr.departmentName || pr.status,
      })),
    [requisitionsDropdown]
  );

  const productOptions = useMemo<SelectOption[]>(
    () => products.map((p) => ({ value: p.id, label: p.name, sublabel: p.sku || undefined })),
    [products]
  );

  const unitOptions = useMemo<SelectOption[]>(
    () =>
      units.map((u) => ({
        value: u.symbol || u.name,
        label: u.name,
        sublabel: u.symbol || undefined,
      })),
    [units]
  );

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    [items]
  );

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      { productId: '', quantity: 1, uom: defaultUom, brand: '', specification: '', description: '' },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof CreateRfqLinePayload, value: any) => {
    setItems((prev) => {
      const updated = [...prev];
      if (field === 'productId') {
        const prod = products.find((p) => p.id === value);
        updated[index] = {
          ...updated[index],
          productId: value,
          productVariantId: undefined,
          variantName: undefined,
          specification: prod?.name || '',
          description: prod?.name || '',
          uom: resolveUomValue((prod as any)?.unitSymbol, (prod as any)?.unitId),
        };
      } else {
        updated[index] = { ...updated[index], [field]: value };
      }
      return updated;
    });
  };

  const handleToggleSupplier = (supplierId: string) => {
    setSelectedSuppliers((prev) =>
      prev.includes(supplierId) ? prev.filter((x) => x !== supplierId) : [...prev, supplierId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((i) => i.productId && Number(i.quantity) > 0);
    if (validItems.length === 0) {
      toast.warning('Please select at least one product with valid quantity.');
      return;
    }

    const payload: CreateRfqPayload = {
      requisitionId: createFromRequisition && selectedPrId ? selectedPrId : undefined,
      rfqType,
      itemType,
      office: office || 'Head Office',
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
      items: validItems,
    };

    try {
      if (isEditing) {
        await updateRfq({ id: id!, body: payload }).unwrap();
        toast.success('RFQ updated successfully!');
      } else {
        await createRfq(payload).unwrap();
        toast.success('RFQ created successfully!');
      }
      navigate('/purchasing/rfqs');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to save RFQ');
    }
  };

  if (isLoadingRfq) {
    return (
      <div className="p-12 text-center text-slate-500 dark:text-slate-400">
        <div className="inline-block w-7 h-7 border-4 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin mb-2" />
        <p className="text-xs">Loading RFQ details...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#262a2f] p-4 rounded-xl border border-slate-200 dark:border-[#2a2f34] shadow-xs">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/purchasing/rfqs')}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#31363c] rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {isEditing ? 'Edit Request For Quotation (RFQ)' : 'Create Request For Quotation (RFQ)'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEditing
                ? `Update tender ${(rfqDetail as any)?.rfqCode || ''} specifications and invited suppliers`
                : 'Issue a new tender / RFQ to invite competitive supplier quotations'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/purchasing/rfqs')}
            className="px-3.5 py-2 border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs font-semibold text-slate-600 dark:text-[#ced4da] hover:bg-slate-100 dark:hover:bg-[#31363c] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isCreating || isUpdating}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white rounded-lg text-xs font-semibold transition-colors shadow-xs disabled:opacity-60"
          >
            {isCreating || isUpdating ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {isEditing ? 'Update RFQ' : 'Create RFQ'}
          </button>
        </div>
      </div>

      {/* Main RFQ Information Card */}
      <div className="bg-white dark:bg-[#262a2f] p-4 rounded-xl border border-slate-200 dark:border-[#2a2f34] shadow-xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-[#2a2f34] pb-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[var(--color-primary)]" /> Tender &amp; RFQ Configuration
          </h2>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-[#ced4da] cursor-pointer">
            <input
              type="checkbox"
              checked={createFromRequisition}
              onChange={(e) => setCreateFromRequisition(e.target.checked)}
              className="rounded border-slate-300 dark:border-[#2a2f34]"
            />
            <span>Link from Approved Purchase Requisition</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {createFromRequisition && (
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Purchase Requisition (PR)
              </label>
              <SearchableSelect
                size="sm"
                options={prOptions}
                value={selectedPrId}
                onChange={(val) => setSelectedPrId(val)}
                placeholder="Select PR..."
                searchPlaceholder="Search PR #..."
                isClearable
              />
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              RFQ Bidding Method
            </label>
            <select
              value={rfqType}
              onChange={(e) => setRfqType(e.target.value as 'Open Method' | 'Close Method')}
              className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
            >
              <option value="Open Method">Open Method</option>
              <option value="Close Method">Close Method (Sealed Tender)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Office / Branch
            </label>
            <SearchableSelect
              size="sm"
              options={branchOptions}
              value={office}
              onChange={(val) => setOffice(val)}
              onSearchChange={setBranchSearch}
              isLoading={isFetchingBranches}
              placeholder="Select Office / Branch..."
              searchPlaceholder="Search office in DB..."
              isClearable
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Item Category Type
            </label>
            <select
              value={itemType}
              onChange={(e) => setItemType(e.target.value)}
              className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
            >
              <option value="Inventory Item">Inventory Item</option>
              <option value="Raw Material">Raw Material</option>
              <option value="Fixed Asset">Fixed Asset</option>
              <option value="Service / Maintenance">Service / Maintenance</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Urgency
            </label>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value)}
              className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Expected Delivery Date
            </label>
            <input
              type="date"
              value={expectedDate}
              onChange={(e) => setExpectedDate(e.target.value)}
              className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          {rfqType === 'Close Method' && (
            <>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Tender Opening Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={tenderOpenDateTime}
                  onChange={(e) => setTenderOpenDateTime(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Submission Deadline
                </label>
                <input
                  type="datetime-local"
                  value={submissionDateTime}
                  onChange={(e) => setSubmissionDateTime(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
                />
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Currency &amp; Min Suppliers
            </label>
            <div className="flex gap-2">
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-1/2 px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
              >
                <option value="BDT">BDT (৳)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
              <input
                type="number"
                min={1}
                value={minimumSupplier}
                onChange={(e) => setMinimumSupplier(Number(e.target.value) || 1)}
                className="w-1/2 px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Shipping / Delivery Address
            </label>
            <input
              type="text"
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>
        </div>

        {/* Purpose & Terms */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Purpose / Remarks
            </label>
            <textarea
              rows={2}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Explain procurement scope or tender instructions..."
              className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Terms &amp; Conditions
            </label>
            <textarea
              rows={2}
              value={termsAndConditions}
              onChange={(e) => setTermsAndConditions(e.target.value)}
              className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>
        </div>
      </div>

      {/* Invited Suppliers Card (DB Searchable) */}
      <div className="bg-white dark:bg-[#262a2f] p-4 rounded-xl border border-slate-200 dark:border-[#2a2f34] shadow-xs space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-[#2a2f34] pb-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--color-primary)]" /> Invite Suppliers ({selectedSuppliers.length} selected)
          </h2>
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search suppliers in DB..."
              value={supplierSearch}
              onChange={(e) => setSupplierSearch(e.target.value)}
              className="w-full pl-3 pr-8 py-1 text-xs bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
            />
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 max-h-36 overflow-y-auto p-1">
          {isFetchingSuppliers ? (
            <p className="text-xs text-slate-400 col-span-full py-2">Searching suppliers in database...</p>
          ) : (
            suppliers.map((s) => {
              const checked = selectedSuppliers.includes(s.id);
              return (
                <label
                  key={s.id}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition ${
                    checked
                      ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)] font-semibold'
                      : 'bg-slate-50 dark:bg-[#1f2226] border-slate-200 dark:border-[#2a2f34] text-slate-700 dark:text-[#ced4da]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleSupplier(s.id)}
                    className="rounded"
                  />
                  <span className="truncate">{s.name}</span>
                </label>
              );
            })
          )}
        </div>
      </div>

      {/* Line Items Card */}
      <div className="bg-white dark:bg-[#262a2f] p-4 rounded-xl border border-slate-200 dark:border-[#2a2f34] shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#2a2f34] pb-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Package className="w-4 h-4 text-[var(--color-primary)]" /> RFQ Item Specifications
          </h2>
          <button
            type="button"
            onClick={handleAddItem}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white rounded-lg text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Row
          </button>
        </div>

        <div className="overflow-visible">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#2a2f34] bg-slate-50 dark:bg-[#1f2226] text-[11px] font-semibold text-slate-600 dark:text-[#ced4da] uppercase">
                <th className="py-2 px-2.5 min-w-[210px]">Product / Material</th>
                <th className="py-2 px-2.5 min-w-[180px]">Variant</th>
                <th className="py-2 px-2.5 w-24">Qty</th>
                <th className="py-2 px-2.5 w-28">UoM</th>
                <th className="py-2 px-2.5 w-36">Preferred Brand</th>
                <th className="py-2 px-2.5 min-w-[180px]">Technical Specification</th>
                <th className="py-2 px-2 w-10 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#2a2f34]">
              {items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-2 px-2.5">
                    <SearchableSelect
                      size="sm"
                      options={productOptions}
                      value={item.productId}
                      onChange={(val) => handleItemChange(idx, 'productId', val)}
                      onSearchChange={setProductSearch}
                      isLoading={isFetchingProducts}
                      placeholder="Select Product..."
                      searchPlaceholder="Search product in DB..."
                    />
                  </td>
                  <td className="py-2 px-2.5">
                    <ProductVariantSelect
                      productId={item.productId}
                      productName={products.find((p) => p.id === item.productId)?.name}
                      variantId={item.productVariantId}
                      onSelect={(variantId, vName) => {
                        setItems((prev) => {
                          const next = [...prev];
                          next[idx] = {
                            ...next[idx],
                            productVariantId: variantId || undefined,
                            variantName: vName || undefined,
                          };
                          return next;
                        });
                      }}
                    />
                  </td>
                  <td className="py-2 px-2.5">
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={item.quantity}
                      onChange={(e) => handleItemChange(idx, 'quantity', parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
                    />
                  </td>
                  <td className="py-2 px-2.5">
                    <SearchableSelect
                      size="sm"
                      options={unitOptions}
                      value={item.uom || ''}
                      onChange={(val) => handleItemChange(idx, 'uom', val)}
                      onSearchChange={setUnitSearch}
                      isLoading={isFetchingUnits}
                      placeholder="Select Unit..."
                      searchPlaceholder="Search unit in DB..."
                    />
                  </td>
                  <td className="py-2 px-2.5">
                    <input
                      type="text"
                      value={item.brand || ''}
                      onChange={(e) => handleItemChange(idx, 'brand', e.target.value)}
                      placeholder="Any / Brand"
                      className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
                    />
                  </td>
                  <td className="py-2 px-2.5">
                    <input
                      type="text"
                      value={item.specification || ''}
                      onChange={(e) => handleItemChange(idx, 'specification', e.target.value)}
                      placeholder="Technical specs..."
                      className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
                    />
                  </td>
                  <td className="py-2 px-2 text-center">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      disabled={items.length <= 1}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-[#31363c] disabled:opacity-30"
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

      {/* Right-Side Summary Table & Left-Side Actions */}
      <div className="bg-white dark:bg-[#262a2f] p-4 rounded-xl border border-slate-200 dark:border-[#2a2f34] shadow-xs flex flex-col-reverse sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-center gap-2 w-full sm:w-auto justify-start">
          <button
            type="button"
            onClick={() => navigate('/purchasing/rfqs')}
            className="px-4 py-2 border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs font-semibold text-slate-600 dark:text-[#ced4da] hover:bg-slate-100 dark:hover:bg-[#31363c] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isCreating || isUpdating}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white rounded-lg text-xs font-semibold transition-colors shadow-xs disabled:opacity-60"
          >
            {isCreating || isUpdating ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {isEditing ? 'Update RFQ' : 'Save RFQ'}
          </button>
        </div>

        <div className="w-full sm:w-80 border border-slate-200 dark:border-[#2a2f34] rounded-lg overflow-hidden">
          <table className="w-full text-xs border-collapse">
            <tbody className="divide-y divide-slate-200 dark:divide-[#2a2f34]">
              <tr className="bg-slate-50/60 dark:bg-[#1f2226]/60">
                <td className="py-1.5 px-3 text-slate-600 dark:text-slate-400 font-medium">Total Line Items</td>
                <td className="py-1.5 px-3 text-right font-bold text-slate-900 dark:text-white">{items.length}</td>
              </tr>
              <tr className="bg-slate-50/60 dark:bg-[#1f2226]/60">
                <td className="py-1.5 px-3 text-slate-600 dark:text-slate-400 font-medium">Total Quantity</td>
                <td className="py-1.5 px-3 text-right font-bold text-slate-900 dark:text-white">{totalQuantity}</td>
              </tr>
              <tr className="bg-slate-100/80 dark:bg-[#1f2226]">
                <td className="py-2 px-3 text-slate-800 dark:text-white font-bold">Invited Suppliers</td>
                <td className="py-2 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                  {selectedSuppliers.length} Vendors ({rfqType})
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </form>
  );
}

export default RfqCreateEditView;
