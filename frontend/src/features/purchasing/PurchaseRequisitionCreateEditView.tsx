import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Save,
  Trash2,
  Package,
  Layers,
  Building2,
  Calendar,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import {
  useGetPurchaseRequisitionByIdQuery,
  useCreatePurchaseRequisitionFullMutation,
  useUpdatePurchaseRequisitionFullMutation,
  type CreatePurchaseRequisitionLinePayload,
} from './purchasingApi';
import {
  useGetProductsDropdownQuery,
  useGetProductTypesQuery,
  useGetUnitsDropdownQuery,
  useGetProductVariantsQuery,
  useCreateProductVariantMutation,
} from '../product-management/productManagementApi';
import {
  useGetWarehousesQuery,
  useGetBranchesQuery,
  useGetDepartmentsQuery,
} from '../organization/organizationApi';
import { useToast } from '../../context/ToastContext';
import { SearchableSelect, type SelectOption } from '../../components/ui/SearchableSelect';

interface FormItem {
  id?: string;
  productId: string;
  productName: string;
  productVariantId?: string;
  variantName?: string;
  quantity: number;
  unitId?: string;
  unitName: string;
  estimatedPrice: number;
  lineTotal: number;
  note?: string;
}

interface ProductVariantCellProps {
  productId: string;
  productName: string;
  variantId?: string;
  onSelect: (variantId: string, variantName: string, costPrice?: number) => void;
}

