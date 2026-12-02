import React, { useState } from 'react';
import { ShieldCheck, Plus, Search, Eye, Edit, Trash2, X, Save, Loader2 } from 'lucide-react';
import {
  useGetEcomWarrantyClaimsQuery,
  useUpdateEcomWarrantyClaimMutation,
  useDeleteEcomWarrantyClaimMutation,
  useGetEcomWarrantiesQuery,
  useCreateEcomWarrantyClaimMutation,
} from './ecommerceSalesApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

export function EcomWarrantyClaimsView() {
  const toast = useToast();
  const { confirm } = useConfirm();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingClaim, setViewingClaim] = useState<any>(null);
  const [warrantyId, setWarrantyId] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('Pending');
  const [resolution, setResolution] = useState('');

  const { data, isLoading, refetch } = useGetEcomWarrantyClaimsQuery({
    search: search || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    page,
    limit: 10,
  });
  const { data: warranties = [] } = useGetEcomWarrantiesQuery();
  const [createClaim, { isLoading: isCreating }] = useCreateEcomWarrantyClaimMutation();
  const [updateClaim, { isLoading: isUpdating }] = useUpdateEcomWarrantyClaimMutation();
  const [deleteClaim] = useDeleteEcomWarrantyClaimMutation();

  const claims = data?.data || [];

  const openAdd = () => {
    setEditingId(null);
    setWarrantyId('');
    setDescription('');
    setStatus('Pending');
    setResolution('');
    setModalOpen(true);
  };

  const openEdit = (c: any) => {
    setEditingId(c.id);
    setWarrantyId(c.warranty_id || '');
    setDescription(c.description || '');
    setStatus(c.status || 'Pending');
    setResolution(c.resolution || '');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!description.trim()) {
      toast.error('Issue description is required.');
      return;
    }
    try {
      if (editingId) {
        await updateClaim({ id: editingId, body: { description, status, resolution } }).unwrap();
        toast.success('Warranty claim updated.');
      } else {
        if (!warrantyId) {
          toast.error('Please select a warranty.');
          return;
        }
        await createClaim({
          warrantyId,
          claimNumber: `CLM-${Date.now().toString().slice(-6)}`,
          customerIssue: description,
          resolution,
        }).unwrap();
        toast.success('Warranty claim registered.');
      }
      setModalOpen(false);
      refetch();
    } catch {
      toast.error('Failed to save warranty claim.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            Warranty Claims
          </h1>
          <p className="text-xs text-slate-500">Manage customer warranty claims, diagnostics, and resolutions</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Warranty Claim
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search claim # or issue..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="resolved">Resolved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          </div>
        ) : claims.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs">No warranty claims found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">
                  <th className="px-3 py-2.5">Claim #</th>
                  <th className="px-3 py-2.5">Product</th>
                  <th className="px-3 py-2.5">Serial #</th>
                  <th className="px-3 py-2.5">Issue</th>
                  <th className="px-3 py-2.5 text-center">Status</th>
                  <th className="px-3 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {claims.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5 font-semibold text-indigo-600">{c.claim_number}</td>
                    <td className="px-3 py-2.5">{c.product_name || '-'}</td>
                    <td className="px-3 py-2.5 font-mono">{c.serial_number || '-'}</td>
                    <td className="px-3 py-2.5 truncate max-w-xs">{c.description}</td>
                    <td className="px-3 py-2.5 text-center">{c.status}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => setViewingClaim(c)} className="p-1.5 text-slate-600 hover:bg-slate-100 rounded">
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => openEdit(c)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded">
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={async () => {
                            const ok = await confirm({ title: 'Delete Claim', message: `Delete claim ${c.claim_number}?` });
                            if (!ok) return;
                            await deleteClaim(c.id).unwrap();
                            toast.success('Claim deleted.');
                            refetch();
                          }}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-bold text-sm">{editingId ? 'Edit Warranty Claim' : 'Register Warranty Claim'}</h3>
              <button onClick={() => setModalOpen(false)}><X className="w-4 h-4" /></button>
            </div>
            {!editingId && (
              <SearchableSelect
                label="Warranty *"
                size="sm"
                placeholder="Select Warranty / Serial..."
                value={warrantyId}
                onChange={(v) => setWarrantyId(v || '')}
                options={warranties.map((w: any) => ({
                  value: w.id,
                  label: w.serialNumber || w.productName || w.id,
                  sublabel: w.productName,
                }))}
              />
            )}
            <div>
              <label className="block font-semibold mb-1">Issue Description *</label>
              <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800">
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Resolved">Resolved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Resolution</label>
              <input value={resolution} onChange={(e) => setResolution(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setModalOpen(false)} className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg">Cancel</button>
              <button disabled={isCreating || isUpdating} onClick={handleSave} className="inline-flex items-center gap-1 px-4 py-1.5 bg-indigo-600 text-white rounded-lg font-semibold">
                <Save className="w-3.5 h-3.5" /> Save
              </button>
            </div>
          </div>
        </div>
      )}

      {viewingClaim && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-5 space-y-2 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-bold text-sm">Claim {viewingClaim.claim_number}</h3>
              <button onClick={() => setViewingClaim(null)}><X className="w-4 h-4" /></button>
            </div>
            <p><strong>Product:</strong> {viewingClaim.product_name || '-'}</p>
            <p><strong>Serial:</strong> {viewingClaim.serial_number || '-'}</p>
            <p><strong>Status:</strong> {viewingClaim.status}</p>
            <p><strong>Issue:</strong> {viewingClaim.description}</p>
            <p><strong>Resolution:</strong> {viewingClaim.resolution || '-'}</p>
          </div>
        </div>
      )}
    </div>
  );
}
