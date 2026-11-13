import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TutorialsHub } from '../tutorials/TutorialsHub';

// ─── Types ───────────────────────────────────────────────────────────────────

type VehicleStatus = 'Idle' | 'InTransit' | 'Maintenance';

interface Vehicle {
  id: string;
  plateNo: string;
  vehicleType: string;
  driver: string;
  route: string;
  status: VehicleStatus;
  lastUpdate: string;
}

interface Consignment {
  trackingNo: string;
  destination: string;
  vehiclePlate: string;
  status: string;
  driver: string;
  estimatedArrival: string;
}

type TicketPriority = 'High' | 'Med' | 'Low';
type TicketChannel = 'Email' | 'Call' | 'Chat';
type TicketStatus = 'Open' | 'InProgress' | 'Resolved';

interface Ticket {
  id: string;
  customer: string;
  subject: string;
  priority: TicketPriority;
  channel: TicketChannel;
  slaRemaining: string;
  status: TicketStatus;
  breached: boolean;
}

type ContractType = 'SLA' | 'NDA' | 'Purchase' | 'Service';
type ContractStatus = 'Active' | 'Expired' | 'Draft';

interface Contract {
  id: string;
  counterparty: string;
  type: ContractType;
  value: number;
  start: string;
  end: string;
  status: ContractStatus;
}

type OcrStatus = 'Indexed' | 'Processing' | 'Pending';

interface Document {
  id: string;
  fileName: string;
  folder: string;
  size: string;
  version: string;
  ocrStatus: OcrStatus;
  uploadedBy: string;
  date: string;
}

// ─── Seed Data ────────────────────────────────────────────────────────────────

const SEED_VEHICLES: Vehicle[] = [
  { id: 'v1', plateNo: 'DHA-TA-11-4521', vehicleType: 'Tata Prima 10T', driver: 'Abdul Karim', route: 'Dhaka → Chattogram', status: 'InTransit', lastUpdate: '5 min ago' },
  { id: 'v2', plateNo: 'CTG-BA-77-3310', vehicleType: 'Isuzu 5T Van', driver: 'Rafiqul Islam', route: 'Tejgaon Hub', status: 'Idle', lastUpdate: '12 min ago' },
  { id: 'v3', plateNo: 'SYL-GA-22-9811', vehicleType: 'Mitsubishi Canter', driver: 'Motiur Rahman', route: 'Dhaka → Sylhet', status: 'InTransit', lastUpdate: '2 min ago' },
  { id: 'v4', plateNo: 'DHA-TA-55-7700', vehicleType: 'Ashok Leyland 8T', driver: 'Jahangir Hossain', route: 'Maintenance Bay 3', status: 'Maintenance', lastUpdate: '2h ago' },
  { id: 'v5', plateNo: 'RJH-GA-44-1234', vehicleType: 'Tata Ace Mini', driver: 'Shahadat Alam', route: 'Rajshahi Depot', status: 'Idle', lastUpdate: '30 min ago' },
];

const SEED_CONSIGNMENTS: Consignment[] = [
  { trackingNo: 'CNS-840021', destination: 'Chattogram Regional Depot', vehiclePlate: 'DHA-TA-11-4521', status: 'In Transit', driver: 'Abdul Karim', estimatedArrival: 'Today 18:30' },
  { trackingNo: 'CNS-831057', destination: 'Sylhet Distribution Center', vehiclePlate: 'SYL-GA-22-9811', status: 'In Transit', driver: 'Motiur Rahman', estimatedArrival: 'Today 21:00' },
];

