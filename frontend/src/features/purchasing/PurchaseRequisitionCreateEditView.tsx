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
  useGetUnitsDropdownQuery,
} from '../product-management/productManagementApi';
import {
  useGetWarehousesQuery,
  useGetBranchesQuery,
  useGetDepartmentsQuery,
} from '../organization/organizationApi';
import { useToast } from '../../context/ToastContext';

interface FormItem {
  id?: string;
  productId: string;
  productName: string;
  quantity: number;
  unitId?: string;
  unitName: string;
  estimatedPrice: number;
  note?: string;
}

export function PurchaseRequisitionCreateEditView() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const isEditing = Boolean(id);

  // Queries
  const { data: requisitionDetail, isLoading: isLoadingReq } = useGetPurchaseRequisitionByIdQuery(
    { id: id! },
    { skip: !isEditing }
  );

  const { data: productsData } = useGetProductsDropdownQuery();
  const products = productsData || [];

  const { data: unitsData } = useGetUnitsDropdownQuery();
  const units = unitsData || [];

  const { data: warehousesData } = useGetWarehousesQuery();
  const warehouses = warehousesData || [];

  const { data: branchesData } = useGetBranchesQuery();
  const branches = branchesData || [];

  const { data: departmentsData } = useGetDepartmentsQuery();
  const departments = departmentsData || [];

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
          requisitionDetail.items.map((i) => ({
            id: i.id,
            productId: i.productId,
            productName: i.productName,
            quantity: Number(i.quantity) || 1,
            unitId: i.unitId || '',
            unitName: i.unitName || 'Pcs',
            estimatedPrice: Number(i.estimatedPrice) || 0,
            note: i.note || '',
          }))
        );
      }
    }
  }, [requisitionDetail]);

  // Calculations
  const totalEstimated = useMemo(() => {
    return items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.estimatedPrice) || 0), 0);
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
        if (prod) {
          item.productName = prod.name;
          if (prod.costPrice) item.estimatedPrice = Number(prod.costPrice);
          if (prod.unitId) item.unitId = prod.unitId;
        }
      }

      if (field === 'unitId') {
        const u = units.find((x) => x.id === value);
        if (u) item.unitName = u.name;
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
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/purchasing/requisitions')}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {isEditing ? 'Edit Purchase Requisition' : 'Add Purchase Requisition'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {isEditing
                ? `Update requisition ${requisitionNo} indents and specifications`
                : 'Create a new procurement indent for your departmental inventory demands'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/purchasing/requisitions')}
            className="px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isCreating || isUpdating}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs disabled:opacity-60"
          >
            {isCreating || isUpdating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {isEditing ? 'Update Requisition' : 'Create Requisition'}
          </button>
        </div>
      </div>

      {/* Main Form Information Card */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <Building2 className="w-4 h-4 text-blue-600" /> Requisition Information
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Requisition Number */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Requisition Number <span className="text-rose-500">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={requisitionNo}
                onChange={(e) => setRequisitionNo(e.target.value)}
                placeholder="PR-YYYYMM-###"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {!isEditing && (
                <button
                  type="button"
                  onClick={generateRequisitionNo}
                  className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors shrink-0"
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
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Office / Branch */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Office / Branch
            </label>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Branch / Office (Optional)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code || 'BR'})
                </option>
              ))}
            </select>
          </div>

          {/* Department */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Requesting Department
            </label>
            <select
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                const sel = departments.find((d) => d.id === e.target.value);
                if (sel) setDepartment(sel.name);
              }}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code || 'DEPT'})
                </option>
              ))}
            </select>
          </div>

          {/* Target Warehouse */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Destination Warehouse
            </label>
            <select
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Target Warehouse (Optional)</option>
              {warehouses.map((w: any) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.code || 'WH'})
                </option>
              ))}
            </select>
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
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            className="w-full p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Line Items Card */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-600" /> Requisition Items
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Specify the required catalog products, quantities, and estimated unit rates.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddItem}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Row
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4 min-w-[260px]">Product / Material</th>
                <th className="py-3 px-4 w-32">Qty</th>
                <th className="py-3 px-4 w-36">Unit</th>
                <th className="py-3 px-4 w-40">Est. Unit Price (৳)</th>
                <th className="py-3 px-4 w-44 text-right">Line Total (৳)</th>
                <th className="py-3 px-4 min-w-[180px]">Specifications / Note</th>
                <th className="py-3 px-3 w-12 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item, index) => {
                const lineTotal = (Number(item.quantity) || 0) * (Number(item.estimatedPrice) || 0);

                return (
                  <tr key={index} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <select
                        required
                        value={item.productId}
                        onChange={(e) => handleItemChange(index, 'productId', e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">-- Choose Product --</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} {p.sku ? `(${p.sku})` : ''}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </td>

                    <td className="py-3 px-4">
                      <select
                        value={item.unitId || ''}
                        onChange={(e) => handleItemChange(index, 'unitId', e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Default Unit</option>
                        {units.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.estimatedPrice}
                        onChange={(e) => handleItemChange(index, 'estimatedPrice', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </td>

                    <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white">
                      ৳{lineTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    <td className="py-3 px-4">
                      <input
                        type="text"
                        value={item.note || ''}
                        onChange={(e) => handleItemChange(index, 'note', e.target.value)}
                        placeholder="Item spec / brand requirement..."
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </td>

                    <td className="py-3 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        disabled={items.length <= 1}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-30"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reactive Summary and Form Actions */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex flex-wrap items-center gap-8 text-sm">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-xs">Total Line Items</span>
            <span className="font-bold text-slate-900 dark:text-white text-lg">{items.length}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-xs">Total Quantity</span>
            <span className="font-bold text-slate-900 dark:text-white text-lg">{totalQuantity}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-xs">Estimated Grand Total</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 text-2xl">
              ৳{totalEstimated.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={() => navigate('/purchasing/requisitions')}
            className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isCreating || isUpdating}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs disabled:opacity-60"
          >
            {isCreating || isUpdating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {isEditing ? 'Update Requisition' : 'Save Requisition'}
          </button>
        </div>
      </div>
    </form>
  );
}

export default PurchaseRequisitionCreateEditView;

