import React, { useState } from 'react';
import { ShieldCheck, Key, CheckCircle2, RefreshCw, Server, Plus, X } from 'lucide-react';
import { useGetAccountsQuery, useSaveAccountMutation, useTestAccountConnectionMutation } from './courierApi';
import { useToast } from '../../context/ToastContext';

export function CourierAccountsView() {
  const toast = useToast();
  const { data: accounts = [], isLoading, refetch } = useGetAccountsQuery();
  const [saveAccount] = useSaveAccountMutation();
  const [testConnection] = useTestAccountConnectionMutation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [provider, setProvider] = useState('Pathao');
  const [accountName, setAccountName] = useState('');
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [storeId, setStoreId] = useState('');
  const [testingId, setTestingId] = useState<string | null>(null);

  const handleTest = async (id: string) => {
    setTestingId(id);
    try {
      const res: any = await testConnection(id).unwrap();
      toast.success(res?.message || 'Connection test successful!');
    } catch {
      toast.error('Connection test failed. Check credentials.');
    } finally {
      setTestingId(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveAccount({
        provider,
        accountName: accountName || `${provider} Account`,
        clientId,
        clientSecret,
        apiKey,
        secretKey,
        storeId,
        isActive: true,
      }).unwrap();
      setIsModalOpen(false);
      refetch();
      toast.success('Courier account configured successfully.');
    } catch {
      toast.error('Failed to save courier account.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
            <span>Integrations & Security</span>
            <span>•</span>
            <span>Courier Credentials</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Pathao & Steadfast API Credentials
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Configure secure API authentication keys, merchant IDs, and store tokens for automated booking.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          Add Courier Account
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {isLoading ? (
          <div className="col-span-2 p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border">
            Loading courier accounts...
          </div>
        ) : accounts.length === 0 ? (
          <div className="col-span-2 p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border">
            No courier accounts configured yet.
          </div>
        ) : (
          accounts.map((acc: any) => (
            <div key={acc.id} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-xl font-bold text-white ${acc.provider === 'Pathao' ? 'bg-red-600' : 'bg-blue-600'}`}>
                    {acc.provider[0]}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{acc.accountName}</h3>
                    <span className="text-xs font-semibold text-indigo-600">{acc.provider} Express</span>
                  </div>
                </div>
                <span className="px-3 py-1 bg-emerald-500/10 text-emerald-600 rounded-full text-xs font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Active
                </span>
              </div>

              <div className="space-y-2 text-xs font-mono bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-100 dark:border-slate-700/50">
                {acc.provider === 'Pathao' ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Client ID:</span>
                      <span className="text-slate-800 dark:text-slate-200">{acc.clientId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Store ID:</span>
                      <span className="text-slate-800 dark:text-slate-200">{acc.storeId || 'N/A'}</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-400">API Key:</span>
                      <span className="text-slate-800 dark:text-slate-200 truncate max-w-[200px]">{acc.apiKey || '••••••••••••'}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-400">Base URL:</span>
                  <span className="text-slate-800 dark:text-slate-200 truncate max-w-[200px]">{acc.baseUrl}</span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => handleTest(acc.id)}
                  disabled={testingId === acc.id}
                  className="flex items-center gap-1.5 px-4 py-2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 hover:bg-indigo-100 font-semibold rounded-xl transition-all text-xs"
                >
                  <Server className={`w-3.5 h-3.5 ${testingId === acc.id ? 'animate-spin' : ''}`} />
                  {testingId === acc.id ? 'Testing...' : 'Test Connection'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Account Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Configure Courier Account</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Provider *</label>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                >
                  <option value="Pathao">Pathao Courier</option>
                  <option value="Steadfast">Steadfast Courier</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Account Display Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pathao Production Merchant"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              {provider === 'Pathao' ? (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Client ID *</label>
                    <input
                      type="text"
                      required
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Client Secret *</label>
                    <input
                      type="password"
                      required
                      value={clientSecret}
                      onChange={(e) => setClientSecret(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Store ID</label>
                    <input
                      type="text"
                      value={storeId}
                      onChange={(e) => setStoreId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">API Key *</label>
                    <input
                      type="text"
                      required
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Secret Key *</label>
                    <input
                      type="password"
                      required
                      value={secretKey}
                      onChange={(e) => setSecretKey(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                    />
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-xs transition-all"
                >
                  Save Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