function ProductVariantCell({ productId, productName, variantId, onSelect }: ProductVariantCellProps) {
  const toast = useToast();
  const { data: variants = [], isFetching } = useGetProductVariantsQuery(productId, { skip: !productId });
  const [createVariant, { isLoading: isSaving }] = useCreateProductVariantMutation();
  const [showAddModal, setShowAddModal] = useState(false);
  const [variantName, setVariantName] = useState('');
  const [sku, setSku] = useState('');
  const [costPrice, setCostPrice] = useState('');

  const variantOptions = useMemo<SelectOption[]>(
    () =>
      variants.map((v) => ({
        value: v.id,
        label: v.variantName,
        sublabel: v.sku || undefined,
      })),
    [variants]
  );

  const handleCreate = async () => {
    if (!variantName.trim()) {
      toast.error('Variant name is required.');
      return;
    }
    try {
      const created = await createVariant({
        productId,
        variantName: variantName.trim(),
        sku: sku.trim() || undefined,
        costPrice: costPrice ? Number(costPrice) : undefined,
      }).unwrap();
      toast.success(`Variant "${created.variantName}" added.`);
      onSelect(created.id, created.variantName, created.costPrice);
      setVariantName('');
      setSku('');
      setCostPrice('');
      setShowAddModal(false);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to add variant');
    }
  };

  if (!productId) {
    return (
      <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">
        Select product first
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <div className="flex-1 min-w-[140px]">
        <SearchableSelect
          size="sm"
          options={variantOptions}
          value={variantId || ''}
          onChange={(val) => {
            const v = variants.find((x) => x.id === val);
            onSelect(val, v?.variantName || '', v?.costPrice);
          }}
          isLoading={isFetching}
          placeholder={variants.length > 0 ? 'Select Variant...' : 'No variant (optional)'}
          searchPlaceholder="Search variant..."
          isClearable
        />
      </div>
      <button
        type="button"
        onClick={() => setShowAddModal(true)}
        title="Add New Variant"
        className="p-1.5 bg-slate-100 dark:bg-[#31363c] hover:bg-[var(--color-primary)] hover:text-white text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-[#2a2f34] rounded-lg transition-colors shrink-0"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#262a2f] rounded-xl border border-slate-200 dark:border-[#2a2f34] shadow-xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Add New Variant
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Product: <span className="font-semibold text-slate-700 dark:text-slate-200">{productName}</span>
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Variant Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={variantName}
                  onChange={(e) => setVariantName(e.target.value)}
                  placeholder="e.g., 16GB / Red / 500ml"
                  autoFocus
                  className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Variant SKU (Optional)
                  </label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="Auto if empty"
                    className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Est. Cost Price (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)]"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#2a2f34]">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3 py-1.5 border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#31363c]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreate}
                disabled={isSaving}
                className="px-3 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white rounded-lg text-xs font-semibold disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : 'Save & Select'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function PurchaseRequisitionCreateEditView() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const isEditing = Boolean(id);

  // Server-side search states for DB dropdowns
  const [productSearch, setProductSearch] = useState('');
  const [productTypeFilter, setProductTypeFilter] = useState('');
  const [unitSearch, setUnitSearch] = useState('');
  const [warehouseSearch, setWarehouseSearch] = useState('');
  const [branchSearch, setBranchSearch] = useState('');
  const [departmentSearch, setDepartmentSearch] = useState('');

  // Queries
  const { data: requisitionDetail, isLoading: isLoadingReq } = useGetPurchaseRequisitionByIdQuery(
    { id: id! },
    { skip: !isEditing }
  );

  const { data: productTypes = [] } = useGetProductTypesQuery();
  const { data: productsData, isFetching: isFetchingProducts } = useGetProductsDropdownQuery({
    search: productSearch || undefined,
    productType: productTypeFilter || undefined,
  });
  const products = productsData || [];

  const { data: unitsData, isFetching: isFetchingUnits } = useGetUnitsDropdownQuery({
    search: unitSearch || undefined,
  });
  const units = unitsData || [];

  const { data: warehousesData, isFetching: isFetchingWarehouses } = useGetWarehousesQuery({
    search: warehouseSearch || undefined,
  });
  const warehouses = warehousesData || [];

  const { data: branchesData, isFetching: isFetchingBranches } = useGetBranchesQuery({
    search: branchSearch || undefined,
  });
  const branches = branchesData || [];

  const { data: departmentsData, isFetching: isFetchingDepartments } = useGetDepartmentsQuery({
    search: departmentSearch || undefined,
  });
  const departments = departmentsData || [];

  const branchOptions = useMemo<SelectOption[]>(
    () => branches.map((b) => ({ value: b.id, label: b.name, sublabel: b.code || 'BR' })),
    [branches]
  );

  const departmentOptions = useMemo<SelectOption[]>(
    () => departments.map((d) => ({ value: d.id, label: d.name, sublabel: d.code || 'DEPT' })),
    [departments]
  );

  const warehouseOptions = useMemo<SelectOption[]>(
    () => warehouses.map((w: any) => ({ value: w.id, label: w.name, sublabel: w.code || 'WH' })),
    [warehouses]
  );

  const productTypeOptions = useMemo<SelectOption[]>(
    () => [
      { value: '', label: 'All Product Types (Asset, Inventory, Material, Service)' },
      ...productTypes.map((t) => ({ value: t, label: t })),
    ],
    [productTypes]
  );

  const productOptions = useMemo<SelectOption[]>(
    () =>
      products.map((p) => ({
        value: p.id,
        label: p.name,
        sublabel: [p.sku, p.productType].filter(Boolean).join(' • ') || undefined,
      })),
    [products]
  );

  const unitOptions = useMemo<SelectOption[]>(
    () => units.map((u) => ({ value: u.id, label: u.name })),
    [units]
  );

  // Mutations
  const [createRequisition, { isLoading: isCreating }] = useCreatePurchaseRequisitionFullMutation();
  const [updateRequisition, { isLoading: isUpdating }] = useUpdatePurchaseRequisitionFullMutation();

  // Form State
  const [requisitionNo, setRequisitionNo] = useState('');
  const [requisitionDate, setRequisitionDate] = useState(new Date().toISOString().split('T')[0]);
  const [requiredDate, setRequiredDate] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [branchId, setBranchId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [department, setDepartment] = useState('Information Technology');
  const [warehouseId, setWarehouseId] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [status, setStatus] = useState('Pending');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<FormItem[]>([
    {
      productId: '',
      productName: '',
      quantity: 1,
      unitId: '',
      unitName: 'Pcs',
      estimatedPrice: 0,
      lineTotal: 0,
      note: '',
    },
  ]);

  const generateRequisitionNo = () => {
    const d = new Date();
    const ym = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
    const rand = String(Math.floor(Math.random() * 900) + 100);
    setRequisitionNo(`PR-${ym}-${rand}`);
  };

  useEffect(() => {
    if (!isEditing && !requisitionNo) {
      generateRequisitionNo();
    }
  }, [isEditing]);

  useEffect(() => {
    if (requisitionDetail) {
      setRequisitionNo(requisitionDetail.requisitionNo || '');
      setRequisitionDate(
        requisitionDetail.requisitionDate
          ? new Date(requisitionDetail.requisitionDate).toISOString().split('T')[0]
          : ''
      );
      setRequiredDate(
        requisitionDetail.requiredDate
          ? new Date(requisitionDetail.requiredDate).toISOString().split('T')[0]
          : ''
      );
      setPriority(requisitionDetail.priority || 'Medium');
      setBranchId(requisitionDetail.branchId || '');
      setDepartmentId(requisitionDetail.departmentId || '');
      setDepartment(requisitionDetail.departmentName || requisitionDetail.departmentId || 'General Operations');
      setWarehouseId(requisitionDetail.warehouseId || '');
      setReferenceNumber(requisitionDetail.referenceNumber || '');
      setStatus(requisitionDetail.status || 'Pending');
      setNote(requisitionDetail.note || '');

      if (requisitionDetail.items && requisitionDetail.items.length > 0) {
        setItems(
          requisitionDetail.items.map((i) => {
            const qty = Number(i.quantity) || 1;
            const est = Number(i.estimatedPrice) || 0;
            const total = Number(i.totalEstimated) || Number((qty * est).toFixed(2));
            return {
              id: i.id,
              productId: i.productId,
              productName: i.productName,
              productVariantId: i.productVariantId || undefined,
              variantName: i.variantName || undefined,
              quantity: qty,
              unitId: i.unitId || '',
              unitName: i.unitName || 'Pcs',
              estimatedPrice: est,
              lineTotal: total,
              note: i.note || '',
            };
          })
        );
      }
    }
  }, [requisitionDetail]);

  // Calculations
  const totalEstimated = useMemo(() => {
    return items.reduce(
      (sum, item) => sum + (Number(item.lineTotal) || (Number(item.quantity) || 0) * (Number(item.estimatedPrice) || 0)),
      0
    );
  }, [items]);

  const totalQuantity = useMemo(() => {
    return items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  }, [items]);

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        productId: '',
        productName: '',
        quantity: 1,
        unitId: '',
        unitName: 'Pcs',
        estimatedPrice: 0,
        lineTotal: 0,
        note: '',
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof FormItem, value: any) => {
    setItems((prev) => {
      const next = [...prev];
      const item = { ...next[index], [field]: value };

      if (field === 'productId') {
        const prod = products.find((p) => p.id === value);
        item.productVariantId = undefined;
        item.variantName = undefined;
        if (prod) {
          item.productName = prod.name;
          if (prod.costPrice) item.estimatedPrice = Number(prod.costPrice);
          const matchedUnit =
            (prod.unitId ? units.find((u) => u.id === prod.unitId) : undefined) ??
            (prod.unitSymbol
              ? units.find((u) => u.symbol?.toLowerCase() === prod.unitSymbol?.toLowerCase())
              : undefined) ??
            units.find((u) => u.symbol?.toLowerCase() === 'pcs') ??
            units[0];
          if (matchedUnit) {
            item.unitId = matchedUnit.id;
          } else if (prod.unitId) {
            item.unitId = prod.unitId;
          }
          item.lineTotal = Number(((Number(item.quantity) || 0) * (Number(item.estimatedPrice) || 0)).toFixed(2));
        }
      }

      if (field === 'unitId') {
        const u = units.find((x) => x.id === value);
        if (u) item.unitName = u.name;
      }

      if (field === 'quantity') {
        const qty = Number(value) || 0;
        item.quantity = qty;
        item.lineTotal = Number((qty * (Number(item.estimatedPrice) || 0)).toFixed(2));
      }

      if (field === 'estimatedPrice') {
        const price = Number(value) || 0;
        item.estimatedPrice = price;
        item.lineTotal = Number(((Number(item.quantity) || 0) * price).toFixed(2));
      }

      if (field === 'lineTotal') {
        const total = Number(value) || 0;
        item.lineTotal = total;
        const qty = Number(item.quantity) || 0;
        item.estimatedPrice = qty > 0 ? Number((total / qty).toFixed(2)) : 0;
      }

      next[index] = item;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!requisitionNo.trim()) {
      toast.warning('Please enter or generate a requisition number.');
      return;
    }

    const validItems = items.filter((i) => i.productId && Number(i.quantity) > 0);
    if (validItems.length === 0) {
      toast.warning('Please select at least one product with valid quantity.');
      return;
    }

    const payload = {
      branchId: branchId || undefined,
      departmentId: departmentId || undefined,
      department: department || undefined,
      warehouseId: warehouseId || undefined,
      requisitionNo: requisitionNo.trim(),
      requisitionDate: requisitionDate ? new Date(requisitionDate).toISOString() : new Date().toISOString(),
      requiredDate: requiredDate ? new Date(requiredDate).toISOString() : undefined,
      priority,
      referenceNumber: referenceNumber || undefined,
      status,
      note,
      items: validItems.map((i) => ({
        productId: i.productId,
        productVariantId: i.productVariantId || undefined,
        quantity: Number(i.quantity),
        estimatedPrice: Number(i.estimatedPrice) || 0,
        unitId: i.unitId || undefined,
        note: i.note,
      })),
    };

    try {
      if (isEditing) {
        await updateRequisition({ id: id!, data: payload }).unwrap();
        toast.success('Purchase requisition updated successfully!');
      } else {
        await createRequisition(payload).unwrap();
        toast.success('Purchase requisition created successfully!');
      }
      navigate('/purchasing/requisitions');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to save purchase requisition');
    }
  };

  if (isLoadingReq) {
    return (
      <div className="p-12 text-center text-slate-500">
        <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm">Loading purchase requisition details...</p>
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
            onClick={() => navigate('/purchasing/requisitions')}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#31363c] rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {isEditing ? 'Edit Purchase Requisition' : 'Add Purchase Requisition'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEditing
                ? `Update requisition ${requisitionNo} indents and specifications`
                : 'Create a new procurement indent for your departmental inventory demands'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/purchasing/requisitions')}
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
            {isEditing ? 'Update Requisition' : 'Create Requisition'}
          </button>
        </div>
      </div>

      {/* Main Form Information Card */}
      <div className="bg-white dark:bg-[#262a2f] p-4 rounded-xl border border-slate-200 dark:border-[#2a2f34] shadow-xs space-y-3.5">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-[#2a2f34] pb-2">
          <Building2 className="w-4 h-4 text-[var(--color-primary)]" /> Requisition Information
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Requisition Number */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Requisition Number <span className="text-rose-500">*</span>
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                required
                value={requisitionNo}
                onChange={(e) => setRequisitionNo(e.target.value)}
                placeholder="PR-YYYYMM-###"
                className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
              />
              {!isEditing && (
                <button
                  type="button"
                  onClick={generateRequisitionNo}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-[#31363c] hover:bg-slate-200 dark:hover:bg-[#383e45] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs font-semibold text-slate-700 dark:text-[#ced4da] transition-colors shrink-0"
                >
                  Generate
                </button>
              )}
            </div>
          </div>

          {/* Requisition Date */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Requisition Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              required
              value={requisitionDate}
              onChange={(e) => setRequisitionDate(e.target.value)}
              className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
            />
          </div>

          {/* Priority */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Priority <span className="text-rose-500">*</span>
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
            >
              <option value="Urgent">Urgent (Immediate Procurement)</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium (Standard)</option>
              <option value="Low">Low Priority</option>
            </select>
          </div>

          {/* Required Delivery Date */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Required Delivery Date
            </label>
            <input
              type="date"
              value={requiredDate}
              onChange={(e) => setRequiredDate(e.target.value)}
              className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
            />
          </div>

          {/* Office / Branch (Searchable) */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Office / Branch
            </label>
            <SearchableSelect
              size="sm"
              options={branchOptions}
              value={branchId}
              onChange={(val) => setBranchId(val)}
              onSearchChange={setBranchSearch}
              isLoading={isFetchingBranches}
              placeholder="Select Branch / Office (Optional)"
              searchPlaceholder="Search branch in DB..."
              isClearable
            />
          </div>

          {/* Department (Searchable) */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Requesting Department
            </label>
            <SearchableSelect
              size="sm"
              options={departmentOptions}
              value={departmentId}
              onChange={(val) => {
                setDepartmentId(val);
                const sel = departments.find((d) => d.id === val);
                if (sel) setDepartment(sel.name);
              }}
              onSearchChange={setDepartmentSearch}
              isLoading={isFetchingDepartments}
              placeholder="Select Department"
              searchPlaceholder="Search department in DB..."
              isClearable
            />
          </div>

          {/* Target Warehouse (Searchable) */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Destination Warehouse
            </label>
            <SearchableSelect
              size="sm"
              options={warehouseOptions}
              value={warehouseId}
              onChange={(val) => setWarehouseId(val)}
              onSearchChange={setWarehouseSearch}
              isLoading={isFetchingWarehouses}
              placeholder="Select Target Warehouse (Optional)"
              searchPlaceholder="Search warehouse in DB..."
              isClearable
            />
          </div>

          {/* Reference Number */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Reference / Project Tracking #
            </label>
            <input
              type="text"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="Optional internal reference"
              className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
            />
          </div>

          {/* Requisition Status */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Requisition Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
            >
              <option value="Draft">Draft</option>
              <option value="Pending">Pending Review</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Note */}
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
            Requisition Notes / Justification
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Explain the operational purpose and justification for this procurement..."
            className="w-full px-3 py-2 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
          />
        </div>
      </div>

      {/* Line Items Card */}
      <div className="bg-white dark:bg-[#262a2f] p-4 rounded-xl border border-slate-200 dark:border-[#2a2f34] shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-[#2a2f34] pb-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-[var(--color-primary)]" /> Requisition Items
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              All database item types supported: Asset, Inventory, Material, Service, etc.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-56">
              <SearchableSelect
                size="sm"
                options={productTypeOptions}
                value={productTypeFilter}
                onChange={(val) => setProductTypeFilter(val)}
                placeholder="All Product Types"
                searchPlaceholder="Filter product type..."
                isClearable
              />
            </div>
            <button
              type="button"
              onClick={handleAddItem}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white rounded-lg text-xs font-semibold transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Add Row
            </button>
          </div>
        </div>

        <div className="overflow-visible">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#2a2f34] bg-slate-50 dark:bg-[#1f2226] text-[11px] font-semibold text-slate-600 dark:text-[#ced4da] uppercase tracking-wider">
                <th className="py-2 px-2.5 min-w-[220px]">Product / Material</th>
                <th className="py-2 px-2.5 min-w-[190px]">Variant</th>
                <th className="py-2 px-2.5 w-24">Qty</th>
                <th className="py-2 px-2.5 w-36">Unit</th>
                <th className="py-2 px-2.5 w-36">Est. Unit Price (৳)</th>
                <th className="py-2 px-2.5 w-36 text-right">Line Total (৳)</th>
                <th className="py-2 px-2.5 min-w-[160px]">Specifications / Note</th>
                <th className="py-2 px-2 w-10 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#2a2f34]">
              {items.map((item, index) => {
                const lineTotal = (Number(item.quantity) || 0) * (Number(item.estimatedPrice) || 0);

                return (
                  <tr key={index} className="hover:bg-slate-50/50 dark:hover:bg-[#31363c]/40">
                    <td className="py-2 px-2.5">
                      <SearchableSelect
                        size="sm"
                        options={productOptions}
                        value={item.productId}
                        onChange={(val) => handleItemChange(index, 'productId', val)}
                        onSearchChange={setProductSearch}
                        isLoading={isFetchingProducts}
                        placeholder="Select Product..."
                        searchPlaceholder="Search product or SKU in DB..."
                      />
                    </td>

                    <td className="py-2 px-2.5">
                      <ProductVariantCell
                        productId={item.productId}
                        productName={item.productName}
                        variantId={item.productVariantId}
                        onSelect={(variantId, vName, vCost) => {
                          setItems((prev) => {
                            const next = [...prev];
                            const current = { ...next[index] };
                            current.productVariantId = variantId || undefined;
                            current.variantName = vName || undefined;
                            if (vCost && Number(vCost) > 0) {
                              current.estimatedPrice = Number(vCost);
                              current.lineTotal = Number(((Number(current.quantity) || 0) * current.estimatedPrice).toFixed(2));
                            }
                            next[index] = current;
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
                        onChange={(e) => handleItemChange(index, 'quantity', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
                      />
                    </td>

                    <td className="py-2 px-2.5">
                      <SearchableSelect
                        size="sm"
                        options={unitOptions}
                        value={item.unitId || ''}
                        onChange={(val) => handleItemChange(index, 'unitId', val)}
                        onSearchChange={setUnitSearch}
                        isLoading={isFetchingUnits}
                        placeholder="Default Unit"
                        searchPlaceholder="Search unit in DB..."
                        isClearable
                      />
                    </td>

                    <td className="py-2 px-2.5">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.estimatedPrice}
                        onChange={(e) => handleItemChange(index, 'estimatedPrice', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
                      />
                    </td>

                    <td className="py-2 px-2.5">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.lineTotal}
                        onChange={(e) => handleItemChange(index, 'lineTotal', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs font-bold text-right text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
                      />
                    </td>

                    <td className="py-2 px-2.5">
                      <input
                        type="text"
                        value={item.note || ''}
                        onChange={(e) => handleItemChange(index, 'note', e.target.value)}
                        placeholder="Item spec / brand requirement..."
                        className="w-full px-3 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
                      />
                    </td>

                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        disabled={items.length <= 1}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-[#31363c] transition-colors disabled:opacity-30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reactive Summary Table (Right Side) and Form Actions (Left Side) */}
      <div className="bg-white dark:bg-[#262a2f] p-4 rounded-xl border border-slate-200 dark:border-[#2a2f34] shadow-xs flex flex-col-reverse sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-center gap-2 w-full sm:w-auto justify-start">
          <button
            type="button"
            onClick={() => navigate('/purchasing/requisitions')}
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
            {isEditing ? 'Update Requisition' : 'Save Requisition'}
          </button>
        </div>

        <div className="w-full sm:w-80 border border-slate-200 dark:border-[#2a2f34] rounded-lg overflow-hidden">
          <table className="w-full text-xs border-collapse">
            <tbody className="divide-y divide-slate-200 dark:divide-[#2a2f34]">
              <tr className="bg-slate-50/60 dark:bg-[#1f2226]/60">
                <td className="py-2 px-3 text-slate-600 dark:text-slate-400 font-medium">Total Line Items</td>
                <td className="py-2 px-3 text-right font-bold text-slate-900 dark:text-white">{items.length}</td>
              </tr>
              <tr className="bg-slate-50/60 dark:bg-[#1f2226]/60">
                <td className="py-2 px-3 text-slate-600 dark:text-slate-400 font-medium">Total Quantity</td>
                <td className="py-2 px-3 text-right font-bold text-slate-900 dark:text-white">{totalQuantity}</td>
              </tr>
              <tr className="bg-slate-100/80 dark:bg-[#1f2226]">
                <td className="py-2.5 px-3 text-slate-800 dark:text-white font-bold">Estimated Grand Total</td>
                <td className="py-2.5 px-3 text-right font-bold text-sm text-emerald-600 dark:text-emerald-400">
                  ৳{totalEstimated.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </form>
  );
}

export default PurchaseRequisitionCreateEditView;

