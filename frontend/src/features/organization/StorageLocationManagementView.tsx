import React, { useState } from 'react';
import {
  MapPin,
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Save,
  Warehouse,
} from 'lucide-react';
import {
  useGetStorageLocationsQuery,
  useCreateStorageLocationMutation,
  useUpdateStorageLocationMutation,
  useDeleteStorageLocationMutation,
  useGetWarehousesQuery,
  type StorageLocationItem,
} from './organizationApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';

export function StorageLocationManagementView() {
  const { confirm } = useConfirm();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [filterWarehouseId, setFilterWarehouseId] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<StorageLocationItem | null>(null);

  const [warehouseId, setWarehouseId] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [zone, setZone] = useState('');
  const [aisle, setAisle] = useState('');
  const [rack, setRack] = useState('');
  const [bin, setBin] = useState('');
  const [capacity, setCapacity] = useState<number>(500);
  const [isActive, setIsActive] = useState(true);

  const { data: warehouses = [] } = useGetWarehousesQuery();
  const { data: locations = [], isLoading } = useGetStorageLocationsQuery({
    warehouseId: filterWarehouseId || undefined,
    search: search.trim() || undefined,
  });

  const [createLoc, { isLoading: isCreating }] = useCreateStorageLocationMutation();
  const [updateLoc, { isLoading: isUpdating }] = useUpdateStorageLocationMutation();
  const [deleteLoc] = useDeleteStorageLocationMutation();

  const openCreate = () => {
    setEditing(null);
    setWarehouseId(filterWarehouseId || warehouses[0]?.id || '');
    setCode('');
    setName('');
    setZone('');
    setAisle('');
    setRack('');
    setBin('');
    setCapacity(500);
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEdit = (item: StorageLocationItem) => {
    setEditing(item);
    setWarehouseId(item.warehouseId || '');
    setCode(item.code || '');
    setName(item.name || '');
    setZone(item.zone || '');
    setAisle(item.aisle || '');
    setRack(item.rack || '');
    setBin(item.bin || '');
    setCapacity(Number(item.capacity) || 0);
    setIsActive(item.isActive !== false);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      toast.error('Bin Code and Name are required.');
      return;
    }
    try {
      const body = {
        warehouseId: warehouseId || undefined,
        code: code.trim(),
        name: name.trim(),
        zone: zone.trim() || undefined,
        aisle: aisle.trim() || undefined,
        rack: rack.trim() || undefined,
        bin: bin.trim() || undefined,
        capacity: Number(capacity) || 0,
        isActive,
      };
      if (editing) {
        await updateLoc({ id: editing.id, ...body }).unwrap();
        toast.success('Bin / Storage Location updated.');
      } else {
        await createLoc(body).unwrap();
        toast.success('Bin / Storage Location created.');
      }
      setIsModalOpen(false);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to save storage location.');
    }
  };

  const handleDelete = async (item: StorageLocationItem) => {
    const ok = await confirm({
      title: 'Delete Bin / Storage Location?',
      message: `Remove "${item.code} - ${item.name}"?`,
      type: 'danger',
      confirmText: 'Delete',
      cancelText: 'Cancel',
    });
    if (!ok) return;
    try {
      await deleteLoc(item.id).unwrap();
      toast.success('Storage location deleted.');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to delete storage location.');
    }
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-blue-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Bin / Storage Locations ({locations.length})
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Manage warehouse zones, aisles, racks, and bins for GRN & inventory placement
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-48">
            <SearchableSelect
              size="sm"
              isClearable
              placeholder="All Warehouses"
              value={filterWarehouseId}
              onChange={(val) => setFilterWarehouseId(val)}
              options={warehouses.map((w: any) => ({
                value: w.id,
                label: w.name,
                sublabel: w.code,
              }))}
            />
          </div>

          <div className="relative w-48">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, name, zone..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Bin / Location
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase">
              <th className="px-3 py-2">Code</th>
              <th className="px-3 py-2">Location Name</th>
              <th className="px-3 py-2">Warehouse</th>
              <th className="px-3 py-2">Zone / Aisle / Rack / Bin</th>
              <th className="px-3 py-2 text-right">Capacity</th>
              <th className="px-3 py-2 text-center">Status</th>
              <th className="px-3 py-2 text-center w-24">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  Loading storage locations...
                </td>
              </tr>
            ) : locations.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  No bins or storage locations found.
                </td>
              </tr>
            ) : (
              locations.map((loc) => (
                <tr key={loc.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                  <td className="px-3 py-2 font-mono font-bold text-blue-600 dark:text-blue-400">
                    {loc.code}
                  </td>
                  <td className="px-3 py-2 font-semibold text-slate-900 dark:text-white">
                    {loc.name}
                  </td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Warehouse className="w-3 h-3 text-slate-400" />
                      {loc.warehouseName || 'Central Depot'}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-slate-500 dark:text-slate-400">
                    {[loc.zone, loc.aisle, loc.rack, loc.bin].filter(Boolean).join(' • ') || '-'}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">{loc.capacity || 0}</td>
                  <td className="px-3 py-2 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        loc.isActive
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                      }`}
                    >
                      {loc.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(loc)}
                        className="p-1 text-slate-500 hover:text-blue-600 rounded"
                        title="Edit"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(loc)}
                        className="p-1 text-slate-500 hover:text-rose-600 rounded"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSave}
            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg p-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editing ? `Edit Bin: ${editing.code}` : 'Add Bin / Storage Location'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="col-span-2">
                <SearchableSelect
                  label="Warehouse"
                  required
                  size="sm"
                  placeholder="Select Warehouse..."
                  value={warehouseId}
                  onChange={(val) => setWarehouseId(val)}
                  options={warehouses.map((w: any) => ({
                    value: w.id,
                    label: w.name,
                    sublabel: w.code,
                  }))}
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold block mb-1">
                  Bin Code <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="BIN-A01"
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold block mb-1">
                  Location Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rack A - Bin 01"
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold block mb-1">Zone</label>
                <input
                  type="text"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  placeholder="General / Cold / Electronics"
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold block mb-1">Aisle</label>
                <input
                  type="text"
                  value={aisle}
                  onChange={(e) => setAisle(e.target.value)}
                  placeholder="A1"
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold block mb-1">Rack</label>
                <input
                  type="text"
                  value={rack}
                  onChange={(e) => setRack(e.target.value)}
                  placeholder="Rack A"
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold block mb-1">Bin / Shelf</label>
                <input
                  type="text"
                  value={bin}
                  onChange={(e) => setBin(e.target.value)}
                  placeholder="Bin 01"
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold block mb-1">Capacity</label>
                <input
                  type="number"
                  min="0"
                  value={capacity}
                  onChange={(e) => setCapacity(parseFloat(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="flex items-center pt-4">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span className="font-semibold">Active</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreating || isUpdating}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
              >
                <Save className="w-3.5 h-3.5" />
                {isCreating || isUpdating ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
