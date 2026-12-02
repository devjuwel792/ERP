import React, { useMemo, useState } from 'react';
import {
  Truck,
  Search,
  Plus,
  Download,
  Eye,
  Printer,
  History,
  X,
  Save,
  Loader2,
  Edit,
  Trash2,
} from 'lucide-react';
import {
  useGetDeliverySchedulesQuery,
  useCreateDeliveryScheduleMutation,
  useUpdateDeliveryScheduleMutation,
  useDeleteDeliveryScheduleMutation,
  useGetSalesOrdersQuery,
} from './salesApi';
import { useGetBranchesQuery } from '../organization/organizationApi';
import { useGetCustomersQuery } from '../masters/mastersApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

export function DeliveryScheduleView() {
  const toast = useToast();
  const { confirm } = useConfirm();
  const [activeTab, setActiveTab] = useState<'APPROVED_SO' | 'SCHEDULES'>('APPROVED_SO');
  const [search, setSearch] = useState('');
  const [office, setOffice] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [zone, setZone] = useState('');
  const [routeFilter, setRouteFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [viewingRow, setViewingRow] = useState<any>(null);

  const [selectedSoId, setSelectedSoId] = useState('');
  const [expDeliveryDate, setExpDeliveryDate] = useState(new Date().toISOString().split('T')[0]);
  const [projectOutlet, setProjectOutlet] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [formZone, setFormZone] = useState('');
  const [formRoute, setFormRoute] = useState('');
  const [formSection, setFormSection] = useState('');

  const { data: schedules = [], isLoading, refetch } = useGetDeliverySchedulesQuery({
    search: search || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
  });
  const { data: salesOrders = [] } = useGetSalesOrdersQuery();
  const { data: branches = [] } = useGetBranchesQuery();
  const { data: customers = [] } = useGetCustomersQuery();
  const [createSchedule, { isLoading: isCreating }] = useCreateDeliveryScheduleMutation();
  const [updateSchedule, { isLoading: isUpdating }] = useUpdateDeliveryScheduleMutation();
  const [deleteSchedule] = useDeleteDeliveryScheduleMutation();

  const approvedOrders = useMemo(
    () =>
      salesOrders.filter((so: any) => {
        const mSearch =
          !search ||
          (so.orderNumber || '').toLowerCase().includes(search.toLowerCase()) ||
          (so.customerName || '').toLowerCase().includes(search.toLowerCase());
        return mSearch;
      }),
    [salesOrders, search]
  );

  const filteredSchedules = useMemo(
    () =>
      schedules.filter((s: any) => {
        const mOffice = !office || s.officeName === office;
        const mZone = !zone || (s.zone || '').toLowerCase().includes(zone.toLowerCase());
        const mRoute = !routeFilter || (s.route || '').toLowerCase().includes(routeFilter.toLowerCase());
        return mOffice && mZone && mRoute;
      }),
    [schedules, office, zone, routeFilter]
  );

  const handleCreateSchedule = async () => {
    const so = salesOrders.find((x: any) => x.id === selectedSoId) as any;
    const cust = customers.find((c: any) => c.id === so?.customerId) as any;
    try {
      const payload = {
        salesOrderId: so?.id || null,
        soNo: so?.orderNumber || `SO-${Date.now().toString().slice(-4)}`,
        officeName: office || branches[0]?.name || 'Head Office',
        customerId: so?.customerId || null,
        customerCode: cust?.code || 'CUS-01',
        customerName: so?.customerName || cust?.name || 'Customer',
        projectOutlet: projectOutlet || 'Main Outlet',
        shippingAddress: shippingAddress || cust?.address || '-',
        zone: formZone || 'Central',
        route: formRoute || 'Route-01',
        section: formSection || 'General',
        soDate: so?.orderDate || new Date().toISOString().split('T')[0],
        expectedDeliveryDate: expDeliveryDate,
      };
      if (editingScheduleId) {
        await updateSchedule({ id: editingScheduleId, body: payload }).unwrap();
        toast.success('Delivery schedule updated.');
      } else {
        await createSchedule(payload).unwrap();
        toast.success('Delivery schedule created.');
      }
      setModalOpen(false);
      setEditingScheduleId(null);
      setActiveTab('SCHEDULES');
      refetch();
    } catch {
      toast.error('Failed to save delivery schedule.');
    }
  };

  const handleExportCsv = () => {
    const rows = activeTab === 'APPROVED_SO' ? approvedOrders : filteredSchedules;
    const header = 'SL,Status,SO Date,SO No,Customer,Amount\n';
    const body = rows
      .map((r: any, i: number) => `${i + 1},${r.status || 'Approved'},${r.orderDate || r.soDate || ''},${r.orderNumber || r.soNo || ''},"${r.customerName || ''}",${r.totalAmount || 0}`)
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `delivery-schedule-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      {/* Top Title & Action Toolbar (Managerium Layout) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-slate-900 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800">
        <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Truck className="w-5 h-5 text-blue-600" />
          Delivery Schedule
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs w-48"
            />
          </div>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Create Schedule
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-4 border-b border-slate-200 dark:border-slate-800 px-1 text-xs font-bold">
        <button
          onClick={() => setActiveTab('APPROVED_SO')}
          className={`pb-2 border-b-2 transition ${
            activeTab === 'APPROVED_SO' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
          }`}
        >
          APPROVED SO ({approvedOrders.length})
        </button>
        <button
          onClick={() => setActiveTab('SCHEDULES')}
          className={`pb-2 border-b-2 transition ${
            activeTab === 'SCHEDULES' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
          }`}
        >
          SCHEDULED DELIVERIES ({filteredSchedules.length})
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 items-end text-xs">
        <SearchableSelect
          label="Office"
          size="sm"
          isClearable
          placeholder="All Offices"
          value={office}
          onChange={(v) => setOffice(v || '')}
          options={branches.map((b: any) => ({ value: b.name, label: b.name }))}
        />
        <div>
          <label className="block text-[11px] text-slate-500 mb-0.5">Status</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
            <option value="all">All</option>
            <option value="Approved">Approved</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Dispatched">Dispatched</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-slate-500 mb-0.5">From Date</label>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg" />
        </div>
        <div>
          <label className="block text-[11px] text-slate-500 mb-0.5">To Date</label>
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg" />
        </div>
        <div>
          <label className="block text-[11px] text-slate-500 mb-0.5">Zone</label>
          <input type="text" placeholder="Zone..." value={zone} onChange={(e) => setZone(e.target.value)} className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg" />
        </div>
        <div className="flex gap-2">
          <input type="text" placeholder="Route..." value={routeFilter} onChange={(e) => setRouteFilter(e.target.value)} className="flex-1 px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg" />
          <button onClick={() => refetch()} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-semibold">
            View
          </button>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse min-w-[1000px]">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  <th className="px-2.5 py-2">SL</th>
                  <th className="px-2.5 py-2 text-center">Action</th>
                  <th className="px-2.5 py-2">Status</th>
                  <th className="px-2.5 py-2">SO Date</th>
                  <th className="px-2.5 py-2">Exp. Delivery Date</th>
                  <th className="px-2.5 py-2">SO NO</th>
                  <th className="px-2.5 py-2">Office Name</th>
                  <th className="px-2.5 py-2">Customer Name</th>
                  <th className="px-2.5 py-2">Project/Outlet</th>
                  <th className="px-2.5 py-2">Zone / Route</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(activeTab === 'APPROVED_SO' ? approvedOrders : filteredSchedules).map((row: any, idx: number) => (
                  <tr key={row.id || idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-2.5 py-2">{idx + 1}</td>
                    <td className="px-2.5 py-2">
                      <div className="flex items-center justify-center gap-1.5">
                        <button onClick={() => setViewingRow(row)} title="View" className="text-slate-600 hover:text-blue-600"><Eye className="w-3.5 h-3.5" /></button>
                        <button onClick={() => window.print()} title="Print" className="text-slate-600 hover:text-blue-600"><Printer className="w-3.5 h-3.5" /></button>
                        {activeTab === 'APPROVED_SO' ? (
                          <button onClick={() => { setEditingScheduleId(null); setSelectedSoId(row.id); setModalOpen(true); }} title="Schedule" className="text-blue-600"><History className="w-3.5 h-3.5" /></button>
                        ) : (
                          <>
                            <button
                              onClick={() => {
                                setEditingScheduleId(row.id);
                                setSelectedSoId(row.salesOrderId || '');
                                setExpDeliveryDate(row.expectedDeliveryDate ? String(row.expectedDeliveryDate).split('T')[0] : new Date().toISOString().split('T')[0]);
                                setProjectOutlet(row.projectOutlet || '');
                                setShippingAddress(row.shippingAddress || '');
                                setFormZone(row.zone || '');
                                setFormRoute(row.route || '');
                                setModalOpen(true);
                              }}
                              title="Edit Schedule"
                              className="text-blue-600"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={async () => {
                                const ok = await confirm({
                                  title: 'Delete Delivery Schedule',
                                  message: `Delete delivery schedule ${row.scheduleCode || row.soNo}?`,
                                  confirmText: 'Delete',
                                });
                                if (!ok) return;
                                await deleteSchedule(row.id).unwrap();
                                toast.success('Delivery schedule deleted.');
                                refetch();
                              }}
                              title="Delete Schedule"
                              className="text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-2.5 py-2 text-emerald-600 font-semibold">{row.status || 'Approved'}</td>
                    <td className="px-2.5 py-2">{row.orderDate ? new Date(row.orderDate).toLocaleDateString() : row.soDate ? new Date(row.soDate).toLocaleDateString() : '-'}</td>
                    <td className="px-2.5 py-2">{row.expectedDeliveryDate ? new Date(row.expectedDeliveryDate).toLocaleDateString() : '-'}</td>
                    <td className="px-2.5 py-2 font-semibold text-blue-600">{row.orderNumber || row.soNo}</td>
                    <td className="px-2.5 py-2">{row.officeName || 'Head Office'}</td>
                    <td className="px-2.5 py-2 font-medium">{row.customerName || '-'}</td>
                    <td className="px-2.5 py-2">{row.projectOutlet || 'Main Outlet'}</td>
                    <td className="px-2.5 py-2">{row.zone ? `${row.zone} / ${row.route || '-'}` : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Schedule Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 w-full max-w-lg p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-bold text-sm">{editingScheduleId ? 'Edit Delivery Schedule' : 'Create Delivery Schedule'}</h3>
              <button onClick={() => setModalOpen(false)}><X className="w-4 h-4" /></button>
            </div>
            <SearchableSelect
              label="Sales Order"
              size="sm"
              placeholder="Select Approved SO..."
              value={selectedSoId}
              onChange={(v) => setSelectedSoId(v || '')}
              options={salesOrders.map((so: any) => ({ value: so.id, label: so.orderNumber, sublabel: so.customerName }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Exp. Delivery Date</label>
                <input type="date" value={expDeliveryDate} onChange={(e) => setExpDeliveryDate(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Project / Outlet</label>
                <input value={projectOutlet} onChange={(e) => setProjectOutlet(e.target.value)} placeholder="Outlet name..." className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Zone</label>
                <input value={formZone} onChange={(e) => setFormZone(e.target.value)} placeholder="Dhaka North" className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Route</label>
                <input value={formRoute} onChange={(e) => setFormRoute(e.target.value)} placeholder="Route-A1" className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800" />
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Shipping Address</label>
              <input value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} placeholder="Delivery address..." className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setModalOpen(false)} className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg">Cancel</button>
              <button disabled={isCreating || isUpdating} onClick={handleCreateSchedule} className="inline-flex items-center gap-1 px-4 py-1.5 bg-blue-600 text-white rounded-lg font-semibold">
                <Save className="w-3.5 h-3.5" /> {editingScheduleId ? 'Update Schedule' : 'Save Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}

      {viewingRow && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-5 space-y-2 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-bold text-sm">{viewingRow.scheduleCode || viewingRow.orderNumber}</h3>
              <button onClick={() => setViewingRow(null)}><X className="w-4 h-4" /></button>
            </div>
            <p><strong>Customer:</strong> {viewingRow.customerName}</p>
            <p><strong>Office:</strong> {viewingRow.officeName || 'Head Office'}</p>
            <p><strong>Status:</strong> {viewingRow.status}</p>
            <p><strong>Zone / Route:</strong> {viewingRow.zone || '-'} / {viewingRow.route || '-'}</p>
          </div>
        </div>
      )}
    </div>
  );
}
