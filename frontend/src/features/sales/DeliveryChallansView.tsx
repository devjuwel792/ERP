import React, { useState, useMemo } from 'react';
import {
  useGetDeliveryChallansQuery,
  useCreateDeliveryChallanMutation,
  useUpdateDeliveryChallanMutation,
  useDeleteDeliveryChallanMutation,
} from './salesApi';
import { useConfirm } from '../../context/ConfirmContext';
import {
  Truck,
  Plus,
  X,
  Search,
  Printer,
  CheckCircle2,
  AlertCircle,
  Clock,
  Package,
  Download,
  ChevronLeft,
  ChevronRight,
  Eye,
  AlertTriangle,
  Edit,
  Trash2,
} from 'lucide-react';

export interface DeliveryChallan {
  id: string;
  challanNo: string;
  soReference: string;
  customerName: string;
  dispatchDate: string;
  vehicleNo: string;
  driverName: string;
  driverPhone: string;
  itemsCount: number;
  totalWeight: string;
  podStatus: 'Signed' | 'InTransit' | 'Pending' | 'Returned';
  destination: string;
}

const SEED_CHALLANS: DeliveryChallan[] = [
  { id: 'CH001', challanNo: 'DC-2026-0101', soReference: 'SO-2026-0501', customerName: 'Apex Technologies Corp.', dispatchDate: '2026-11-13', vehicleNo: 'DHA-TA-11-4091', driverName: 'Kamrul Islam', driverPhone: '01711-234567', itemsCount: 8, totalWeight: '125 kg', podStatus: 'Signed', destination: 'Gulshan, Dhaka' },
  { id: 'CH002', challanNo: 'DC-2026-0102', soReference: 'SO-2026-0502', customerName: 'Bengal Pharma Ltd.', dispatchDate: '2026-11-13', vehicleNo: 'CTG-BA-22-7812', driverName: 'Rafiqul Haque', driverPhone: '01812-345678', itemsCount: 4, totalWeight: '48 kg', podStatus: 'InTransit', destination: 'Chittagong Port Area' },
  { id: 'CH003', challanNo: 'DC-2026-0103', soReference: 'SO-2026-0503', customerName: 'Dhaka Steel Mills', dispatchDate: '2026-11-14', vehicleNo: 'DHA-MN-33-5501', driverName: 'Shahidul Alam', driverPhone: '01911-456789', itemsCount: 20, totalWeight: '2400 kg', podStatus: 'Pending', destination: 'Narayanganj Industrial Zone' },
  { id: 'CH004', challanNo: 'DC-2026-0104', soReference: 'SO-2026-0498', customerName: 'Nordic Electronics BD', dispatchDate: '2026-11-11', vehicleNo: 'DHA-TA-11-9930', driverName: 'Mizanur Rahman', driverPhone: '01711-567890', itemsCount: 3, totalWeight: '18 kg', podStatus: 'Signed', destination: 'Dhanmondi, Dhaka' },
  { id: 'CH005', challanNo: 'DC-2026-0105', soReference: 'SO-2026-0499', customerName: 'Chittagong Port Authority', dispatchDate: '2026-11-12', vehicleNo: 'CTG-BA-44-2210', driverName: 'Jalal Uddin', driverPhone: '01812-678901', itemsCount: 15, totalWeight: '800 kg', podStatus: 'Returned', destination: 'CPA Headquarters, Chittagong' },
];

interface CreateChallanForm {
  soReference: string;
  customerName: string;
  vehicleNo: string;
  driverName: string;
  driverPhone: string;
  destination: string;
  dispatchDate: string;
}

