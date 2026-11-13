import { useState, useMemo, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';
import { Users, Plus, X, Search, Phone, Mail, DollarSign, AlertCircle, Building2 } from 'lucide-react';

export interface CustomerItem {
  id: string;
  name: string;
  code: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  creditLimit: number;
  outstandingBalance: number;
  status: 'Active' | 'Blocked';
}

const SEED_CUSTOMERS: CustomerItem[] = [
  { id: 'CUST001', name: 'Apex Technologies Corp.', code: 'CUST-001', contactPerson: 'Mahmudul Hasan', phone: '01711-234567', email: 'm.hasan@apextech.com', city: 'Gulshan, Dhaka', creditLimit: 2500000, outstandingBalance: 485000, status: 'Active' },
  { id: 'CUST002', name: 'Bengal Pharma Ltd.', code: 'CUST-002', contactPerson: 'Sabrina Rahman', phone: '01812-345678', email: 'procure@bengalpharma.com', city: 'Tejgaon, Dhaka', creditLimit: 5000000, outstandingBalance: 1250000, status: 'Active' },
  { id: 'CUST003', name: 'Dhaka Steel Mills', code: 'CUST-003', contactPerson: 'Anwar Hossain', phone: '01911-456789', email: 'anwar@dhakasteel.com', city: 'Narayanganj', creditLimit: 10000000, outstandingBalance: 3420000, status: 'Active' },
  { id: 'CUST004', name: 'Nordic Electronics BD', code: 'CUST-004', contactPerson: 'Tariqul Islam', phone: '01711-567890', email: 'tariq@nordicbd.com', city: 'Dhanmondi, Dhaka', creditLimit: 1500000, outstandingBalance: 95000, status: 'Active' },
  { id: 'CUST005', name: 'Chittagong Port Authority', code: 'CUST-005', contactPerson: 'Engr. Enamul Karim', phone: '01812-678901', email: 'procurement@cpa.gov.bd', city: 'Agrabad, Chittagong', creditLimit: 20000000, outstandingBalance: 6180000, status: 'Active' },
  { id: 'CUST006', name: 'Prime Textiles Composite', code: 'CUST-006', contactPerson: 'Farid Ahmed', phone: '01611-789012', email: 'farid@primetextiles.com', city: 'Gazipur Industrial Area', creditLimit: 3000000, outstandingBalance: 2950000, status: 'Blocked' },
];

export function CustomerMasterView() {
  const [customers, setCustomers] = useState<CustomerItem[]>(SEED_CUSTOMERS);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', contactPerson: '', phone: '', email: '', city: 'Dhaka', creditLimit: '1000000' });

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      const data = await apiClient.get<any[]>('/customers');
      if (Array.isArray(data) && data.length > 0) {
        const mapped: CustomerItem[] = data.map((c) => ({
          id: c.id,
          name: c.name,
          code: c.code,
          contactPerson: c.contactPerson || c.email || 'Direct Account',
          phone: c.phone || '01700-000000',
          email: c.email || 'contact@client.com',
          city: c.address || 'Dhaka',
          creditLimit: Number(c.creditLimit ?? 1000000),
          outstandingBalance: Number(c.outstandingBalance ?? 0),
          status: c.isActive ? 'Active' : 'Blocked',
        }));
        setCustomers(mapped);
      }
    } catch {
      // Retain lively seed customers
    }
  };

  const filtered = useMemo(() => {
    return customers.filter(c => {
      const matchSearch = (c.name + ' ' + c.code + ' ' + c.contactPerson + ' ' + c.city).toLowerCase().includes(search.toLowerCase());
      const matchStatus = filterStatus === 'All' || c.status === filterStatus;
      return matchSearch && matchStatus;
    });
  }, [customers, search, filterStatus]);

  const handleCreate = () => {
    if (!form.name) return;
    const newCust: CustomerItem = {
      id: `CUST${Date.now()}`,
      name: form.name,
      code: form.code ? form.code.toUpperCase() : `CUST-${String(customers.length + 1).padStart(3, '0')}`,
      contactPerson: form.contactPerson || 'Account Executive',
      phone: form.phone || '01700-000000',
      email: form.email || `${form.name.toLowerCase().replace(/\s+/g, '')}@client.com`,
      city: form.city || 'Dhaka',
      creditLimit: Number(form.creditLimit) || 1000000,
      outstandingBalance: 0,
      status: 'Active',
    };
    setCustomers(prev => [newCust, ...prev]);
    setForm({ name: '', code: '', contactPerson: '', phone: '', email: '', city: 'Dhaka', creditLimit: '1000000' });
    setShowModal(false);
  };

  const totalReceivables = customers.reduce((s, c) => s + c.outstandingBalance, 0);
  const totalCredit = customers.reduce((s, c) => s + c.creditLimit, 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-emerald-500" />
            Customer Master Directory
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Corporate accounts, credit exposure monitoring, billing terms, and ledger receivables
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
        >
          <Plus className="w-4 h-4" /> Register Customer
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Clients', value: customers.length, color: 'text-slate-900 dark:text-white' },
          { label: 'Active Accounts', value: customers.filter(c => c.status === 'Active').length, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Total Receivables (AR)', value: `৳${(totalReceivables / 1000000).toFixed(2)}M`, color: 'text-rose-600 dark:text-rose-400' },
          { label: 'Total Credit Facility', value: `৳${(totalCredit / 1000000).toFixed(1)}M`, color: 'text-blue-600 dark:text-blue-400' },
        ].map(card => (
          <div key={card.label} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-4">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">{card.label}</div>
            <div className={`text-2xl font-extrabold ${card.color}`}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by company name, account code, contact person or city..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
          />
        </div>
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none cursor-pointer"
        >
          {['All', 'Active', 'Blocked'].map(s => (
            <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
          ))}
        </select>
      </div>

      {/* Customers Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px]">
                <th className="px-4 py-3 text-left font-semibold">Account Code</th>
                <th className="px-4 py-3 text-left font-semibold">Company / Client Name</th>
                <th className="px-4 py-3 text-left font-semibold">Contact & Phone</th>
                <th className="px-4 py-3 text-left font-semibold">Location</th>
                <th className="px-4 py-3 text-right font-semibold">Credit Limit (৳)</th>
                <th className="px-4 py-3 text-right font-semibold">Outstanding (৳)</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
                <th className="px-4 py-3 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No customer accounts found
                  </td>
                </tr>
              ) : filtered.map(c => {
                const exposureRatio = c.creditLimit > 0 ? (c.outstandingBalance / c.creditLimit) * 100 : 0;
                return (
                  <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">{c.code}</td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-white">{c.name}</div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Mail className="w-3 h-3" /> {c.email}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800 dark:text-slate-200 font-semibold">{c.contactPerson}</div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {c.phone}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{c.city}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700 dark:text-slate-300">
                      {c.creditLimit.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="font-mono font-bold text-slate-900 dark:text-white">
                        {c.outstandingBalance.toLocaleString()}
                      </div>
                      <div className={`text-[10px] font-semibold ${exposureRatio > 85 ? 'text-rose-600' : 'text-slate-400'}`}>
                        {exposureRatio.toFixed(0)}% limit used
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        c.status === 'Active'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setCustomers(prev => prev.map(x => x.id === c.id ? { ...x, status: x.status === 'Active' ? 'Blocked' as const : 'Active' as const } : x))}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                      >
                        {c.status === 'Active' ? 'Hold' : 'Unblock'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Customer Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-500" /> Register Corporate Client
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Company / Client Name *</label>
                <input
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Grameenphone Ltd."
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Account Code</label>
                  <input
                    value={form.code}
                    onChange={e => setForm(p => ({ ...p, code: e.target.value }))}
                    placeholder="CUST-007"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none uppercase font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Credit Limit (৳)</label>
                  <input
                    type="number"
                    value={form.creditLimit}
                    onChange={e => setForm(p => ({ ...p, creditLimit: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Contact Person</label>
                <input
                  value={form.contactPerson}
                  onChange={e => setForm(p => ({ ...p, contactPerson: e.target.value }))}
                  placeholder="Contact name..."
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Phone Number</label>
                  <input
                    value={form.phone}
                    onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                    placeholder="01711-xxxxxx"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">City / Address</label>
                  <input
                    value={form.city}
                    onChange={e => setForm(p => ({ ...p, city: e.target.value }))}
                    placeholder="Dhaka"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Email Address</label>
                <input
                  value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="accounts@client.com"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                className="flex-1 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
              >
                Save Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
