import { useState } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';

export function SaasAndComplianceView() {
  const [activeTab, setActiveTab] = useState<'saas' | 'compliance' | 'api' | 'health'>('saas');
  const [showTutorial, setShowTutorial] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🌐</span>
            <h2 className="text-lg font-bold text-slate-900">Multi-tenant SaaS, Risk & Compliance Console</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
              Sections 34-37
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Tenant subscription tiers, MRR/ARR analytics, ISO/GDPR compliance frameworks, API gateway keys, and system diagnostics.
          </p>
        </div>

        <button
          onClick={() => setShowTutorial(true)}
          className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition flex items-center gap-1.5 shadow-2xs"
        >
          <span>💡</span> Module Tutorial & SOP
        </button>
      </div>

      {showTutorial && (
        <div className="mb-6">
          <TutorialsHub initialModuleKey="Core.SaaS" onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* Tabs */}
      <div className="flex space-x-1 border-b border-slate-200 bg-white p-1 rounded-lg">
        <button
          onClick={() => setActiveTab('saas')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'saas' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          ☁️ SaaS Subscriptions (Sec 36)
        </button>
        <button
          onClick={() => setActiveTab('compliance')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'compliance' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          🛡️ Risk & Compliance (Sec 34)
        </button>
        <button
          onClick={() => setActiveTab('api')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'api' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          🔑 API Gateway & Webhooks (Sec 37)
        </button>
        <button
          onClick={() => setActiveTab('health')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'health' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          🩺 System Health (Sec 35.3)
        </button>
      </div>

      {/* SaaS Tab */}
      {activeTab === 'saas' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-slate-500">Active Tenant Tier</span>
              <p className="text-sm font-bold text-slate-900 mt-1">Enterprise Unlimited</p>
              <span className="text-[11px] text-blue-600 font-medium">Plan ID: a1111111...</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-slate-500">Monthly Recurring Revenue (MRR)</span>
              <p className="text-sm font-bold text-emerald-600 mt-1">$499.00 / mo</p>
              <span className="text-[11px] text-slate-500">Annual Billed ($4,990)</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-slate-500">Licensed User Seat Quota</span>
              <p className="text-sm font-bold text-slate-900 mt-1">3 / 500 Used</p>
              <div className="w-full bg-slate-200 rounded-full h-1.5 mt-2">
                <div className="bg-blue-600 h-1.5 rounded-full w-[2%]"></div>
              </div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-slate-500">Database Storage Quota</span>
              <p className="text-sm font-bold text-slate-900 mt-1">1.2 GB / 1,000 GB</p>
              <div className="w-full bg-slate-200 rounded-full h-1.5 mt-2">
                <div className="bg-emerald-500 h-1.5 rounded-full w-[1%]"></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compliance Tab */}
      {activeTab === 'compliance' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 text-xs">
          <h3 className="font-bold text-slate-900">Regulatory Certifications & Corporate Risk Register</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800">ISO 9001:2015 Quality Framework</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">CERTIFIED (99.2%)</span>
              </div>
              <p className="text-slate-600 mt-1">Next Recertification Audit: 15 Jan 2027</p>
              <p className="text-slate-400 text-[11px] mt-1">Scope: Full ERP Architecture & Double-entry Accounting</p>
            </div>
            <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800">NBR Bangladesh Tax & VAT Mushak 6.3</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">COMPLIANT</span>
              </div>
              <p className="text-slate-600 mt-1">Automated VDS/TDS withholding certificates enabled</p>
              <p className="text-slate-400 text-[11px] mt-1">BIN: BIN-123456789</p>
            </div>
          </div>
        </div>
      )}

      {/* API Gateway Tab */}
      {activeTab === 'api' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 text-xs">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-900">Registered REST API Keys & Webhook Dispatchers</h3>
            <button className="px-3 py-1.5 rounded bg-blue-600 text-white font-semibold">+ Generate API Key</button>
          </div>
          <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50 flex justify-between items-center">
            <div>
              <span className="font-mono font-bold text-blue-700">erp_live_sec_99a8x...</span>
              <p className="text-slate-500 mt-0.5">Scopes: read, write | Rate Limit: 600 req/min | Associated: PowerSync SQLite Sync</p>
            </div>
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">ACTIVE</span>
          </div>
        </div>
      )}

      {/* Health Tab */}
      {activeTab === 'health' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 text-xs">
          <h3 className="font-bold text-slate-900">System Diagnostics & Environment Telemetry</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
              <span className="text-slate-500">Database Engine</span>
              <p className="font-bold text-slate-900 mt-1">PostgreSQL 17 (Dapper ORM)</p>
              <span className="text-emerald-600 font-semibold text-[11px]">● Active Connections: 4</span>
            </div>
            <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
              <span className="text-slate-500">Distributed Cache</span>
              <p className="font-bold text-slate-900 mt-1">Redis 7 (Distributed Locks)</p>
              <span className="text-emerald-600 font-semibold text-[11px]">● Latency: &lt; 1ms</span>
            </div>
            <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
              <span className="text-slate-500">Local-First Client Storage</span>
              <p className="font-bold text-slate-900 mt-1">PowerSync WebAssembly (OPFS)</p>
              <span className="text-emerald-600 font-semibold text-[11px]">● Status: Synchronized</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