export function DeliveryChallansView() {
  const { data: remoteChallans, isLoading, refetch } = useGetDeliveryChallansQuery();
  const [createChallan] = useCreateDeliveryChallanMutation();
  const [updateChallan] = useUpdateDeliveryChallanMutation();
  const [deleteChallan] = useDeleteDeliveryChallanMutation();
  const [localChallans, setLocalChallans] = useState<DeliveryChallan[]>(SEED_CHALLANS);

  // Tabs
  const [activeTab, setActiveTab] = useState<'ALL' | 'IN_TRANSIT' | 'SIGNED' | 'PENDING' | 'RETURNED'>('ALL');

  // Filters
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [fromDate, setFromDate] = useState('2026-10-02');
  const [toDate, setToDate] = useState('2026-11-02');

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  // Modals & Toast
  const [showModal, setShowModal] = useState(false);
  const [editingChallanId, setEditingChallanId] = useState<string | null>(null);
  const [form, setForm] = useState<CreateChallanForm>({
    soReference: '',
    customerName: '',
    vehicleNo: '',
    driverName: '',
    driverPhone: '',
    destination: '',
    dispatchDate: '',
  });
  const [toastMessage, setToastMessage] = useState<{ text: string; isError?: boolean } | null>(null);

  const showToast = (text: string, isError = false) => {
    setToastMessage({ text, isError });
    setTimeout(() => setToastMessage(null), 4000);
  };
  const { confirm } = useConfirm();

  const displayChallans = useMemo(() => {
    const remapped: DeliveryChallan[] = (remoteChallans || []).map((rc) => ({
      id: rc.id,
      challanNo: rc.challanNumber,
      soReference: `SO-${(rc.salesOrderId || '').slice(0, 8)}`,
      customerName: rc.customerName || 'Customer',
      dispatchDate: rc.dispatchDate ? rc.dispatchDate.split('T')[0] : 'Today',
      vehicleNo: 'DHA-TA-11-4091',
      driverName: 'Fleet Driver',
      driverPhone: '01711-000000',
      itemsCount: 1,
      totalWeight: 'N/A',
      podStatus: (rc.status as DeliveryChallan['podStatus']) || 'Signed',
      destination: 'N/A',
    }));
    return remapped.length > 0 ? remapped : localChallans;
  }, [remoteChallans, localChallans]);

  const filtered = useMemo(() => {
    return displayChallans.filter((c) => {
      const matchSearch = (c.challanNo + ' ' + c.customerName + ' ' + c.soReference + ' ' + c.vehicleNo)
        .toLowerCase()
        .includes(search.toLowerCase());

      let matchesTab = true;
      if (activeTab === 'IN_TRANSIT') matchesTab = c.podStatus === 'InTransit';
      if (activeTab === 'SIGNED') matchesTab = c.podStatus === 'Signed';
      if (activeTab === 'PENDING') matchesTab = c.podStatus === 'Pending';
      if (activeTab === 'RETURNED') matchesTab = c.podStatus === 'Returned';

      let matchesStatus = true;
      if (filterStatus !== 'All') matchesStatus = c.podStatus === filterStatus;

      return matchSearch && matchesTab && matchesStatus;
    });
  }, [displayChallans, search, activeTab, filterStatus]);

  // Paginated Slice
  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedChallans = filtered.slice(startIndex, startIndex + rowsPerPage);

  const handleMarkDelivered = async (id: string) => {
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(id)) {
      await updateChallan({ id, body: { status: 'Signed' } }).unwrap();
      refetch();
    } else {
      setLocalChallans((prev) =>
        prev.map((c) => (c.id === id ? { ...c, podStatus: 'Signed' as const } : c))
      );
    }
    showToast('Delivery challan marked as Signed (POD received).');
  };

  const handleDispatch = async (id: string) => {
    const ok = await confirm({
      title: 'Dispatch Challan',
      message: 'Mark this delivery challan as Dispatched (In Transit)?',
      confirmText: 'Dispatch',
    });
    if (!ok) return;
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(id)) {
      await updateChallan({ id, body: { status: 'InTransit' } }).unwrap();
      refetch();
    } else {
      setLocalChallans((prev) =>
        prev.map((c) => (c.id === id ? { ...c, podStatus: 'InTransit' as const } : c))
      );
    }
    showToast('Delivery challan dispatched (In Transit).');
  };

  const handleCreate = async () => {
    if (!form.customerName || !form.vehicleNo) {
      showToast('Customer Name and Vehicle Number are required.', true);
      return;
    }
    if (editingChallanId) {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(editingChallanId);
      if (isUuid) {
        await updateChallan({ id: editingChallanId, body: { challanNumber: form.soReference || undefined } }).unwrap();
        refetch();
      } else {
        setLocalChallans((prev) =>
          prev.map((c) =>
            c.id === editingChallanId
              ? {
                  ...c,
                  soReference: form.soReference || c.soReference,
                  customerName: form.customerName,
                  vehicleNo: form.vehicleNo,
                  driverName: form.driverName || c.driverName,
                  driverPhone: form.driverPhone || c.driverPhone,
                  destination: form.destination || c.destination,
                  dispatchDate: form.dispatchDate || c.dispatchDate,
                }
              : c
          )
        );
      }
      showToast('Delivery challan updated successfully.');
    } else {
      const challanNo = `DC-2026-${String((remoteChallans?.length || localChallans.length) + 106).padStart(4, '0')}`;
      try {
        await createChallan({
          tenantId: '00000000-0000-0000-0000-000000000001',
          salesOrderId: '00000000-0000-0000-0000-000000000001',
          challanNumber: challanNo,
          vehicleNumber: form.vehicleNo,
        }).unwrap();
        refetch();
      } catch {
        // fallback to local list if backend SO reference isn't linked
      }
      const newC: DeliveryChallan = {
        id: `CH${Date.now()}`,
        challanNo,
        soReference: form.soReference || 'SO-N/A',
        customerName: form.customerName,
        dispatchDate: form.dispatchDate || new Date().toISOString().split('T')[0],
        vehicleNo: form.vehicleNo,
        driverName: form.driverName || 'Designated Driver',
        driverPhone: form.driverPhone || '—',
        itemsCount: 1,
        totalWeight: 'TBD',
        podStatus: 'Pending',
        destination: form.destination || 'Customer Warehouse',
      };
      setLocalChallans((prev) => [newC, ...prev]);
      showToast('Delivery challan generated successfully.');
    }
    setForm({ soReference: '', customerName: '', vehicleNo: '', driverName: '', driverPhone: '', destination: '', dispatchDate: '' });
    setEditingChallanId(null);
    setShowModal(false);
  };

  const handleDeleteChallan = async (ch: DeliveryChallan) => {
    const ok = await confirm({
      title: 'Delete Delivery Challan',
      message: `Delete delivery challan ${ch.challanNo}?`,
      confirmText: 'Delete',
    });
    if (!ok) return;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(ch.id);
    if (isUuid) {
      await deleteChallan(ch.id).unwrap();
      refetch();
    } else {
      setLocalChallans((prev) => prev.filter((x) => x.id !== ch.id));
    }
    showToast('Delivery challan deleted.');
  };

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,Challan No,SO Ref,Customer Name,Destination,Dispatch Date,Vehicle No,Driver Name,Driver Phone,Items,Status']
        .concat(
          filtered.map((c, idx) =>
            [
              idx + 1,
              c.challanNo,
              c.soReference,
              `"${c.customerName}"`,
              `"${c.destination}"`,
              c.dispatchDate,
              c.vehicleNo,
              c.driverName,
              c.driverPhone,
              c.itemsCount,
              c.podStatus,
            ].join(',')
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Delivery_Challans_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderPodBadge = (status: DeliveryChallan['podStatus']) => {
    switch (status) {
      case 'Signed':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
            ✓ Signed (POD)
          </span>
        );
      case 'InTransit':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-blue-100 text-blue-700 border border-blue-200">
            🚚 In Transit
          </span>
        );
      case 'Returned':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-rose-100 text-rose-700 border border-rose-200">
            ↩ Returned
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-amber-100 text-amber-700 border border-amber-200">
            ⏳ Pending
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
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">Delivery Challans</h1>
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

          {/* Create Challan Button */}
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0088cc] hover:bg-[#0077b5] rounded shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Create Challan</span>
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
          ALL CHALLANS
        </button>
        <button
          onClick={() => setActiveTab('IN_TRANSIT')}
          className={`pb-2 transition ${
            activeTab === 'IN_TRANSIT'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          IN TRANSIT
        </button>
        <button
          onClick={() => setActiveTab('SIGNED')}
          className={`pb-2 transition ${
            activeTab === 'SIGNED'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          DELIVERED (POD)
        </button>
        <button
          onClick={() => setActiveTab('PENDING')}
          className={`pb-2 transition ${
            activeTab === 'PENDING'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          PENDING DISPATCH
        </button>
        <button
          onClick={() => setActiveTab('RETURNED')}
          className={`pb-2 transition ${
            activeTab === 'RETURNED'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          RETURNED
        </button>
      </div>

      {/* Filter Bar Card */}
      <div className="bg-white p-3 rounded border border-slate-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">POD Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
            >
              {['All', 'Pending', 'InTransit', 'Signed', 'Returned'].map((s) => (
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
                <th className="px-3 py-2.5">Dispatch Date</th>
                <th className="px-3 py-2.5">Challan #</th>
                <th className="px-3 py-2.5">SO Reference</th>
                <th className="px-3 py-2.5">Customer Name</th>
                <th className="px-3 py-2.5">Destination</th>
                <th className="px-3 py-2.5">Vehicle / Driver</th>
                <th className="px-3 py-2.5">Items & Weight</th>
                <th className="px-3 py-2.5 text-center">POD Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      Loading delivery challans...
                    </div>
                  </td>
                </tr>
              ) : paginatedChallans.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    No delivery challans found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedChallans.map((ch, idx) => {
                  const sl = startIndex + idx + 1;

                  return (
                    <tr key={ch.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="px-3 py-2 text-center text-slate-500">{sl}</td>
                      <td className="px-3 py-2 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-slate-500">
                          {ch.podStatus === 'InTransit' && (
                            <button
                              onClick={() => handleMarkDelivered(ch.id)}
                              title="Mark Delivered (POD Signed)"
                              className="hover:text-emerald-600 transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            </button>
                          )}
                          {ch.podStatus === 'Pending' && (
                            <button
                              onClick={() => handleDispatch(ch.id)}
                              title="Dispatch Vehicle"
                              className="hover:text-blue-600 transition"
                            >
                              <Truck className="w-3.5 h-3.5 text-blue-600" />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setEditingChallanId(ch.id);
                              setForm({
                                soReference: ch.soReference,
                                customerName: ch.customerName,
                                vehicleNo: ch.vehicleNo,
                                driverName: ch.driverName,
                                driverPhone: ch.driverPhone,
                                destination: ch.destination,
                                dispatchDate: ch.dispatchDate,
                              });
                              setShowModal(true);
                            }}
                            title="Edit Challan"
                            className="hover:text-blue-600 transition"
                          >
                            <Edit className="w-3.5 h-3.5 text-blue-600" />
                          </button>
                          <button
                            onClick={() => handleDeleteChallan(ch)}
                            title="Delete Challan"
                            className="hover:text-rose-600 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                          </button>
                          <button
                            onClick={() => window.print()}
                            title="Print Delivery Challan"
                            className="hover:text-slate-800 transition"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-700">{ch.dispatchDate}</td>
                      <td className="px-3 py-2 whitespace-nowrap font-medium text-blue-700 font-mono">
                        {ch.challanNo}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-600 font-mono text-[11px]">
                        {ch.soReference}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap font-medium text-slate-800 max-w-[180px] truncate" title={ch.customerName}>
                        {ch.customerName}
                      </td>
                      <td className="px-3 py-2 text-slate-600 max-w-[160px] truncate" title={ch.destination}>
                        {ch.destination}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-700">
                        <div className="font-medium text-slate-800">{ch.vehicleNo}</div>
                        <div className="text-[11px] text-slate-500">{ch.driverName} · {ch.driverPhone}</div>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-700">
                        {ch.itemsCount} items · {ch.totalWeight}
                      </td>
                      <td className="px-3 py-2 text-center whitespace-nowrap">
                        {renderPodBadge(ch.podStatus)}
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

      {/* Create Challan Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded border border-slate-200 shadow-2xl p-5 w-full max-w-md text-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-600" /> {editingChallanId ? 'Edit Delivery Challan' : 'New Delivery Challan'}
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
                { label: 'Sales Order Reference', key: 'soReference', placeholder: 'SO-2026-0501' },
                { label: 'Customer Name *', key: 'customerName', placeholder: 'Customer name...' },
                { label: 'Vehicle Number *', key: 'vehicleNo', placeholder: 'e.g. DHA-TA-11-4091' },
                { label: 'Driver Name', key: 'driverName', placeholder: 'Driver full name...' },
                { label: 'Driver Phone', key: 'driverPhone', placeholder: '01711-xxxxxx' },
                { label: 'Destination', key: 'destination', placeholder: 'Delivery address...' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="text-[11px] font-medium text-slate-600 block mb-1">{f.label}</label>
                  <input
                    value={form[f.key as keyof CreateChallanForm]}
                    onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-800 focus:outline-hidden focus:border-blue-500"
                  />
                </div>
              ))}
              <div>
                <label className="text-[11px] font-medium text-slate-600 block mb-1">Dispatch Date</label>
                <input
                  type="date"
                  value={form.dispatchDate}
                  onChange={(e) => setForm((p) => ({ ...p, dispatchDate: e.target.value }))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-800 focus:outline-hidden focus:border-blue-500"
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
                {editingChallanId ? 'Update Challan' : 'Create Challan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DeliveryChallansView;