const SEED_TICKETS: Ticket[] = [
  { id: 'TICK-1042', customer: 'Apex Footwear Ltd', subject: 'POS terminal offline sync failure', priority: 'High', channel: 'Email', slaRemaining: '45 min', status: 'Open', breached: false },
  { id: 'TICK-1041', customer: 'Dhaka Pharma Corp', subject: 'Invoice PDF export error', priority: 'Med', channel: 'Chat', slaRemaining: 'BREACHED', status: 'Open', breached: true },
  { id: 'TICK-1040', customer: 'Bengal Fabrics Ltd', subject: 'Payroll calculation discrepancy', priority: 'High', channel: 'Call', slaRemaining: '1h 20m', status: 'InProgress', breached: false },
  { id: 'TICK-1039', customer: 'Surma Valley Tea', subject: 'User role permission denied', priority: 'Low', channel: 'Email', slaRemaining: '3h', status: 'Resolved', breached: false },
  { id: 'TICK-1038', customer: 'Chittagong Steel Mills', subject: 'Dashboard graph not loading', priority: 'Med', channel: 'Chat', slaRemaining: 'BREACHED', status: 'Open', breached: true },
];

const SEED_CONTRACTS: Contract[] = [
  { id: 'CNT-2026-001', counterparty: 'Dhaka Enterprise Group Ltd', type: 'SLA', value: 1200000, start: '2026-01-01', end: '2026-12-31', status: 'Active' },
  { id: 'CNT-2026-002', counterparty: 'Bengal Software House', type: 'NDA', value: 0, start: '2026-03-01', end: '2026-11-30', status: 'Active' },
  { id: 'CNT-2025-018', counterparty: 'Padma Logistics Partners', type: 'Service', value: 540000, start: '2025-07-01', end: '2025-12-31', status: 'Expired' },
  { id: 'CNT-2026-003', counterparty: 'Summit Technologies Ltd', type: 'Purchase', value: 320000, start: '2026-11-01', end: '2027-10-31', status: 'Draft' },
];

const SEED_DOCUMENTS: Document[] = [
  { id: 'doc1', fileName: 'Annual_Financial_Audit_Report_2026.pdf', folder: 'Finance', size: '4.2 MB', version: 'v1.2', ocrStatus: 'Indexed', uploadedBy: 'CFO Office', date: '2026-10-14' },
  { id: 'doc2', fileName: 'Employee_Handbook_2026.docx', folder: 'HR', size: '1.8 MB', version: 'v3.0', ocrStatus: 'Indexed', uploadedBy: 'HR Admin', date: '2026-09-02' },
  { id: 'doc3', fileName: 'Vendor_SLA_DhakaGroup.pdf', folder: 'Legal', size: '890 KB', version: 'v2.1', ocrStatus: 'Indexed', uploadedBy: 'Legal Dept', date: '2026-01-05' },
  { id: 'doc4', fileName: 'Q3_Board_Meeting_Minutes.pdf', folder: 'Corporate', size: '512 KB', version: 'v1.0', ocrStatus: 'Processing', uploadedBy: 'MD Office', date: '2026-11-01' },
  { id: 'doc5', fileName: 'Network_Architecture_Diagram.vsdx', folder: 'Technical', size: '2.3 MB', version: 'v4.5', ocrStatus: 'Pending', uploadedBy: 'IT Dept', date: '2026-11-10' },
];

const FOLDERS = ['Corporate', 'HR', 'Finance', 'Legal', 'Technical'];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function genTrackingNo(): string {
  return `CNS-${Math.floor(100000 + Math.random() * 900000)}`;
}

function daysUntil(dateStr: string): number {
  const now = new Date();
  const target = new Date(dateStr);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function KpiCard({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className={`rounded-xl border p-4 flex flex-col gap-1 ${color}`}>
      <span className="text-xs font-medium opacity-70">{label}</span>
      <span className="text-2xl font-bold">{value}</span>
    </div>
  );
}

function StatusBadge({ status }: { status: VehicleStatus }) {
  const map: Record<VehicleStatus, string> = {
    Idle: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
    InTransit: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    Maintenance: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
  };
  return (
    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${map[status]}`}>
      {status === 'InTransit' ? 'In Transit' : status}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const map: Record<TicketPriority, string> = {
    High: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
    Med: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    Low: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
  };
  return <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${map[priority]}`}>{priority}</span>;
}

function OcrBadge({ status }: { status: OcrStatus }) {
  const map: Record<OcrStatus, string> = {
    Indexed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
    Processing: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
    Pending: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  };
  return <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${map[status]}`}>{status}</span>;
}

function ContractStatusBadge({ status }: { status: ContractStatus }) {
  const map: Record<ContractStatus, string> = {
    Active: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
    Expired: 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400',
    Draft: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  };
  return <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${map[status]}`}>{status}</span>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-lg border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-lg leading-none">✕</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">{label}</label>
      {children}
    </div>
  );
}

