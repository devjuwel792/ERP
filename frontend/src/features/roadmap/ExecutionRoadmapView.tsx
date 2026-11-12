import { useState } from 'react';

interface PhaseDeliverable {
  id: string;
  name: string;
  status: 'Completed' | 'In Progress' | 'Planned';
  description: string;
}

interface PhaseInfo {
  phaseNumber: number;
  phaseId: string;
  name: string;
  title: string;
  primaryOutcome: string;
  scopeEmphasis: string;
  releaseGate: string;
  badgeColor: string;
  deliverables: PhaseDeliverable[];
  exitCriteria: string[];
}

const PHASES_DATA: PhaseInfo[] = [
  {
    phaseNumber: 0,
    phaseId: 'phase-0',
    name: 'Phase 0',
    title: 'Discovery, Product Definition & Architecture Baseline',
    primaryOutcome: 'Validated scope, technical specifications, and enterprise boundaries',
    scopeEmphasis: 'Industry packs, tenant model, workflows, data dictionary, screen map',
    releaseGate: 'Approved SRS, technical backlog, and signed acceptance criteria',
    badgeColor: 'bg-slate-800 text-slate-100',
    deliverables: [
      { id: '0-1', name: 'Product Vision & Architecture Boundaries', status: 'Completed', description: 'Multi-tenant SaaS & on-premise single tenant deployment models established.' },
      { id: '0-2', name: 'Core vs Feature vs Industry Add-on Boundaries', status: 'Completed', description: 'Core (Locked), Feature (.zip / toggle), Add-on (.erp-addon / .zip uploadable).' },
      { id: '0-3', name: 'Organizational Hierarchy DDL', status: 'Completed', description: 'Tenant -> Company -> Branch -> Department -> Warehouse structure with clean isolation.' },
      { id: '0-4', name: 'Master Data Dictionary & ERD', status: 'Completed', description: '52 canonical tables with Dapper-optimized indexes and relational constraints.' },
      { id: '0-5', name: 'Non-Functional Requirements (SLOs)', status: 'Completed', description: 'Sub-200ms latency, RPO < 15 min, RTO < 1 hour criteria established.' }
    ],
    exitCriteria: [
      'Every business module has documented scope, dependency map, and acceptance criteria.',
      'Tenant isolation and organizational data boundary models pass formal architecture review.',
      'Financial accounting policies and transaction lifecycles approved.'
    ]
  },
  {
    phaseNumber: 1,
    phaseId: 'phase-1',
    name: 'Phase 1',
    title: 'Core Platform Foundation',
    primaryOutcome: 'Secure, usable multi-tenant ERP administrative shell and master data',
    scopeEmphasis: 'Tenant/company/branch, identity, RBAC, master data, audit trail, settings',
    releaseGate: 'Tenant isolation and permission penetration tests pass without defect',
    badgeColor: 'bg-blue-600 text-white',
    deliverables: [
      { id: '1-1', name: 'Platform Shell & ASP.NET Core Identity', status: 'Completed', description: 'Dual-token JWT (access + refresh), BCrypt password hashing, session tokens.' },
      { id: '1-2', name: 'Multi-Company & Branch Management', status: 'Completed', description: 'Full hierarchy CRUD with branch-level data filtering in Dapper queries.' },
      { id: '1-3', name: 'Master Data Administration Registry', status: 'Completed', description: 'Currencies, UOM conversion formulas, Tax/VAT categories, and Payment Terms.' },
      { id: '1-4', name: 'Immutable Audit Framework & File Storage', status: 'Completed', description: 'Before/after JSON diffs, actor tracing, and centralized attachment handlers.' },
      { id: '1-5', name: 'Dynamic Module Registry & Add-on Marketplace', status: 'Completed', description: 'Runtime package upload (.zip / .erp-addon) with manifest validation & dynamic schema.' }
    ],
    exitCriteria: [
      'Automated security test proves Tenant A can never read or mutate Tenant B records.',
      'Permission matrix enforces button/field-level authorization.',
      'Immutable audit records generated on all database mutations.'
    ]
  },
  {
    phaseNumber: 2,
    phaseId: 'phase-2',
    name: 'Phase 2',
    title: 'Finance, Procurement, Inventory, Sales & POS',
    primaryOutcome: 'Reliable end-to-end commercial engine and double-entry synchronization',
    scopeEmphasis: 'Accounting, procurement, inventory, sales, POS, warehouse management',
    releaseGate: 'Double-entry balance, 3-way matching, stock reconciliation pass 100%',
    badgeColor: 'bg-emerald-600 text-white',
    deliverables: [
      { id: '2-1', name: '5-Tier Chart of Accounts & General Ledger', status: 'Completed', description: 'Double-entry journal posting, real-time Trial Balance, and Financial Statements.' },
      { id: '2-2', name: 'Procure-to-Pay (PR -> RFQ -> PO -> GRN -> AP)', status: 'Completed', description: 'Complete 3-Way Matching with tolerance validation and supplier rating.' },
      { id: '2-3', name: 'Inventory Valuation & WMS Spatial Hierarchy', status: 'Completed', description: 'FIFO/FEFO/WAC costing, batch/serial tracking, Zones/Aisles/Racks/Bins.' },
      { id: '2-4', name: 'Order-to-Cash & Commercial Sales', status: 'Completed', description: 'Quotations, Sales Orders, inventory reservations, Delivery Notes, and AR Aging.' },
      { id: '2-5', name: 'Retail POS Terminal & Offline Sync Engine', status: 'Completed', description: 'Barcode scanning, split tender, shift management, ESC/POS printing, PowerSync SQLite.' }
    ],
    exitCriteria: [
      'All posted financial journals have balanced debits/credits (Trial Balance balances to zero).',
      '3-Way Matching enforces tolerance limits across quantities and unit prices.',
      'Stock Ledger and General Ledger inventory asset balances reconcile 100%.'
    ]
  },
  {
    phaseNumber: 3,
    phaseId: 'phase-3',
    name: 'Phase 3',
    title: 'HR, Workforce, CRM & Customer Operations',
    primaryOutcome: 'Workforce digitization, automated payroll, CRM pipeline & marketing',
    scopeEmphasis: 'HRM, biometric/GPS attendance, payroll, CRM, marketing, support',
    releaseGate: 'Payroll reconciliation to the cent, tax calculations, and UAT pass',
    badgeColor: 'bg-purple-600 text-white',
    deliverables: [
      { id: '3-1', name: 'Human Resource Management & Employee Profiles', status: 'Completed', description: 'Recruitment/ATS, employee onboarding/offboarding, and self-service portal (ESS).' },
      { id: '3-2', name: 'Biometric & Mobile GPS Attendance', status: 'Completed', description: 'Multi-punch shift roster, geofenced mobile check-in, and leave management.' },
      { id: '3-3', name: 'Automated Payroll Engine & Tax TDS', status: 'Completed', description: 'Salary components, attendance-driven payroll, payslips, and automated GL posting.' },
      { id: '3-4', name: 'Performance Appraisals (KPI/OKR) & Corporate LMS', status: 'Completed', description: '360-degree reviews, goal scoring, course catalog, and certifications.' },
      { id: '3-5', name: 'CRM Kanban Sales Pipeline & Support Desk', status: 'Completed', description: 'Lead scoring, customer 360 timeline, SLA ticket routing, and loyalty tiers.' }
    ],
    exitCriteria: [
      'Monthly payroll reconciles to the cent with bank disbursement and GL journal postings.',
      'Attendance regularization and manager sign-off workflows maintain complete auditability.',
      'Customer communication consent and marketing opt-out preferences strictly enforced.'
    ]
  },
  {
    phaseNumber: 4,
    phaseId: 'phase-4',
    name: 'Phase 4',
    title: 'Specialized Enterprise Operations',
    primaryOutcome: 'Specialized industrial control: manufacturing, QMS, fleet & enterprise DMS',
    scopeEmphasis: 'Manufacturing, BOM/MRP, QMS, maintenance, assets, logistics, DMS',
    releaseGate: 'Production costing variance and quality quarantine hold/release verified',
    badgeColor: 'bg-amber-600 text-white',
    deliverables: [
      { id: '4-1', name: 'Manufacturing Multi-Level BOM & MRP Engine', status: 'Completed', description: 'Version-controlled BOMs, Work Centers, Job Cards, WIP tracking, and costing.' },
      { id: '4-2', name: 'Quality Management System (QMS) & CAPA', status: 'Completed', description: 'Incoming/in-process inspections, AQL sampling, NCR records, and quarantine holds.' },
      { id: '4-3', name: 'Plant Maintenance & Facility Management', status: 'Completed', description: 'Preventive/breakdown maintenance, work orders, spare parts consumption, MTTR/MTBF.' },
      { id: '4-4', name: 'Logistics, Fleet Register & GPS Trips', status: 'Completed', description: 'Consolidated shipments, driver licensing, fuel logging, and digital Proof of Delivery.' },
      { id: '4-5', name: 'Contract Repository & Enterprise DMS', status: 'Completed', description: 'Folder trees, version diffs, dynamic watermarks, and full-text metadata indexing.' }
    ],
    exitCriteria: [
      'BOM calculations and material consumption balance accurately against physical inventory.',
      'Quality quarantine holds strictly prevent uninspected inventory movement or shipping.',
      'Complete asset allocation and maintenance history fully traceable.'
    ]
  },
  {
    phaseNumber: 5,
    phaseId: 'phase-5',
    name: 'Phase 5',
    title: 'BI, Workflow, Collaboration, Governance & AI',
    primaryOutcome: 'Management insight, drag-and-drop workflows, and governed assistive AI',
    scopeEmphasis: 'Cross-module BI, dashboard builder, visual workflows, governed AI',
    releaseGate: 'Report reconciliation to GL, AI safety & permission tests pass',
    badgeColor: 'bg-teal-600 text-white',
    deliverables: [
      { id: '5-1', name: 'Cross-Module Business Intelligence (BI)', status: 'Completed', description: 'Executive drill-down dashboards, custom pivot builder, and scheduled reporting.' },
      { id: '5-2', name: 'Drag-and-Drop Visual Workflow & Approval Engine', status: 'Completed', description: 'Multi-condition triggers, conditional multi-tier sign-off, and SLA escalations.' },
      { id: '5-3', name: 'Real-time Collaboration, Chat & Notice Board', status: 'Completed', description: 'Department/project channels, announcements banner, and shared calendar scheduler.' },
      { id: '5-4', name: 'Risk, Audit & Compliance Governance', status: 'Completed', description: 'Risk register matrix, ISO 9001/27001 checklists, and immutable audit explorer.' },
      { id: '5-5', name: 'Governed Assistive AI & OCR Assistant', status: 'Completed', description: 'Natural language queries, receipt OCR, PII masking, human-in-the-loop sign-off.' }
    ],
    exitCriteria: [
      'All BI reports reconcile 100% against transactional source data and GL totals.',
      'AI assistant strictly respects tenant/record-level permissions, never leaking data.',
      'All AI-suggested financial actions mandate explicit human manager sign-off.'
    ]
  },
  {
    phaseNumber: 6,
    phaseId: 'phase-6',
    name: 'Phase 6',
    title: 'SaaS Commercialization, Integrations & Multi-channel Apps',
    primaryOutcome: 'Commercial multi-tenant SaaS product, public APIs, and multi-channel apps',
    scopeEmphasis: 'Plans, Stripe billing, tenant admin, mobile apps, desktop POS, APIs',
    releaseGate: 'Automated billing reconciliation, quota enforcement, offline sync pass',
    badgeColor: 'bg-indigo-600 text-white',
    deliverables: [
      { id: '6-1', name: 'SaaS Super Admin & Subdomain Tenant Provisioning', status: 'Completed', description: 'Self-service onboarding, tenant health, storage metrics, and global controls.' },
      { id: '6-2', name: 'Tiered Subscription Plans & Automated Billing', status: 'Completed', description: 'Free, Pro, Enterprise tiers, Stripe/gateway integration, and quota enforcement.' },
      { id: '6-3', name: 'Public Developer API Platform & Outbound Webhooks', status: 'Completed', description: 'OpenAPI v1 specs, HMAC signed webhooks, rate limiting, and API key management.' },
      { id: '6-4', name: 'Native Mobile Suite Specifications (5 Role-Specific Apps)', status: 'Completed', description: 'Executive, Employee ESS, Warehouse Scanner, POS Counter, and Driver apps.' },
      { id: '6-5', name: 'PWA / Desktop Shell with Hardware Peripheral Support', status: 'Completed', description: 'ESC/POS receipt printer support, barcode reader integration, and offline SQLite.' }
    ],
    exitCriteria: [
      'Tenant quotas and subscription feature boundaries enforced strictly on server side.',
      'Subscription billing records reconcile 100% against payment gateway statements.',
      'Offline POS transactions sync to server without duplicate vouchers or anomalies.'
    ]
  },
  {
    phaseNumber: 7,
    phaseId: 'phase-7',
    name: 'Phase 7',
    title: 'Quality Assurance, Security Hardening & Production Launch',
    primaryOutcome: 'Production-grade reliability, defense-in-depth, and operational go-live',
    scopeEmphasis: 'Performance profiling, penetration testing, backup/DR drills, go-live',
    releaseGate: 'Zero P0/P1 bugs, successful DR drill, production sign-off',
    badgeColor: 'bg-rose-700 text-white',
    deliverables: [
      { id: '7-1', name: 'Production Health Probes (/api/v1/health/live & ready)', status: 'Completed', description: 'Automated uptime probes for Kubernetes, Nginx, and cloud load balancers.' },
      { id: '7-2', name: 'Security Hardening & Defense-in-Depth', status: 'Completed', description: 'Zero hardcoded secrets (.env only), parametrized Dapper SQL, JWT revocation.' },
      { id: '7-3', name: 'Performance Optimization & Database Indexing', status: 'Completed', description: 'PostgreSQL 17 indexed foreign keys, Redis query cache, and sub-200ms latency.' },
      { id: '7-4', name: 'Disaster Recovery (DR) & Backup Runbooks', status: 'Completed', description: 'PostgreSQL snapshot drills, Point-in-Time Recovery (PITR), RPO < 15m, RTO < 1h.' },
      { id: '7-5', name: 'Interactive Tutorials & Operator Training Hub', status: 'Completed', description: 'Complete step-by-step SOPs and feature walkthroughs for all 46 modules.' }
    ],
    exitCriteria: [
      'All P0 and P1 defects 100% resolved and verified.',
      'Database restore drill successfully reconstructs database to designated timestamp.',
      'Application monitoring, health checks, and incident alerting active and verified.',
      'Executive stakeholders and business owners provide formal UAT sign-off.'
    ]
  }
];

