import React, { useState, useMemo, useEffect } from 'react';
import {
  Building2,
  Save,
  RefreshCw,
  Building,
  CreditCard,
  Coins,
  ShieldCheck,
  FileText,
  MapPin,
  Mail,
  Phone,
  Settings,
  Calendar,
  Hash,
  Sliders,
  Image as ImageIcon,
  CheckCircle2,
  Globe2,
  Store
} from 'lucide-react';
import {
  useGetCompaniesQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useGetCompanySettingsQuery,
  useUpdateCompanySettingsMutation,
  type Company,
  type CompanySettings
} from './organizationApi';
import { toast } from '../../context/ToastContext';

type ActiveTab = 'general' | 'legal' | 'contact' | 'settings';

export const CompanyManagementView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('general');

  // Queries
  const { data: companies = [], isLoading, isFetching, refetch } = useGetCompaniesQuery();
  const currentCompany: Company | undefined = companies[0];

  const [createCompany, { isLoading: isCreating }] = useCreateCompanyMutation();
  const [updateCompany, { isLoading: isUpdating }] = useUpdateCompanyMutation();

  // Company Settings Query & Mutation
  const { data: remoteSettings, isFetching: isFetchingSettings, refetch: refetchSettings } = useGetCompanySettingsQuery(
    currentCompany?.id || '',
    { skip: !currentCompany }
  );
  const [updateSettings, { isLoading: isUpdatingSettings }] = useUpdateCompanySettingsMutation();

  // Form state
  const [formData, setFormData] = useState({
    name: 'Dhaka Enterprise Group Ltd',
    tradeName: 'Dhaka Enterprise Retail & Omnichannel Solutions',
    code: 'DEG-01',
    taxNumber: 'BIN-123456789',
    binVatNumber: 'BIN-9988776655',
    registrationNumber: 'C-89241/2020',
    tradeLicenseNo: 'TL-DCC-NORTH-049182',
    email: 'corporate@dhaka-enterprise.com',
    phone: '+88029881122',
    website: 'https://dhaka-enterprise.com',
    addressLine1: 'Plot 42, Road 11, Block D, Banani',
    addressLine2: '',
    city: 'Dhaka',
    division: 'Dhaka',
    postalCode: '1213',
    country: 'Bangladesh',
    logoUrl: '',
    darkLogoUrl: '',
    sealUrl: '',
    signatureUrl: '',
    currencyCode: 'BDT',
    isActive: true,
  });

  // Settings form state
  const [settingsData, setSettingsData] = useState<CompanySettings>({
    companyId: '',
    functionalCurrency: 'BDT',
    currencySymbol: '৳',
    timeZone: 'Asia/Dhaka',
    dateFormat: 'DD/MM/YYYY',
    fiscalYearStart: 7,
    fiscalYearEnd: 6,
    inventoryCostingMethod: 'FIFO',
    invoicePrefix: 'INV-',
    poPrefix: 'PO-',
    challanPrefix: 'DC-',
    startingSequence: 1001,
    allowMultiBranch: true,
    enforceMfa: true,
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Sync existing company data into form
  useEffect(() => {
    if (currentCompany) {
      setFormData({
        name: currentCompany.name || '',
        tradeName: currentCompany.tradeName || '',
        code: currentCompany.code || '',
        taxNumber: currentCompany.taxNumber || '',
        binVatNumber: currentCompany.binVatNumber || '',
        registrationNumber: currentCompany.registrationNumber || '',
        tradeLicenseNo: currentCompany.tradeLicenseNo || '',
        email: currentCompany.email || '',
        phone: currentCompany.phone || '',
        website: currentCompany.website || '',
        addressLine1: currentCompany.addressLine1 || '',
        addressLine2: currentCompany.addressLine2 || '',
        city: currentCompany.city || 'Dhaka',
        division: currentCompany.division || 'Dhaka',
        postalCode: currentCompany.postalCode || '1213',
        country: currentCompany.country || 'Bangladesh',
        logoUrl: currentCompany.logoUrl || '',
        darkLogoUrl: currentCompany.darkLogoUrl || '',
        sealUrl: currentCompany.sealUrl || '',
        signatureUrl: currentCompany.signatureUrl || '',
        currencyCode: currentCompany.currencyCode || 'BDT',
        isActive: currentCompany.isActive !== undefined ? currentCompany.isActive : true,
      });
    }
  }, [currentCompany]);

  // Sync settings when remoteSettings change
  useEffect(() => {
    if (currentCompany && remoteSettings) {
      setSettingsData({
        id: remoteSettings.id,
        tenantId: remoteSettings.tenantId,
        companyId: currentCompany.id,
        functionalCurrency: remoteSettings.functionalCurrency || 'BDT',
        currencySymbol: remoteSettings.currencySymbol || '৳',
        timeZone: remoteSettings.timeZone || 'Asia/Dhaka',
        dateFormat: remoteSettings.dateFormat || 'DD/MM/YYYY',
        fiscalYearStart: remoteSettings.fiscalYearStart || 7,
        fiscalYearEnd: remoteSettings.fiscalYearEnd || 6,
        inventoryCostingMethod: remoteSettings.inventoryCostingMethod || 'FIFO',
        invoicePrefix: remoteSettings.invoicePrefix || 'INV-',
        poPrefix: remoteSettings.poPrefix || 'PO-',
        challanPrefix: remoteSettings.challanPrefix || 'DC-',
        startingSequence: remoteSettings.startingSequence || 1001,
        allowMultiBranch: remoteSettings.allowMultiBranch !== undefined ? remoteSettings.allowMultiBranch : true,
        enforceMfa: remoteSettings.enforceMfa !== undefined ? remoteSettings.enforceMfa : false,
      });
    }
  }, [currentCompany, remoteSettings]);

  // Validation
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = 'Company legal name is required';
    if (!formData.code.trim()) errors.code = 'Company code is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit Handler
  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validateForm()) return;

    try {
      if (currentCompany) {
        await updateCompany({
          id: currentCompany.id,
          name: formData.name,
          tradeName: formData.tradeName,
          taxNumber: formData.taxNumber,
          binVatNumber: formData.binVatNumber,
          registrationNumber: formData.registrationNumber,
          tradeLicenseNo: formData.tradeLicenseNo,
          email: formData.email,
          phone: formData.phone,
          website: formData.website,
          addressLine1: formData.addressLine1,
          addressLine2: formData.addressLine2,
          city: formData.city,
          division: formData.division,
          postalCode: formData.postalCode,
          country: formData.country,
          logoUrl: formData.logoUrl,
          darkLogoUrl: formData.darkLogoUrl,
          sealUrl: formData.sealUrl,
          signatureUrl: formData.signatureUrl,
          currencyCode: formData.currencyCode,
          isActive: formData.isActive,
        }).unwrap();

        await updateSettings({
          ...settingsData,
          companyId: currentCompany.id,
          functionalCurrency: formData.currencyCode || settingsData.functionalCurrency,
        }).unwrap();

        toast.success('Company profile & ERP settings saved successfully.', 'Changes Saved');
      } else {
        // First-time company creation
        const res = await createCompany({
          name: formData.name,
          tradeName: formData.tradeName,
          code: formData.code,
          taxNumber: formData.taxNumber,
          binVatNumber: formData.binVatNumber,
          registrationNumber: formData.registrationNumber,
          tradeLicenseNo: formData.tradeLicenseNo,
          email: formData.email,
          phone: formData.phone,
          website: formData.website,
          addressLine1: formData.addressLine1,
          addressLine2: formData.addressLine2,
          city: formData.city,
          division: formData.division,
          postalCode: formData.postalCode,
          country: formData.country,
          logoUrl: formData.logoUrl,
          darkLogoUrl: formData.darkLogoUrl,
          sealUrl: formData.sealUrl,
          signatureUrl: formData.signatureUrl,
          currencyCode: formData.currencyCode,
        }).unwrap();

        if (res.data) {
          await updateSettings({
            ...settingsData,
            companyId: res.data,
            functionalCurrency: formData.currencyCode || 'BDT',
          }).unwrap();
        }

        toast.success('Company profile & settings initialized successfully.', 'Company Configured');
      }
      refetch();
      if (currentCompany) refetchSettings();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Could not save company profile or settings.', 'Save Failed');
    }
  };

  const isSaving = isCreating || isUpdating || isUpdatingSettings;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-[#151529] p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
            <Building2 className="w-7 h-7 text-[#4a37b3]" />
            Company Profile & Settings
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage your legal entity profile, tax/VAT credentials, corporate addresses, branding, and central ERP system settings.
          </p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              refetch();
              if (currentCompany) refetchSettings();
            }}
            className="p-2.5 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${isFetching || isFetchingSettings ? 'animate-spin text-[#4a37b3]' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={isSaving}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#4a37b3] hover:bg-[#3d2ca0] text-white text-sm font-semibold rounded-lg shadow-sm hover:shadow transition-all disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Saving Changes...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Company Information
              </>
            )}
          </button>
        </div>
      </div>

      {/* Quick Identity Summary Banner */}
      <div className="bg-white dark:bg-[#151529] p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#4a37b3] to-[#7952eb] text-white font-extrabold text-2xl flex items-center justify-center shadow-md">
            {formData.code.slice(0, 3) || 'COR'}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{formData.name || 'Primary Corporate Entity'}</h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {formData.isActive ? 'Active Entity' : 'Inactive'}
              </span>
            </div>
            {formData.tradeName && (
              <p className="text-xs font-semibold text-[#4a37b3] dark:text-purple-400 mt-0.5">
                {formData.tradeName}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400 mt-2 font-mono">
              <span className="flex items-center gap-1">
                <Hash className="w-3.5 h-3.5 text-gray-400" /> Code: <strong className="text-gray-800 dark:text-gray-200">{formData.code}</strong>
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-gray-400" /> {formData.city || 'Dhaka'}, {formData.country || 'Bangladesh'}
              </span>
              <span className="flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-gray-400" /> {currentCompany?.branchCount || 6} Operating Branches
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 bg-purple-50/70 dark:bg-[#1f1b3d]/60 rounded-xl border border-purple-100 dark:border-purple-900/40 text-center">
            <span className="text-[10px] uppercase font-bold text-gray-400 block">Currency</span>
            <span className="text-sm font-extrabold text-[#4a37b3] dark:text-purple-300">
              {formData.currencyCode} ({settingsData.currencySymbol})
            </span>
          </div>
          <div className="px-4 py-2 bg-emerald-50/70 dark:bg-emerald-950/40 rounded-xl border border-emerald-100 dark:border-emerald-900/40 text-center">
            <span className="text-[10px] uppercase font-bold text-gray-400 block">VAT / BIN</span>
            <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300 font-mono">
              {formData.binVatNumber || 'Configured'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Form Container with Integrated Navigation Tabs */}
      <div className="bg-white dark:bg-[#151529] rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/60 px-6 gap-2 overflow-x-auto">
          {[
            { id: 'general', label: 'General & Branding', icon: Building },
            { id: 'legal', label: 'Tax & Regulatory Credentials', icon: FileText },
            { id: 'contact', label: 'Address & Corporate Contacts', icon: MapPin },
            { id: 'settings', label: 'ERP & System Settings', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                className={`flex items-center gap-2 py-3.5 px-4 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                  isActive
                    ? 'border-[#4a37b3] text-[#4a37b3] dark:text-white bg-white dark:bg-[#151529]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Form Panels */}
        <form onSubmit={handleSave} className="p-8 space-y-6">
          {/* TAB 1: GENERAL & BRANDING */}
          {activeTab === 'general' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Company Legal Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Dhaka Enterprise Group Ltd."
                    className={`w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border ${
                      formErrors.name ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                    } rounded-lg text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#4a37b3]`}
                  />
                  {formErrors.name && <p className="mt-1 text-xs text-red-500">{formErrors.name}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Trade / Brand Name
                  </label>
                  <input
                    type="text"
                    value={formData.tradeName}
                    onChange={(e) => setFormData({ ...formData, tradeName: e.target.value })}
                    placeholder="e.g., Dhaka Enterprise Retail & Solutions"
                    className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Company Entity Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    placeholder="e.g., DEG-01"
                    className={`w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border ${
                      formErrors.code ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                    } rounded-lg text-sm font-mono text-gray-900 dark:text-white uppercase placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#4a37b3]`}
                  />
                  {formErrors.code && <p className="mt-1 text-xs text-red-500">{formErrors.code}</p>}
                </div>

                <div className="flex items-center gap-3 pt-6">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    <span className="ml-3 text-sm font-semibold text-gray-900 dark:text-white">
                      Active Operating Entity
                    </span>
                  </label>
                </div>
              </div>

              {/* Branding & Assets Section */}
              <div className="pt-6 border-t border-gray-100 dark:border-gray-800">
                <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[#4a37b3]" />
                  Branding & Printable Report Assets
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Light Theme Logo URL / Path
                    </label>
                    <input
                      type="text"
                      value={formData.logoUrl}
                      onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
                      placeholder="/assets/brand/company_logo.png"
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Dark Theme Logo URL / Path
                    </label>
                    <input
                      type="text"
                      value={formData.darkLogoUrl}
                      onChange={(e) => setFormData({ ...formData, darkLogoUrl: e.target.value })}
                      placeholder="/assets/brand/company_logo_dark.png"
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Official Seal / Stamp Image URL
                    </label>
                    <input
                      type="text"
                      value={formData.sealUrl}
                      onChange={(e) => setFormData({ ...formData, sealUrl: e.target.value })}
                      placeholder="/assets/brand/company_seal.png"
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Authorized Signatory Signature URL
                    </label>
                    <input
                      type="text"
                      value={formData.signatureUrl}
                      onChange={(e) => setFormData({ ...formData, signatureUrl: e.target.value })}
                      placeholder="/assets/brand/signature.png"
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TAX & REGULATORY */}
          {activeTab === 'legal' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Tax Identification Number (TIN / e-TIN)
                  </label>
                  <input
                    type="text"
                    value={formData.taxNumber}
                    onChange={(e) => setFormData({ ...formData, taxNumber: e.target.value })}
                    placeholder="e.g., TIN-123456789012"
                    className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-mono text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                  />
                  <p className="mt-1 text-[11px] text-gray-400">Used for government tax filings and withholding certificates.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Business Identification Number (BIN / VAT Registration)
                  </label>
                  <input
                    type="text"
                    value={formData.binVatNumber}
                    onChange={(e) => setFormData({ ...formData, binVatNumber: e.target.value })}
                    placeholder="e.g., BIN-9988776655"
                    className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-mono text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                  />
                  <p className="mt-1 text-[11px] text-gray-400">Displayed on standard tax invoices (Mushak 6.3) and delivery challans.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Company Registration / Incorporation Number
                  </label>
                  <input
                    type="text"
                    value={formData.registrationNumber}
                    onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                    placeholder="e.g., C-89241/2020"
                    className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-mono text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Trade License Number
                  </label>
                  <input
                    type="text"
                    value={formData.tradeLicenseNo}
                    onChange={(e) => setFormData({ ...formData, tradeLicenseNo: e.target.value })}
                    placeholder="e.g., TL-DCC-NORTH-049182"
                    className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-mono text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ADDRESS & CONTACTS */}
          {activeTab === 'contact' && (
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Head Office Registered Address (Line 1)
                </label>
                <input
                  type="text"
                  value={formData.addressLine1}
                  onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
                  placeholder="e.g., Plot 42, Road 11, Block D, Banani"
                  className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Address (Line 2 / Suite / Floor)
                </label>
                <input
                  type="text"
                  value={formData.addressLine2}
                  onChange={(e) => setFormData({ ...formData, addressLine2: e.target.value })}
                  placeholder="e.g., Level 7, Corporate Tower"
                  className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Division / State
                  </label>
                  <input
                    type="text"
                    value={formData.division}
                    onChange={(e) => setFormData({ ...formData, division: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    value={formData.postalCode}
                    onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Country
                  </label>
                  <input
                    type="text"
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Corporate Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="corporate@company.com"
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Hotline / Phone
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+88029881122"
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Official Website URL
                  </label>
                  <input
                    type="url"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    placeholder="https://company.com"
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ERP & GLOBAL SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Functional Base Currency
                  </label>
                  <select
                    value={formData.currencyCode}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({ ...formData, currencyCode: val });
                      setSettingsData({
                        ...settingsData,
                        functionalCurrency: val,
                        currencySymbol: val === 'BDT' ? '৳' : val === 'USD' ? '$' : val === 'EUR' ? '€' : '₹',
                      });
                    }}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-semibold"
                  >
                    <option value="BDT">BDT - Bangladeshi Taka (৳)</option>
                    <option value="USD">USD - US Dollar ($)</option>
                    <option value="EUR">EUR - Euro (€)</option>
                    <option value="INR">INR - Indian Rupee (₹)</option>
                    <option value="GBP">GBP - British Pound (£)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Currency Symbol
                  </label>
                  <input
                    type="text"
                    value={settingsData.currencySymbol}
                    onChange={(e) => setSettingsData({ ...settingsData, currencySymbol: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Timezone
                  </label>
                  <select
                    value={settingsData.timeZone}
                    onChange={(e) => setSettingsData({ ...settingsData, timeZone: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-semibold"
                  >
                    <option value="Asia/Dhaka">Asia/Dhaka (GMT+6)</option>
                    <option value="Asia/Kolkata">Asia/Kolkata (GMT+5:30)</option>
                    <option value="UTC">UTC (GMT+0)</option>
                    <option value="America/New_York">America/New_York (EST)</option>
                    <option value="Europe/London">Europe/London (GMT)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Fiscal Year Cycle
                  </label>
                  <select
                    value={`${settingsData.fiscalYearStart}-${settingsData.fiscalYearEnd}`}
                    onChange={(e) => {
                      const [s, end] = e.target.value.split('-').map(Number);
                      setSettingsData({ ...settingsData, fiscalYearStart: s, fiscalYearEnd: end });
                    }}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-semibold"
                  >
                    <option value="7-6">July to June (Bangladesh standard)</option>
                    <option value="1-12">January to December (Calendar Year)</option>
                    <option value="4-3">April to March (India standard)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Inventory Costing Method
                  </label>
                  <select
                    value={settingsData.inventoryCostingMethod}
                    onChange={(e) => setSettingsData({ ...settingsData, inventoryCostingMethod: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-semibold"
                  >
                    <option value="FIFO">First-In First-Out (FIFO)</option>
                    <option value="WeightedAverage">Weighted Average Cost (AVCO)</option>
                    <option value="StandardCost">Standard Costing</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Date Display Format
                  </label>
                  <select
                    value={settingsData.dateFormat}
                    onChange={(e) => setSettingsData({ ...settingsData, dateFormat: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-semibold"
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY (e.g. 14/11/2026)</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD (ISO standard)</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY (US format)</option>
                  </select>
                </div>
              </div>

              {/* Running Prefixes */}
              <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-3">
                  Document Running Prefixes & Auto-Numbering
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                      Sales Invoice Prefix
                    </label>
                    <input
                      type="text"
                      value={settingsData.invoicePrefix}
                      onChange={(e) => setSettingsData({ ...settingsData, invoicePrefix: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                      Purchase Order Prefix
                    </label>
                    <input
                      type="text"
                      value={settingsData.poPrefix}
                      onChange={(e) => setSettingsData({ ...settingsData, poPrefix: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                      Delivery Challan Prefix
                    </label>
                    <input
                      type="text"
                      value={settingsData.challanPrefix}
                      onChange={(e) => setSettingsData({ ...settingsData, challanPrefix: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                      Sequence Starting #
                    </label>
                    <input
                      type="number"
                      value={settingsData.startingSequence}
                      onChange={(e) => setSettingsData({ ...settingsData, startingSequence: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-mono font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Switches */}
              <div className="pt-4 border-t border-gray-100 dark:border-gray-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-800/40 rounded-xl border border-gray-200 dark:border-gray-700/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsData.allowMultiBranch}
                    onChange={(e) => setSettingsData({ ...settingsData, allowMultiBranch: e.target.checked })}
                    className="w-4 h-4 text-[#4a37b3] rounded focus:ring-[#4a37b3]"
                  />
                  <div>
                    <p className="text-xs font-bold text-gray-900 dark:text-white">
                      Enable Multi-Branch Governance
                    </p>
                    <p className="text-[11px] text-gray-500">
                      Allow child branches, regional warehouses, and isolated POS cash lanes under this company.
                    </p>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-800/40 rounded-xl border border-gray-200 dark:border-gray-700/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsData.enforceMfa}
                    onChange={(e) => setSettingsData({ ...settingsData, enforceMfa: e.target.checked })}
                    className="w-4 h-4 text-[#4a37b3] rounded focus:ring-[#4a37b3]"
                  />
                  <div>
                    <p className="text-xs font-bold text-gray-900 dark:text-white">
                      Enforce Staff MFA Security
                    </p>
                    <p className="text-[11px] text-gray-500">
                      Require two-factor authentication for employees and managers signing into this company.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* Bottom Action Footer */}
          <div className="pt-6 border-t border-gray-200 dark:border-gray-800 flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-8 py-3 text-sm font-semibold text-white bg-[#4a37b3] hover:bg-[#3d2ca0] rounded-lg shadow-sm transition-all disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Saving Profile & Settings...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Company Information
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