const inputCls = 'w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500';

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  setTimeout(onDone, 3000);
  return (
    <div className="fixed bottom-6 right-6 z-[100] bg-emerald-600 text-white text-xs font-semibold px-5 py-3 rounded-xl shadow-2xl animate-bounce">
      ✅ {message}
    </div>
  );
}

// ─── Tab 1: Fleet & Logistics ─────────────────────────────────────────────────

function FleetTab() {
  const { t } = useTranslation();
  const [vehicles] = useState<Vehicle[]>(SEED_VEHICLES);
  const [consignments, setConsignments] = useState<Consignment[]>(SEED_CONSIGNMENTS);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState('');

  const [form, setForm] = useState({
    vehicleId: SEED_VEHICLES[0].id,
    destination: '',
    driver: '',
    cargo: '',
  });

  const trackingNo = genTrackingNo();

  function handleDispatch() {
    const vehicle = vehicles.find(v => v.id === form.vehicleId);
    const newCons: Consignment = {
      trackingNo,
      destination: form.destination,
      vehiclePlate: vehicle?.plateNo ?? '—',
      status: 'In Transit',
      driver: form.driver,
      estimatedArrival: 'TBD',
    };
    setConsignments(prev => [newCons, ...prev]);
    setToast(`Dispatched: ${trackingNo}`);
    setShowModal(false);
    setForm({ vehicleId: SEED_VEHICLES[0].id, destination: '', driver: '', cargo: '' });
  }

  return (
    <div className="space-y-5">
      {/* KPI */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label={t('Total Vehicles')} value={8} color="bg-blue-50 text-blue-900 border-blue-100 dark:bg-blue-900/20 dark:text-blue-200 dark:border-blue-800" />
        <KpiCard label={t('In Transit')} value={3} color="bg-amber-50 text-amber-900 border-amber-100 dark:bg-amber-900/20 dark:text-amber-200 dark:border-amber-800" />
        <KpiCard label={t('Available')} value={4} color="bg-emerald-50 text-emerald-900 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-200 dark:border-emerald-800" />
        <KpiCard label={t('Under Maintenance')} value={1} color="bg-rose-50 text-rose-900 border-rose-100 dark:bg-rose-900/20 dark:text-rose-200 dark:border-rose-800" />
      </div>

      {/* Vehicle Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">🚚 {t('Vehicle Roster')}</h3>
          <button
            onClick={() => setShowModal(true)}
            className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition"
          >
            + {t('Dispatch Consignment')}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400">
              <tr>
                {['Plate No', 'Vehicle Type', 'Driver', 'Route / Destination', 'Status', 'Last Update'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-semibold">{t(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {vehicles.map(v => (
                <tr key={v.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition">
                  <td className="px-4 py-3 font-mono font-bold text-blue-700 dark:text-blue-400">{v.plateNo}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{v.vehicleType}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{v.driver}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{v.route}</td>
                  <td className="px-4 py-3"><StatusBadge status={v.status} /></td>
                  <td className="px-4 py-3 text-slate-400">{v.lastUpdate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Active Consignments */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">📦 {t('Active Consignments')}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400">
              <tr>
                {['Tracking #', 'Destination', 'Vehicle Plate', 'Status', 'Driver', 'Est. Arrival'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-semibold">{t(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {consignments.map(c => (
                <tr key={c.trackingNo} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition">
                  <td className="px-4 py-3 font-mono font-bold text-indigo-700 dark:text-indigo-400">{c.trackingNo}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{c.destination}</td>
                  <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400">{c.vehiclePlate}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">{c.status}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{c.driver}</td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{c.estimatedArrival}</td>
                </tr>
              ))}
              {consignments.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">{t('No active consignments')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dispatch Modal */}
      {showModal && (
        <Modal title={`🚚 ${t('Dispatch Consignment')} — ${trackingNo}`} onClose={() => setShowModal(false)}>
          <div className="space-y-3">
            <FormField label={t('Vehicle')}>
              <select className={inputCls} value={form.vehicleId} onChange={e => setForm(f => ({ ...f, vehicleId: e.target.value }))}>
                {vehicles.filter(v => v.status !== 'Maintenance').map(v => (
                  <option key={v.id} value={v.id}>{v.plateNo} — {v.vehicleType}</option>
                ))}
              </select>
            </FormField>
            <FormField label={t('Destination')}>
              <input className={inputCls} placeholder="e.g. Chattogram Depot" value={form.destination} onChange={e => setForm(f => ({ ...f, destination: e.target.value }))} />
            </FormField>
            <FormField label={t('Driver')}>
              <input className={inputCls} placeholder="Driver name" value={form.driver} onChange={e => setForm(f => ({ ...f, driver: e.target.value }))} />
            </FormField>
            <FormField label={t('Cargo Description')}>
              <input className={inputCls} placeholder="Describe cargo..." value={form.cargo} onChange={e => setForm(f => ({ ...f, cargo: e.target.value }))} />
            </FormField>
            <FormField label={t('Tracking Number')}>
              <input className={inputCls} value={trackingNo} readOnly />
            </FormField>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">{t('Cancel')}</button>
              <button onClick={handleDispatch} disabled={!form.destination || !form.driver} className="px-4 py-2 text-xs rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50">{t('Dispatch')}</button>
            </div>
          </div>
        </Modal>
      )}

      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </div>
  );
}

// ─── Tab 2: Helpdesk & SLA ────────────────────────────────────────────────────

function HelpdeskTab() {
  const { t } = useTranslation();
  const [tickets, setTickets] = useState<Ticket[]>(SEED_TICKETS);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState('');
  const [form, setForm] = useState({ customer: '', subject: '', priority: 'Med' as TicketPriority, channel: 'Email' as TicketChannel, description: '' });

  function handleSubmit() {
    const id = `TICK-${1000 + tickets.length + 1}`;
    const newTicket: Ticket = {
      id,
      customer: form.customer,
      subject: form.subject,
      priority: form.priority,
      channel: form.channel,
      slaRemaining: '4h',
      status: 'Open',
      breached: false,
    };
    setTickets(prev => [newTicket, ...prev]);
    setToast(`Ticket ${id} opened`);
    setShowModal(false);
    setForm({ customer: '', subject: '', priority: 'Med', channel: 'Email', description: '' });
  }

  return (
    <div className="space-y-5">
      {/* KPI */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label={t('Open Tickets')} value={12} color="bg-rose-50 text-rose-900 border-rose-100 dark:bg-rose-900/20 dark:text-rose-200 dark:border-rose-800" />
        <KpiCard label={t('Breached SLA')} value={2} color="bg-red-50 text-red-900 border-red-100 dark:bg-red-900/20 dark:text-red-200 dark:border-red-800" />
        <KpiCard label={t('Avg Response')} value="1.4h" color="bg-amber-50 text-amber-900 border-amber-100 dark:bg-amber-900/20 dark:text-amber-200 dark:border-amber-800" />
        <KpiCard label={t('Resolved Today')} value={8} color="bg-emerald-50 text-emerald-900 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-200 dark:border-emerald-800" />
      </div>

      {/* Ticket Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">🎫 {t('Support Tickets')}</h3>
          <button onClick={() => setShowModal(true)} className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition">
            + {t('Open Ticket')}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400">
              <tr>
                {['Ticket #', 'Customer', 'Subject', 'Priority', 'Channel', 'SLA Remaining', 'Status'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-semibold">{t(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {tickets.map(tk => (
                <tr key={tk.id} className={`hover:bg-slate-50 dark:hover:bg-slate-700/40 transition ${tk.breached ? 'bg-rose-50/50 dark:bg-rose-900/10' : ''}`}>
                  <td className="px-4 py-3 font-mono font-bold text-blue-700 dark:text-blue-400">{tk.id}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{tk.customer}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400 max-w-[180px] truncate">{tk.subject}</td>
                  <td className="px-4 py-3"><PriorityBadge priority={tk.priority} /></td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{tk.channel}</td>
                  <td className={`px-4 py-3 font-semibold ${tk.breached ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}`}>
                    {tk.slaRemaining}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      tk.status === 'Open' ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300' :
                      tk.status === 'InProgress' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300' :
                      'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                    }`}>{tk.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <Modal title={`🎫 ${t('Open New Ticket')}`} onClose={() => setShowModal(false)}>
          <div className="space-y-3">
            <FormField label={t('Customer Name')}>
              <input className={inputCls} placeholder="Customer / Company name" value={form.customer} onChange={e => setForm(f => ({ ...f, customer: e.target.value }))} />
            </FormField>
            <FormField label={t('Subject')}>
              <input className={inputCls} placeholder="Brief issue title" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} />
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label={t('Priority')}>
                <select className={inputCls} value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as TicketPriority }))}>
                  <option value="High">High</option>
                  <option value="Med">Med</option>
                  <option value="Low">Low</option>
                </select>
              </FormField>
              <FormField label={t('Channel')}>
                <select className={inputCls} value={form.channel} onChange={e => setForm(f => ({ ...f, channel: e.target.value as TicketChannel }))}>
                  <option value="Email">Email</option>
                  <option value="Call">Call</option>
                  <option value="Chat">Chat</option>
                </select>
              </FormField>
            </div>
            <FormField label={t('Description')}>
              <textarea className={`${inputCls} resize-none`} rows={3} placeholder="Describe the issue..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </FormField>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">{t('Cancel')}</button>
              <button onClick={handleSubmit} disabled={!form.customer || !form.subject} className="px-4 py-2 text-xs rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50">{t('Submit Ticket')}</button>
            </div>
          </div>
        </Modal>
      )}

      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </div>
  );
}

// ─── Tab 3: Legal Contracts ───────────────────────────────────────────────────

function ContractsTab() {
  const { t } = useTranslation();
  const [contracts, setContracts] = useState<Contract[]>(SEED_CONTRACTS);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState('');
  const [form, setForm] = useState({ counterparty: '', type: 'SLA' as ContractType, value: '', start: '', end: '' });

  function handleSubmit() {
    const id = `CNT-${new Date().getFullYear()}-${String(contracts.length + 10).padStart(3, '0')}`;
    const newContract: Contract = {
      id,
      counterparty: form.counterparty,
      type: form.type,
      value: parseFloat(form.value) || 0,
      start: form.start,
      end: form.end,
      status: 'Draft',
    };
    setContracts(prev => [newContract, ...prev]);
    setToast(`Contract ${id} created as Draft`);
    setShowModal(false);
    setForm({ counterparty: '', type: 'SLA', value: '', start: '', end: '' });
  }

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">📜 {t('Legal Contracts Repository')}</h3>
          <button onClick={() => setShowModal(true)} className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition">
            + {t('New Contract')}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400">
              <tr>
                {['Contract #', 'Counterparty', 'Type', 'Value (৳)', 'Start', 'End', 'Status'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-semibold">{t(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {contracts.map(c => {
                const expiring = c.status === 'Active' && daysUntil(c.end) <= 30 && daysUntil(c.end) >= 0;
                return (
                  <tr key={c.id} className={`hover:bg-slate-50 dark:hover:bg-slate-700/40 transition ${expiring ? 'bg-amber-50/60 dark:bg-amber-900/10' : ''}`}>
                    <td className="px-4 py-3 font-mono font-bold text-indigo-700 dark:text-indigo-400">{c.id}</td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {c.counterparty}
                      {expiring && <span className="ml-2 text-[10px] font-bold text-amber-600 dark:text-amber-400">⚠ Expiring Soon</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200">{c.type}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300 font-semibold">
                      {c.value > 0 ? `৳${c.value.toLocaleString()}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{c.start}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{c.end}</td>
                    <td className="px-4 py-3"><ContractStatusBadge status={c.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <Modal title={`📜 ${t('New Contract')}`} onClose={() => setShowModal(false)}>
          <div className="space-y-3">
            <FormField label={t('Counterparty')}>
              <input className={inputCls} placeholder="Company / Individual name" value={form.counterparty} onChange={e => setForm(f => ({ ...f, counterparty: e.target.value }))} />
            </FormField>
            <FormField label={t('Contract Type')}>
              <select className={inputCls} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as ContractType }))}>
                <option value="SLA">SLA</option>
                <option value="NDA">NDA</option>
                <option value="Purchase">Purchase</option>
                <option value="Service">Service</option>
              </select>
            </FormField>
            <FormField label={t('Contract Value (৳)')}>
              <input type="number" className={inputCls} placeholder="0" value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))} />
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label={t('Start Date')}>
                <input type="date" className={inputCls} value={form.start} onChange={e => setForm(f => ({ ...f, start: e.target.value }))} />
              </FormField>
              <FormField label={t('End Date')}>
                <input type="date" className={inputCls} value={form.end} onChange={e => setForm(f => ({ ...f, end: e.target.value }))} />
              </FormField>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">{t('Cancel')}</button>
              <button onClick={handleSubmit} disabled={!form.counterparty || !form.start || !form.end} className="px-4 py-2 text-xs rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50">{t('Create Contract')}</button>
            </div>
          </div>
        </Modal>
      )}

      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </div>
  );
}

// ─── Tab 4: Document Vault & OCR ──────────────────────────────────────────────

function DmsTab() {
  const { t } = useTranslation();
  const [documents, setDocuments] = useState<Document[]>(SEED_DOCUMENTS);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState('');
  const [form, setForm] = useState({ fileName: '', folder: 'Corporate', description: '' });

  const filtered = documents.filter(d => {
    const matchFolder = selectedFolder ? d.folder === selectedFolder : true;
    const matchSearch = search
      ? d.fileName.toLowerCase().includes(search.toLowerCase()) ||
        d.folder.toLowerCase().includes(search.toLowerCase()) ||
        d.uploadedBy.toLowerCase().includes(search.toLowerCase())
      : true;
    return matchFolder && matchSearch;
  });

  function handleUpload() {
    const newDoc: Document = {
      id: `doc${Date.now()}`,
      fileName: form.fileName,
      folder: form.folder,
      size: '—',
      version: 'v1.0',
      ocrStatus: 'Processing',
      uploadedBy: 'Current User',
      date: new Date().toISOString().split('T')[0],
    };
    setDocuments(prev => [newDoc, ...prev]);
    setToast(`${form.fileName} uploaded — OCR queued`);
    setShowModal(false);
    setForm({ fileName: '', folder: 'Corporate', description: '' });
  }

  return (
    <div className="space-y-5">
      <div className="flex gap-4">
        {/* Folder Sidebar */}
        <div className="w-44 flex-shrink-0 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-3">📂 {t('Folders')}</h4>
          <ul className="space-y-1">
            <li>
              <button
                onClick={() => setSelectedFolder(null)}
                className={`w-full text-left text-xs px-2 py-1.5 rounded-lg transition ${!selectedFolder ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 font-semibold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
              >
                All Files
              </button>
            </li>
            {FOLDERS.map(f => (
              <li key={f}>
                <button
                  onClick={() => setSelectedFolder(f)}
                  className={`w-full text-left text-xs px-2 py-1.5 rounded-lg transition ${selectedFolder === f ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 font-semibold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                >
                  📁 {f}/
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Document List */}
        <div className="flex-1 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-700 gap-3">
            <input
              className={`${inputCls} max-w-xs`}
              placeholder={t('Search by filename, folder, uploader…')}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <button onClick={() => setShowModal(true)} className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition whitespace-nowrap">
              + {t('Upload Document')}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400">
                <tr>
                  {['File Name', 'Folder', 'Size', 'Version', 'OCR Status', 'Uploaded By', 'Date'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-semibold">{t(h)}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {filtered.map(doc => (
                  <tr key={doc.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition">
                    <td className="px-4 py-3 text-slate-800 dark:text-slate-200 font-medium max-w-[200px] truncate">
                      📄 {doc.fileName}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{doc.folder}/</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{doc.size}</td>
                    <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400">{doc.version}</td>
                    <td className="px-4 py-3"><OcrBadge status={doc.ocrStatus} /></td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{doc.uploadedBy}</td>
                    <td className="px-4 py-3 text-slate-400">{doc.date}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={7} className="px-4 py-6 text-center text-slate-400">{t('No documents found')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <Modal title={`📤 ${t('Upload Document')}`} onClose={() => setShowModal(false)}>
          <div className="space-y-3">
            <FormField label={t('File Name')}>
              <input className={inputCls} placeholder="e.g. Contract_2026_Q4.pdf" value={form.fileName} onChange={e => setForm(f => ({ ...f, fileName: e.target.value }))} />
            </FormField>
            <FormField label={t('Target Folder')}>
              <select className={inputCls} value={form.folder} onChange={e => setForm(f => ({ ...f, folder: e.target.value }))}>
                {FOLDERS.map(folder => <option key={folder} value={folder}>{folder}/</option>)}
              </select>
            </FormField>
            <FormField label={t('Description')}>
              <textarea className={`${inputCls} resize-none`} rows={3} placeholder="Brief description of this document..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </FormField>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">{t('Cancel')}</button>
              <button onClick={handleUpload} disabled={!form.fileName} className="px-4 py-2 text-xs rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50">{t('Upload & Queue OCR')}</button>
            </div>
          </div>
        </Modal>
      )}

      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function LogisticsAndDmsView() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'fleet' | 'helpdesk' | 'contracts' | 'dms'>('fleet');
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialKey, setTutorialKey] = useState('Module.Logistics');

  const tabs = [
    { key: 'fleet' as const, label: `🚚 ${t('Fleet & Logistics')}`, section: '25' },
    { key: 'helpdesk' as const, label: `🎫 ${t('Helpdesk & SLA')}`, section: '26' },
    { key: 'contracts' as const, label: `📜 ${t('Legal Contracts')}`, section: '27' },
    { key: 'dms' as const, label: `📁 ${t('Document Vault & OCR')}`, section: '28' },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🚛</span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t('Logistics, Fleet, Helpdesk & Legal DMS')}</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 font-semibold">
              {t('Sections 24–28')}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('Consignment tracking, vehicle telematics, SLA support ticketing, commercial contracts, and document vault with OCR indexing.')}
          </p>
        </div>

        <button
          onClick={() => {
            setTutorialKey(
              activeTab === 'helpdesk' ? 'Module.Helpdesk' :
              activeTab === 'contracts' ? 'Module.Contracts' :
              activeTab === 'dms' ? 'Module.DMS' : 'Module.Logistics'
            );
            setShowTutorial(true);
          }}
          className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition flex items-center gap-1.5"
        >
          <span>💡</span> {t('Module Tutorial & SOP')}
        </button>
      </div>

      {showTutorial && (
        <div className="mb-4">
          <TutorialsHub initialModuleKey={tutorialKey} onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 bg-white dark:bg-slate-800 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition ${
              activeTab === tab.key
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {tab.label}
            <span className={`ml-1 text-[10px] opacity-60`}>(Sec {tab.section})</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'fleet'     && <FleetTab />}
        {activeTab === 'helpdesk'  && <HelpdeskTab />}
        {activeTab === 'contracts' && <ContractsTab />}
        {activeTab === 'dms'       && <DmsTab />}
      </div>
    </div>
  );
}