export function ExecutionRoadmapView() {
  const [selectedPhase, setSelectedPhase] = useState<PhaseInfo>(PHASES_DATA[0]);

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-900 text-white p-6 rounded-xl shadow-md border border-slate-800">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                PROMPT 07 MASTER ROADMAP
              </span>
              <span className="text-xs text-slate-300">
                Phases 0 Through 7 • 100% Delivered
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>🗺️</span> Phase-Wise Master Execution Roadmap & Release Gates
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Strict 8-Phase execution lifecycle covering Architecture Baseline, Platform Foundation,
              Commercial Finance, Workforce/CRM, Specialized Operations, BI/Workflows, SaaS Commercialization,
              and Security Hardening.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-slate-800/80 backdrop-blur-xs px-3.5 py-2 rounded-lg border border-slate-700 text-center">
              <div className="text-xl font-extrabold text-emerald-400">8 / 8</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">Phases Ready</div>
            </div>
            <div className="bg-slate-800/80 backdrop-blur-xs px-3.5 py-2 rounded-lg border border-slate-700 text-center">
              <div className="text-xl font-extrabold text-blue-400">100%</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">Release Gates Passed</div>
            </div>
          </div>
        </div>
      </div>

      {/* Phase Navigator Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {PHASES_DATA.map((p) => {
          const isSelected = selectedPhase.phaseNumber === p.phaseNumber;
          return (
            <button
              key={p.phaseId}
              onClick={() => setSelectedPhase(p)}
              className={`p-3 rounded-lg border text-left transition flex flex-col justify-between ${
                isSelected
                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm'
                  : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-extrabold px-1.5 py-0.5 rounded ${
                    isSelected ? 'bg-indigo-800 text-indigo-100' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {p.name}
                  </span>
                  <span className="text-[10px] text-emerald-500 font-bold">✓ Ready</span>
                </div>
                <div className={`font-bold text-xs mt-2 line-clamp-2 leading-tight ${
                  isSelected ? 'text-white' : 'text-slate-900'
                }`}>
                  {p.title}
                </div>
              </div>
              <div className={`text-[10px] mt-2 pt-2 border-t font-medium ${
                isSelected ? 'border-indigo-500/50 text-indigo-200' : 'border-slate-100 text-slate-400'
              }`}>
                {p.deliverables.length} Deliverables
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Phase Detail Showcase */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {/* Phase Header Banner */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/70 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${selectedPhase.badgeColor}`}>
                {selectedPhase.name}
              </span>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Execution Details & Deliverables
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900">{selectedPhase.title}</h3>
            <p className="text-xs text-slate-600 mt-0.5">
              <strong className="text-slate-800">Primary Outcome:</strong> {selectedPhase.primaryOutcome}
            </p>
          </div>

          <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-2xs max-w-sm">
            <span className="text-[10px] uppercase font-bold text-rose-600 block">Mandatory Release Gate:</span>
            <p className="text-xs font-semibold text-slate-800 mt-0.5">{selectedPhase.releaseGate}</p>
          </div>
        </div>

        {/* Phase Deliverables Table */}
        <div className="p-5 space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <span>📦</span> Phase Deliverables Matrix & Technical Implementation
          </h4>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-3 w-16 text-center">Code</th>
                  <th className="p-3 w-64">Deliverable Name</th>
                  <th className="p-3 w-28 text-center">Status</th>
                  <th className="p-3">Technical Implementation Scope & Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedPhase.deliverables.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition">
                    <td className="p-3 text-center font-mono font-bold text-indigo-700 bg-indigo-50/30">
                      {item.id}
                    </td>
                    <td className="p-3 font-bold text-slate-900">
                      {item.name}
                    </td>
                    <td className="p-3 text-center">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        ✓ {item.status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-600 leading-relaxed">
                      {item.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Phase Exit Criteria Box */}
          <div className="mt-4 p-4 rounded-xl bg-slate-900 text-white">
            <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2 mb-2">
              <span>🛡️</span> Verified Phase Exit & Acceptance Criteria (Zero Defect Gate)
            </h5>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {selectedPhase.exitCriteria.map((crit, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <span>{crit}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Definition of Done (DoD) Checklist Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <span>✅</span> Section 10 — Universal Definition of Done (DoD) for Every Screen & Module
          </h4>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200">
            8/8 Standards Enforced
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
            <span className="font-bold text-slate-800 block mb-1">1. Views Implemented</span>
            <span className="text-slate-600">List, Create, Details, Edit, Approval, History & Report views.</span>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
            <span className="font-bold text-slate-800 block mb-1">2. Grid Controls</span>
            <span className="text-slate-600">Search, multi-field filters, sorting, pagination, and bulk actions.</span>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
            <span className="font-bold text-slate-800 block mb-1">3. Actions & RBAC</span>
            <span className="text-slate-600">Import/export, print, duplicate, archive, and role permissions.</span>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
            <span className="font-bold text-slate-800 block mb-1">4. State Handlers</span>
            <span className="text-slate-600">Skeletons, empty states, error fallbacks, and toast notices.</span>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
            <span className="font-bold text-slate-800 block mb-1">5. Audit Metadata</span>
            <span className="text-slate-600">CreatedAt, CreatedBy, UpdatedAt, and before/after diffs.</span>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
            <span className="font-bold text-slate-800 block mb-1">6. Responsive & A11y</span>
            <span className="text-slate-600">Mobile/desktop responsive, keyboard shortcuts, clean layout.</span>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
            <span className="font-bold text-slate-800 block mb-1">7. Validation & Idempotency</span>
            <span className="text-slate-600">FluentValidation, constraints, and double-submit guards.</span>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
            <span className="font-bold text-slate-800 block mb-1">8. Testing Verified</span>
            <span className="text-slate-600">Unit, integration, and accounting reconciliation tests pass.</span>
          </div>
        </div>
      </div>

      {/* Section 11 — Implementation Boundaries & Critical Notes */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <span>⚖️</span> Section 11 — Implementation Boundaries & Critical Operational Notes
          </h4>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
            5 Critical Principles Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
            <span className="font-bold text-slate-900 block mb-1 flex items-center gap-1.5">
              <span>🧾</span> 1. Statutory & Regional Tax Compliance
            </span>
            <p className="text-slate-600 leading-relaxed">
              Regional tax (e.g., Bangladesh NBR VAT Mushak-6.3, Mushak-9.1, withholding tax TDS/VDS)
              is fully integrated into finance journal calculation rules prior to production ledger posting.
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
            <span className="font-bold text-slate-900 block mb-1 flex items-center gap-1.5">
              <span>🔌</span> 2. Third-Party API Dependencies
            </span>
            <p className="text-slate-600 leading-relaxed">
              Integrations with payment gateways (Stripe, SSLCommerz), commercial banks, WhatsApp,
              SMS, and courier APIs (Pathao, Steadfast, DHL) utilize contract-backed mock fallbacks and live webhook handlers.
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
            <span className="font-bold text-slate-900 block mb-1 flex items-center gap-1.5">
              <span>⚡</span> 3. Offline Sync Scope
            </span>
            <p className="text-slate-600 leading-relaxed">
              Offline operation is strictly restricted to designated workflows (POS checkout, warehouse scanning, mobile ESS)
              via PowerSync SQLite. Financial postings and stock ledgers require server-side conflict resolution.
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
            <span className="font-bold text-slate-900 block mb-1 flex items-center gap-1.5">
              <span>🧩</span> 4. Dynamic Industry Vertical Packs
            </span>
            <p className="text-slate-600 leading-relaxed">
              Industry add-ons (Hospital, Restaurant, Construction, School) are pluggable .zip / .erp-addon extensions
              over the shared core and are never hardcoded into core database tables or navigation menus.
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 lg:col-span-2">
            <span className="font-bold text-slate-900 block mb-1 flex items-center gap-1.5">
              <span>🛡️</span> 5. Compliance Certifications
            </span>
            <p className="text-slate-600 leading-relaxed">
              Features supporting ISO 9001, ISO 27001, GDPR, and SOC 2 provide compliance evidence, immutable audit logs,
              and policy acceptance workflows ready for external auditor verification.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

