import { useState, useMemo } from 'react';
import { useGetContractsQuery, useCreateContractMutation, useDeleteContractMutation } from './contractsApi';

export interface ContractItem {
  id: string;
  contractNumber: string;
  title: string;
  counterParty: string;
  type: 'Customer SLA' | 'Vendor Procurement' | 'Office Lease' | 'NDA Confidentiality';
  startDate: string;
  endDate: string;
  totalValue: number;
  signedStatus: 'Signed' | 'PendingSignature' | 'Draft';
}

const initialContracts: ContractItem[] = [
  { id: '1', contractNumber: 'CTR-2026-001', title: 'Enterprise Dedicated Fiber SLA Agreement', counterParty: 'Fiber@Home Telecommunications', type: 'Customer SLA', startDate: '2026-01-01', endDate: '2027-12-31', totalValue: 4800000, signedStatus: 'Signed' },
  { id: '2', contractNumber: 'CTR-2026-002', title: 'Annual Raw Steel Bulk Procurement Master Contract', counterParty: 'BSRM Steels Ltd', type: 'Vendor Procurement', startDate: '2026-03-01', endDate: '2027-02-28', totalValue: 35000000, signedStatus: 'Signed' },
  { id: '3', contractNumber: 'CTR-2026-003', title: 'Tejgaon Central Distribution Warehouse Commercial Lease', counterParty: 'Rahman Properties PLC', type: 'Office Lease', startDate: '2025-06-01', endDate: '2028-05-31', totalValue: 18000000, signedStatus: 'Signed' },
  { id: '4', contractNumber: 'CTR-2026-004', title: 'B2B Joint Venture Intellectual Property NDA', counterParty: 'Global Logistics Partners FZE', type: 'NDA Confidentiality', startDate: '2026-11-01', endDate: '2029-10-31', totalValue: 0, signedStatus: 'PendingSignature' },
];

export function ContractManagementView() {
  const { data: remoteContracts } = useGetContractsQuery();
  const [createContract] = useCreateContractMutation();
  const [deleteContract] = useDeleteContractMutation();

  const [contracts, setContracts] = useState<ContractItem[]>(initialContracts);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form
  const [newTitle, setNewTitle] = useState('');
  const [newParty, setNewParty] = useState('');
  const [newType, setNewType] = useState<ContractItem['type']>('Vendor Procurement');
  const [newValue, setNewValue] = useState('5000000');

  const displayList = useMemo(() => {
    if (remoteContracts && remoteContracts.length > 0) {
      return remoteContracts.map(rc => ({
        id: rc.id,
        contractNumber: rc.contractNumber,
        title: rc.title,
        counterParty: rc.partnerName,
        type: (rc.contractType as any) || 'Vendor Procurement',
        startDate: rc.startDate ? rc.startDate.split('T')[0] : '2026-01-01',
        endDate: rc.endDate ? rc.endDate.split('T')[0] : '2027-12-31',
        totalValue: rc.value || 0,
        signedStatus: (rc.status as any) || 'Signed',
      }));
    }
    return contracts;
  }, [remoteContracts, contracts]);

  const filtered = displayList.filter(
    (c) =>
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.counterParty.toLowerCase().includes(search.toLowerCase()) ||
      c.contractNumber.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreateContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newParty.trim()) return;

    const val = parseFloat(newValue) || 0;
    try {
      await createContract({
        contractNumber: `CTR-2026-00${displayList.length + 1}`,
        title: newTitle,
        partnerName: newParty,
        contractType: newType,
        value: val,
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0],
      }).unwrap();
    } catch {
      // Local fallback
      const newCtr: ContractItem = {
        id: Date.now().toString(),
        contractNumber: `CTR-2026-00${displayList.length + 1}`,
        title: newTitle,
        counterParty: newParty,
        type: newType,
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0],
        totalValue: val,
        signedStatus: 'Signed',
      };
      setContracts([newCtr, ...contracts]);
    }

    setIsModalOpen(false);
    setNewTitle('');
    setNewParty('');
  };

  const handleToggleSign = (id: string) => {
    setContracts((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              signedStatus: c.signedStatus === 'Signed' ? 'PendingSignature' : 'Signed',
            }
          : c
      )
    );
  };

  const handleDeleteContract = async (id: string) => {
    if (window.confirm('Delete and void this commercial legal contract?')) {
      try {
        await deleteContract({ id }).unwrap();
      } catch {
        setContracts((prev) => prev.filter((c) => c.id !== id));
      }
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <span>⚖️</span> Contract & Legal Agreement Management (Category 28)
            </h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              E-Signature Active
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Legal contracts, vendor master agreements, property leases, NDAs, and renewal surveillance
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-emerald-600/20 transition flex items-center gap-1.5 cursor-pointer"
        >
          <span>＋</span> Draft Legal Contract
        </button>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="text"
          placeholder="Search by contract #, title, or counter-party..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold">
              <th className="py-2.5 px-3">Contract # & Title</th>
              <th className="py-2.5 px-3">Counter-Party</th>
              <th className="py-2.5 px-3">Type</th>
              <th className="py-2.5 px-3">Validity Term</th>
              <th className="py-2.5 px-3">Committed Value</th>
              <th className="py-2.5 px-3">E-Signature</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                <td className="py-3 px-3">
                  <div className="font-bold text-slate-900 dark:text-white">{c.title}</div>
                  <div className="font-mono text-[11px] text-slate-400">{c.contractNumber}</div>
                </td>
                <td className="py-3 px-3 font-semibold text-slate-700 dark:text-slate-300">
                  {c.counterParty}
                </td>
                <td className="py-3 px-3 text-slate-500">{c.type}</td>
                <td className="py-3 px-3 text-slate-500 text-[11px]">
                  {c.startDate} → {c.endDate}
                </td>
                <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                  {c.totalValue > 0 ? `৳ ${c.totalValue.toLocaleString()}` : 'N/A (Standard NDA)'}
                </td>
                <td className="py-3 px-3">
                  <button
                    onClick={() => handleToggleSign(c.id)}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                      c.signedStatus === 'Signed'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    ● {c.signedStatus}
                  </button>
                </td>
                <td className="py-3 px-3 text-right">
                  <button
                    onClick={() => handleDeleteContract(c.id)}
                    className="p-1 px-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Void
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-150">
            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white mb-4">
              Draft Commercial Legal Contract
            </h4>
            <form onSubmit={handleCreateContract} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Agreement Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Master Logistics Haulage Agreement"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Counter-Party Entity
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. United Parcel Logistics Ltd"
                  value={newParty}
                  onChange={(e) => setNewParty(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Contract Type
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as ContractItem['type'])}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="Customer SLA">Customer SLA</option>
                    <option value="Vendor Procurement">Vendor Procurement</option>
                    <option value="Office Lease">Office Lease</option>
                    <option value="NDA Confidentiality">NDA Confidentiality</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Value (BDT)
                  </label>
                  <input
                    type="number"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  Commit Contract
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

