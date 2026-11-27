import React, { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import {
  Tag,
  Layers,
  Sliders,
  Percent,
  Plus,
  RefreshCw,
  Search,
  CheckCircle,
  Building2,
  Palette,
  Check,
} from 'lucide-react';

export function CatalogManagementView() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'brands' | 'groups' | 'attributes' | 'taxes'>('brands');
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Data states
  const [brands, setBrands] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [attributes, setAttributes] = useState<any[]>([]);
  const [taxRates, setTaxRates] = useState<any[]>([]);

  // Modals
  const [showBrandModal, setShowBrandModal] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showAttrModal, setShowAttrModal] = useState(false);
  const [showTaxModal, setShowTaxModal] = useState(false);
  const [showValModal, setShowValModal] = useState<string | null>(null);

  // Forms
  const [brandForm, setBrandForm] = useState({ name: '', code: '', logoUrl: '' });
  const [groupForm, setGroupForm] = useState({ name: '', code: '', description: '' });
  const [attrForm, setAttrForm] = useState({ name: '', code: '' });
  const [taxForm, setTaxForm] = useState({ name: '', rate: 15, taxType: 'percentage', isInclusive: false });
  const [valForm, setValForm] = useState({ value: '', hexColor: '#2563eb' });

  const loadData = async () => {
    setLoading(true);
    try {
      const [b, g, a, t] = await Promise.allSettled([
        apiClient.get('/catalog/brands'),
        apiClient.get('/catalog/groups'),
        apiClient.get('/catalog/attributes'),
        apiClient.get('/catalog/tax-rates'),
      ]);

      if (b.status === 'fulfilled' && Array.isArray(b.value)) setBrands(b.value);
      if (g.status === 'fulfilled' && Array.isArray(g.value)) setGroups(g.value);
      if (a.status === 'fulfilled' && Array.isArray(a.value)) setAttributes(a.value);
      if (t.status === 'fulfilled' && Array.isArray(t.value)) setTaxRates(t.value);
    } catch {
      // Fallback fallback demo values if backend is initializing
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/catalog/brands', brandForm);
      setShowBrandModal(false);
      setBrandForm({ name: '', code: '', logoUrl: '' });
      toast.success('Brand registered successfully.');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to create brand');
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/catalog/groups', groupForm);
      setShowGroupModal(false);
      setGroupForm({ name: '', code: '', description: '' });
      toast.success('Category group registered successfully.');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to create category group');
    }
  };

  const handleCreateAttribute = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/catalog/attributes', attrForm);
      setShowAttrModal(false);
      setAttrForm({ name: '', code: '' });
      toast.success('Product attribute registered successfully.');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to create attribute');
    }
  };

  const handleAddAttributeValue = async (attributeId: string) => {
    try {
      await apiClient.post(`/catalog/attributes/${attributeId}/values`, valForm);
      setShowValModal(null);
      setValForm({ value: '', hexColor: '#2563eb' });
      toast.success('Attribute value option added successfully.');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to add attribute value');
    }
  };

  const handleCreateTax = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/catalog/tax-rates', taxForm);
      setShowTaxModal(false);
      setTaxForm({ name: '', rate: 15, taxType: 'percentage', isInclusive: false });
      toast.success('Tax rate rule registered successfully.');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to create tax rate rule');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Layers className="w-6 h-6" />
            </span>
            Catalog & Attribute Master
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Enterprise product classifications, multi-attribute variants, tax rules, and brand registry.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {activeTab === 'brands' && (
            <button
              onClick={() => setShowBrandModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Brand
            </button>
          )}

          {activeTab === 'groups' && (
            <button
              onClick={() => setShowGroupModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Product Group
            </button>
          )}

          {activeTab === 'attributes' && (
            <button
              onClick={() => setShowAttrModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Attribute
            </button>
          )}

          {activeTab === 'taxes' && (
            <button
              onClick={() => setShowTaxModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Tax Rate
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('brands')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-colors ${
            activeTab === 'brands'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Brands ({brands.length})
        </button>

        <button
          onClick={() => setActiveTab('groups')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-colors ${
            activeTab === 'groups'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          Product Groups ({groups.length})
        </button>

        <button
          onClick={() => setActiveTab('attributes')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-colors ${
            activeTab === 'attributes'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Sliders className="w-4 h-4" />
          Attributes & Values ({attributes.length})
        </button>

        <button
          onClick={() => setActiveTab('taxes')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-colors ${
            activeTab === 'taxes'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Percent className="w-4 h-4" />
          Tax Rates & VAT ({taxRates.length})
        </button>
      </div>

      {/* Content */}
      {activeTab === 'brands' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="relative w-72">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search brands..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <span className="text-xs text-slate-400">Total Brands: {brands.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4">Brand Name</th>
                  <th className="px-6 py-4">Code</th>
                  <th className="px-6 py-4">Slug</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Registration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {brands
                  .filter((b) => b.name?.toLowerCase().includes(searchTerm.toLowerCase()))
                  .map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-6 py-4 font-medium text-slate-900 dark:text-white flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center font-bold text-indigo-600 text-xs">
                          {b.name?.substring(0, 2).toUpperCase()}
                        </div>
                        {b.name}
                      </td>
                      <td className="px-6 py-4 text-slate-500 font-mono text-xs">{b.code || 'N/A'}</td>
                      <td className="px-6 py-4 text-slate-500">{b.slug}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle className="w-3.5 h-3.5" /> Active
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-400 text-xs">
                        {new Date(b.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                {brands.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                      No brands found. Click "Add Brand" to register manufacturer brands.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'groups' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Product Groups Registry</span>
            <span className="text-xs text-slate-400">Total Groups: {groups.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4">Group Name</th>
                  <th className="px-6 py-4">Code</th>
                  <th className="px-6 py-4">Description</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {groups.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900 dark:text-white flex items-center gap-3">
                      <Layers className="w-4 h-4 text-indigo-500" />
                      {g.name}
                    </td>
                    <td className="px-6 py-4 text-slate-500 font-mono text-xs">{g.code || 'N/A'}</td>
                    <td className="px-6 py-4 text-slate-500">{g.description || 'No description provided'}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                        Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'attributes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {attributes.map((attr) => (
            <div
              key={attr.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600">
                    <Sliders className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">{attr.name}</h3>
                    <span className="text-xs text-slate-400 font-mono">{attr.code || 'ATTR'}</span>
                  </div>
                </div>
                <button
                  onClick={() => setShowValModal(attr.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold rounded-lg text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Value
                </button>
              </div>

              {/* Values pill list */}
              <div className="flex flex-wrap gap-2">
                {attr.values?.map((v: any) => (
                  <span
                    key={v.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    {v.hexColor && (
                      <span
                        className="w-3 h-3 rounded-full border border-black/10 inline-block"
                        style={{ backgroundColor: v.hexColor }}
                      />
                    )}
                    {v.value}
                  </span>
                ))}
                {(!attr.values || attr.values.length === 0) && (
                  <span className="text-xs text-slate-400 italic">No values defined yet.</span>
                )}
              </div>

              {/* Add value input if active for this attribute */}
              {showValModal === attr.id && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    New value for {attr.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="e.g. Midnight Black, XL"
                      value={valForm.value}
                      onChange={(e) => setValForm({ ...valForm, value: e.target.value })}
                      className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm"
                    />
                    <input
                      type="color"
                      value={valForm.hexColor}
                      onChange={(e) => setValForm({ ...valForm, hexColor: e.target.value })}
                      className="w-9 h-9 p-0.5 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                      title="Pick Color (Optional)"
                    />
                    <button
                      onClick={() => handleAddAttributeValue(attr.id)}
                      className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setShowValModal(null)}
                      className="px-2 py-1.5 text-slate-400 hover:text-slate-600 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'taxes' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Tax Rates & Value-Added Tax (VAT) Rules
            </span>
            <span className="text-xs text-slate-400">Total Tax Rates: {taxRates.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4">Tax Name</th>
                  <th className="px-6 py-4">Rate (%)</th>
                  <th className="px-6 py-4">Calculation Mode</th>
                  <th className="px-6 py-4">Pricing Inclusion</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {taxRates.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900 dark:text-white flex items-center gap-3">
                      <Percent className="w-4 h-4 text-emerald-500" />
                      {t.name}
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">{t.rate}%</td>
                    <td className="px-6 py-4 text-slate-500 capitalize">{t.taxType || 'Percentage'}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                          t.isInclusive
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                            : 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400'
                        }`}
                      >
                        {t.isInclusive ? 'Tax Inclusive' : 'Tax Exclusive'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                        Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Brand Create Modal */}
      {showBrandModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Register Brand</h3>
            <form onSubmit={handleCreateBrand} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Brand Name *
                </label>
                <input
                  type="text"
                  required
                  value={brandForm.name}
                  onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
                  placeholder="e.g. Apex Premier, Lotto, Nike"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Brand Code
                </label>
                <input
                  type="text"
                  value={brandForm.code}
                  onChange={(e) => setBrandForm({ ...brandForm, code: e.target.value })}
                  placeholder="e.g. BR-APX"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBrandModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs"
                >
                  Save Brand
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tax Create Modal */}
      {showTaxModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">New Tax Rate Rule</h3>
            <form onSubmit={handleCreateTax} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Tax Name *
                </label>
                <input
                  type="text"
                  required
                  value={taxForm.name}
                  onChange={(e) => setTaxForm({ ...taxForm, name: e.target.value })}
                  placeholder="e.g. Standard VAT 15%"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Rate Percentage (%) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={taxForm.rate}
                  onChange={(e) => setTaxForm({ ...taxForm, rate: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="taxInclusive"
                  checked={taxForm.isInclusive}
                  onChange={(e) => setTaxForm({ ...taxForm, isInclusive: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="taxInclusive" className="text-sm text-slate-700 dark:text-slate-300">
                  Tax is already included in catalog retail price
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTaxModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs"
                >
                  Save Tax Rate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

