import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../app/store';
import { useConfirm } from '../../context/ConfirmContext';
import {
  User,
  Shield,
  Key,
  Laptop,
  Globe,
  Bell,
  Lock,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Smartphone,
  QrCode,
  RefreshCw,
  Download,
  ExternalLink,
  LogOut,
  Mail,
  Phone,
  Building2,
  Briefcase,
  Copy,
  Check,
  Calendar,
  Layers,
  ChevronRight,
  Camera,
} from 'lucide-react';

type TabKey =
  | 'profile'
  | 'security'
  | 'sessions'
  | 'preferences'
  | 'notifications'
  | 'roles'
  | 'api'
  | 'danger';

export const AccountSettingsView: React.FC = () => {
  const { alert } = useConfirm();
  const user = useSelector((state: RootState) => state.auth.user);
  const [activeTab, setActiveTab] = useState<TabKey>('profile');
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  // Profile State
  const [profileData, setProfileData] = useState({
    firstName: user?.name?.split(' ')[0] || 'Super',
    lastName: user?.name?.split(' ').slice(1).join(' ') || 'Admin',
    displayName: user?.name || 'Super Administrator',
    email: user?.email || 'admin@erp.com',
    phone: '+880 1711-000001',
    designation: 'Chief Technology & Systems Officer',
    department: 'Enterprise Information Systems',
    branch: 'Dhaka Principal Operations HQ',
    employeeId: 'EMP-CORP-001',
    joiningDate: '2023-01-15',
    reportingManager: 'Board of Directors / CEO',
    bio: 'Oversees enterprise systems architecture, multi-tenant databases, ERP dispatch pipelines, and high-security compliance workflows.',
    location: 'Dhaka, Bangladesh',
  });

  // Password & Security State
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    logoutOthers: true,
  });
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  // Active Sessions State
  const [sessions, setSessions] = useState([
    {
      id: 'sess-1',
      device: 'Google Chrome on Windows 11',
      type: 'desktop',
      ip: '103.145.72.18',
      location: 'Dhaka, Bangladesh',
      lastActive: 'Current Session (Active now)',
      isCurrent: true,
    },
    {
      id: 'sess-2',
      device: 'Safari on iPhone 15 Pro',
      type: 'mobile',
      ip: '103.145.72.42',
      location: 'Dhaka, Bangladesh',
      lastActive: '22 minutes ago',
      isCurrent: false,
    },
    {
      id: 'sess-3',
      device: 'Edge on Windows 10 Workstation',
      type: 'desktop',
      ip: '182.160.118.5',
      location: 'Chittagong Port Branch, BD',
      lastActive: 'Yesterday at 05:42 PM',
      isCurrent: false,
    },
  ]);

  // Preferences State
  const [preferences, setPreferences] = useState({
    language: 'en',
    timezone: 'Asia/Dhaka',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '12h',
    currency: 'BDT',
    theme: 'light',
  });

  // Notifications State
  const [notifications, setNotifications] = useState({
    securityInApp: true,
    securityEmail: true,
    securitySms: true,
    approvalsInApp: true,
    approvalsEmail: true,
    approvalsSms: false,
    ordersInApp: true,
    ordersEmail: false,
    ordersSms: false,
    systemInApp: true,
    systemEmail: true,
    systemSms: false,
  });

  // API Tokens State
  const [tokens, setTokens] = useState([
    {
      id: 'pat-1',
      name: 'PowerSync OPFS Sync Agent',
      prefix: 'erp_live_opfs_...9921',
      created: '2026-10-12',
      lastUsed: '5 mins ago',
      scopes: ['read:all', 'sync:sqlite'],
    },
    {
      id: 'pat-2',
      name: 'Neon DB Migration Pipeline',
      prefix: 'erp_live_neon_...4419',
      created: '2026-11-01',
      lastUsed: '1 hour ago',
      scopes: ['write:all', 'admin:schema'],
    },
  ]);
  const [newTokenName, setNewTokenName] = useState('');

  // Backup codes
  const recoveryCodes = [
    'A8K9-3M7X-2P4Q',
    'F5N2-8R1W-9T6Y',
    'C3D7-4J8H-1V5B',
    'M9L2-6K4Z-7X3C',
    'E1R8-5T2P-0Q9W',
    'H4Y7-3U8I-2O6P',
    'Z8X5-1C4V-7B2N',
    'Q9W3-6E2R-5T8Y',
    'K2J6-8H4G-1F5D',
    'P7O1-9I3U-4Y8T',
  ];

  const handleSaveNotification = (msg: string) => {
    setSaveSuccess(msg);
    setTimeout(() => setSaveSuccess(null), 3000);
  };

  const terminateSession = (id: string) => {
    setSessions(sessions.filter((s) => s.id !== id));
    handleSaveNotification('Session revoked successfully.');
  };

  const terminateAllOtherSessions = () => {
    setSessions(sessions.filter((s) => s.isCurrent));
    handleSaveNotification('Terminated all other active sessions.');
  };

  const handleCopySecret = () => {
    navigator.clipboard.writeText('JBSWY3DPEHPK3PXP');
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleDownloadBackupCodes = () => {
    const text = `Enterprise ERP Two-Factor Recovery Codes\nUser: ${profileData.email}\nGenerated: ${new Date().toISOString()}\n\n` + recoveryCodes.join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `erp-recovery-codes-${profileData.employeeId}.txt`;
    a.click();
    handleSaveNotification('Recovery codes downloaded securely.');
  };

  const handleExportDataJson = () => {
    const dump = {
      user: profileData,
      preferences,
      sessions,
      roles: ['SuperAdmin', 'TenantAdmin', 'EnterpriseController'],
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `user-account-archive-${profileData.employeeId}.json`;
    a.click();
    handleSaveNotification('Account archive downloaded (GDPR compliant).');
  };

  // Password criteria check
  const hasMinLength = passwordForm.newPassword.length >= 8;
  const hasUpper = /[A-Z]/.test(passwordForm.newPassword);
  const hasLower = /[a-z]/.test(passwordForm.newPassword);
  const hasNumber = /[0-9]/.test(passwordForm.newPassword);
  const hasSpecial = /[^A-Za-z0-9]/.test(passwordForm.newPassword);
  const strengthScore = [hasMinLength, hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Page Header / Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#e9ebec] dark:border-[#2a2f34]">
        <div>
          <div className="flex items-center gap-2 text-[12px] text-[#878a99] mb-1">
            <span>Enterprise Settings</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>Identity & Access</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#4eb529] font-medium">Account Settings</span>
          </div>
          <h1 className="text-xl font-bold text-[#495057] dark:text-white flex items-center gap-2">
            <User className="w-6 h-6 text-[#4eb529]" />
            User Account & Profile Management
          </h1>
          <p className="text-[13px] text-[#878a99] mt-0.5">
            Manage your personal profile, credentials, security protocols, active sessions, and enterprise preferences.
          </p>
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[12px] font-semibold animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {saveSuccess}
          </div>
        )}
      </div>

      {/* Main Grid: Left Tabs Sidebar + Right Tab Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* LEFT TAB NAVIGATION */}
        <div className="bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] p-3 shadow-2xs space-y-1">
          {/* User Brief Mini Card */}
          <div className="p-3 mb-2 rounded bg-[#f3f6f9] dark:bg-[#31363c] flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#4eb529] text-white flex items-center justify-center font-bold text-base shrink-0 shadow-xs ring-2 ring-[#4eb529]/20">
              {profileData.firstName[0]}
              {profileData.lastName[0]}
            </div>
            <div className="min-w-0">
              <h4 className="text-[13px] font-bold text-[#495057] dark:text-white truncate">
                {profileData.displayName}
              </h4>
              <p className="text-[11px] text-[#878a99] truncate">{profileData.email}</p>
              <span className="inline-block mt-0.5 text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                ACTIVE SUPER ADMIN
              </span>
            </div>
          </div>

          {[
            { key: 'profile', label: 'General Profile', icon: User, desc: 'Personal & Professional' },
            { key: 'security', label: 'Security & 2FA', icon: Shield, desc: 'Password, TOTP, Recovery' },
            { key: 'sessions', label: 'Active Sessions', icon: Laptop, desc: 'Devices & Terminations' },
            { key: 'preferences', label: 'Preferences', icon: Globe, desc: 'Language, Timezone, Theme' },
            { key: 'notifications', label: 'Notifications', icon: Bell, desc: 'In-App, Email, SMS Alerts' },
            { key: 'roles', label: 'Roles & Access', icon: Layers, desc: 'Permissions Matrix & Branch' },
            { key: 'api', label: 'API Keys & SSO', icon: Key, desc: 'Tokens & OAuth Providers' },
            { key: 'danger', label: 'Danger Zone', icon: Trash2, desc: 'Export Data & Deactivation' },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as TabKey)}
                className={`w-full text-left px-3 py-2.5 rounded transition flex items-center justify-between cursor-pointer ${
                  isActive
                    ? 'bg-[#4eb529] text-white font-semibold shadow-xs'
                    : 'text-[#495057] dark:text-[#ced4da] hover:bg-[#f3f6f9] dark:hover:bg-[#31363c]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#878a99]'}`} />
                  <div className="truncate">
                    <p className="text-[13px] leading-tight">{tab.label}</p>
                    <p
                      className={`text-[10px] truncate ${
                        isActive ? 'text-white/80' : 'text-[#878a99]'
                      }`}
                    >
                      {tab.desc}
                    </p>
                  </div>
                </div>
                <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-[#878a99]'}`} />
              </button>
            );
          })}
        </div>

        {/* RIGHT PANEL CONTENT */}
        <div className="lg:col-span-3 space-y-6">
          {/* TAB 1: GENERAL PROFILE */}
          {activeTab === 'profile' && (
            <div className="bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] shadow-2xs divide-y divide-[#e9ebec] dark:divide-[#2a2f34]">
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="relative group">
                    <div className="w-18 h-18 rounded-full bg-[#4eb529] text-white flex items-center justify-center font-bold text-2xl shadow-sm ring-4 ring-[#4eb529]/15">
                      {profileData.firstName[0]}
                      {profileData.lastName[0]}
                    </div>
                    <button
                      type="button"
                      title="Upload New Avatar"
                      className="absolute bottom-0 right-0 p-1.5 rounded-full bg-white dark:bg-[#31363c] border border-[#e9ebec] dark:border-[#2a2f34] text-[#4eb529] shadow-sm hover:scale-105 transition"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#495057] dark:text-white">
                      {profileData.displayName}
                    </h3>
                    <p className="text-[12px] text-[#878a99] flex items-center gap-1.5 mt-0.5">
                      <Briefcase className="w-3.5 h-3.5 text-[#4eb529]" />
                      {profileData.designation} • {profileData.department}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Email Verified
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Phone Verified
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleSaveNotification('Profile information saved.')}
                  className="px-4 py-2 rounded bg-[#4eb529] hover:bg-[#3d9221] text-white text-[13px] font-semibold transition flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Save Profile
                </button>
              </div>

              {/* Personal Information Form */}
              <div className="p-5 space-y-4">
                <h4 className="text-[14px] font-bold text-[#495057] dark:text-white flex items-center gap-2">
                  <User className="w-4 h-4 text-[#4eb529]" />
                  Personal Information
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[12px] font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={profileData.firstName}
                      onChange={(e) => setProfileData({ ...profileData, firstName: e.target.value })}
                      className="w-full px-3 py-2 text-[13px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={profileData.lastName}
                      onChange={(e) => setProfileData({ ...profileData, lastName: e.target.value })}
                      className="w-full px-3 py-2 text-[13px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                      Display Name
                    </label>
                    <input
                      type="text"
                      value={profileData.displayName}
                      onChange={(e) => setProfileData({ ...profileData, displayName: e.target.value })}
                      className="w-full px-3 py-2 text-[13px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                      Work Location
                    </label>
                    <input
                      type="text"
                      value={profileData.location}
                      onChange={(e) => setProfileData({ ...profileData, location: e.target.value })}
                      className="w-full px-3 py-2 text-[13px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                      Corporate Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#878a99] absolute left-3 top-2.5" />
                      <input
                        type="email"
                        value={profileData.email}
                        onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                        className="w-full pl-9 pr-3 py-2 text-[13px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                      Direct Mobile (2FA Phone)
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#878a99] absolute left-3 top-2.5" />
                      <input
                        type="tel"
                        value={profileData.phone}
                        onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                        className="w-full pl-9 pr-3 py-2 text-[13px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                    Bio & Responsibilities
                  </label>
                  <textarea
                    rows={3}
                    value={profileData.bio}
                    onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
                    className="w-full px-3 py-2 text-[13px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
                  />
                </div>
              </div>

              {/* Corporate & Organizational Details (Read-only / Controlled) */}
              <div className="p-5 space-y-4 bg-[#fbfcfd] dark:bg-[#1f2535]">
                <h4 className="text-[14px] font-bold text-[#495057] dark:text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#4eb529]" />
                  Organizational Assignment & Hierarchy
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[12px]">
                  <div className="p-3 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-white dark:bg-[#262a2f]">
                    <span className="text-[#878a99] block font-medium">Employee Identifier</span>
                    <span className="font-bold text-[#495057] dark:text-white text-[13px] block mt-0.5">
                      {profileData.employeeId}
                    </span>
                  </div>
                  <div className="p-3 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-white dark:bg-[#262a2f]">
                    <span className="text-[#878a99] block font-medium">Primary Branch</span>
                    <span className="font-bold text-[#495057] dark:text-white text-[13px] block mt-0.5">
                      {profileData.branch}
                    </span>
                  </div>
                  <div className="p-3 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-white dark:bg-[#262a2f]">
                    <span className="text-[#878a99] block font-medium">Reporting Hierarchy</span>
                    <span className="font-bold text-[#495057] dark:text-white text-[13px] block mt-0.5">
                      {profileData.reportingManager}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SECURITY & 2FA */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              {/* Change Password Card */}
              <div className="bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] shadow-2xs p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#e9ebec] dark:border-[#2a2f34]">
                  <div>
                    <h3 className="text-base font-bold text-[#495057] dark:text-white flex items-center gap-2">
                      <Lock className="w-4 h-4 text-[#4eb529]" />
                      Change Account Password
                    </h3>
                    <p className="text-[12px] text-[#878a99]">
                      Ensure your account uses a robust cryptographic passphrase.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[12px] font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                      Current Password
                    </label>
                    <input
                      type="password"
                      placeholder="••••••••••••"
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                      className="w-full px-3 py-2 text-[13px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                      New Password
                    </label>
                    <input
                      type="password"
                      placeholder="Enter new password"
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                      className="w-full px-3 py-2 text-[13px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      placeholder="Re-enter new password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                      className="w-full px-3 py-2 text-[13px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
                    />
                  </div>
                </div>

                {/* Password Strength Indicator */}
                {passwordForm.newPassword && (
                  <div className="p-3 rounded bg-[#f3f6f9] dark:bg-[#31363c] space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-[#878a99]">Strength Level:</span>
                      <span
                        className={
                          strengthScore >= 4
                            ? 'text-emerald-600'
                            : strengthScore >= 3
                            ? 'text-amber-500'
                            : 'text-rose-500'
                        }
                      >
                        {strengthScore >= 4 ? 'Strong Security' : strengthScore >= 3 ? 'Medium' : 'Weak Passphrase'}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden flex gap-1">
                      <div
                        className={`h-full transition-all duration-300 ${
                          strengthScore >= 1
                            ? strengthScore >= 4
                              ? 'bg-emerald-500'
                              : strengthScore >= 3
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                            : 'bg-transparent'
                        }`}
                        style={{ width: `${(strengthScore / 5) * 100}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-[#878a99]">
                      <span className={hasMinLength ? 'text-emerald-600 font-bold' : ''}>✓ 8+ chars</span>
                      <span className={hasUpper ? 'text-emerald-600 font-bold' : ''}>✓ 1 Uppercase</span>
                      <span className={hasLower ? 'text-emerald-600 font-bold' : ''}>✓ 1 Lowercase</span>
                      <span className={hasNumber ? 'text-emerald-600 font-bold' : ''}>✓ 1 Number</span>
                      <span className={hasSpecial ? 'text-emerald-600 font-bold' : ''}>✓ 1 Symbol</span>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <label className="flex items-center gap-2 text-[12px] text-[#495057] dark:text-[#ced4da] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={passwordForm.logoutOthers}
                      onChange={(e) => setPasswordForm({ ...passwordForm, logoutOthers: e.target.checked })}
                      className="rounded border-[#e9ebec] text-[#4eb529] focus:ring-[#4eb529]"
                    />
                    Sign out of all other active sessions upon password reset
                  </label>

                  <button
                    type="button"
                    disabled={!passwordForm.currentPassword || strengthScore < 3}
                    onClick={() => handleSaveNotification('Password updated successfully.')}
                    className="px-4 py-2 rounded bg-[#4eb529] hover:bg-[#3d9221] disabled:opacity-50 text-white text-[13px] font-semibold transition cursor-pointer"
                  >
                    Update Password
                  </button>
                </div>
              </div>

              {/* Two-Factor Authentication (2FA) */}
              <div className="bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] shadow-2xs p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#e9ebec] dark:border-[#2a2f34]">
                  <div>
                    <h3 className="text-base font-bold text-[#495057] dark:text-white flex items-center gap-2">
                      <Shield className="w-4 h-4 text-emerald-600" />
                      Two-Factor Authentication (TOTP / Authenticator App)
                    </h3>
                    <p className="text-[12px] text-[#878a99]">
                      Protects your account with a time-based one-time password generated by Google Authenticator, Duo, or Microsoft Authenticator.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                        twoFactorEnabled
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300'
                      }`}
                    >
                      {twoFactorEnabled ? '2FA ENFORCED' : '2FA DISABLED'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTwoFactorEnabled(!twoFactorEnabled);
                        handleSaveNotification(twoFactorEnabled ? '2FA disabled.' : '2FA activated.');
                      }}
                      className={`px-3 py-1.5 rounded text-[12px] font-semibold transition cursor-pointer ${
                        twoFactorEnabled
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 dark:border-rose-800'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA'}
                    </button>
                  </div>
                </div>

                {twoFactorEnabled && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    {/* Setup / Re-enrollment Box */}
                    <div className="p-4 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#fbfcfd] dark:bg-[#31363c] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-bold text-[#495057] dark:text-white flex items-center gap-2">
                          <QrCode className="w-4 h-4 text-[#4eb529]" />
                          Authenticator App Linked
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowQrModal(!showQrModal)}
                          className="text-[11px] text-[#4eb529] font-semibold hover:underline"
                        >
                          {showQrModal ? 'Hide QR Code' : 'View QR & Secret'}
                        </button>
                      </div>
                      <p className="text-[11px] text-[#878a99]">
                        Linked to Google Authenticator on your primary device. Code required on every login from new IP.
                      </p>

                      {showQrModal && (
                        <div className="p-3 bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] flex flex-col items-center gap-2">
                          <div className="w-32 h-32 bg-gray-100 dark:bg-gray-800 border rounded flex items-center justify-center text-center p-2">
                            <span className="text-[10px] text-[#878a99]">
                              [QR CODE DISPLAY]<br />otpauth://totp/EnterpriseERP:admin@erp.com
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="font-mono text-[#4eb529] font-bold">JBSWY3DPEHPK3PXP</span>
                            <button
                              type="button"
                              onClick={handleCopySecret}
                              className="text-[10px] px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-[#495057] dark:text-gray-300 hover:bg-gray-200"
                            >
                              {copiedKey ? 'Copied!' : 'Copy Key'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 10 Backup Recovery Codes */}
                    <div className="p-4 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#fbfcfd] dark:bg-[#31363c] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-bold text-[#495057] dark:text-white flex items-center gap-2">
                          <Key className="w-4 h-4 text-amber-500" />
                          Emergency Recovery Codes (10)
                        </span>
                        <button
                          type="button"
                          onClick={handleDownloadBackupCodes}
                          className="text-[11px] text-[#4eb529] font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> Download TXT
                        </button>
                      </div>
                      <p className="text-[11px] text-[#878a99]">
                        Single-use codes to access your account if your authenticator device is lost or inaccessible.
                      </p>
                      <div className="grid grid-cols-2 gap-1.5 p-2 bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] font-mono text-[11px] text-[#495057] dark:text-[#ced4da]">
                        {recoveryCodes.slice(0, 4).map((code) => (
                          <div key={code} className="px-1.5 py-0.5 bg-gray-50 dark:bg-gray-800 rounded">
                            {code}
                          </div>
                        ))}
                        <div className="col-span-2 text-center text-[10px] text-[#878a99] pt-1">
                          + 6 additional backup codes stored securely
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: ACTIVE SESSIONS */}
          {activeTab === 'sessions' && (
            <div className="bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] shadow-2xs divide-y divide-[#e9ebec] dark:divide-[#2a2f34]">
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#495057] dark:text-white flex items-center gap-2">
                    <Laptop className="w-4 h-4 text-[#4eb529]" />
                    Active Devices & Sign-in Sessions
                  </h3>
                  <p className="text-[12px] text-[#878a99]">
                    Inspect devices that currently hold valid JWT tokens for your account. Terminate suspicious sessions immediately.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={terminateAllOtherSessions}
                  className="px-3.5 py-1.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[12px] font-semibold transition flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  <LogOut className="w-3.5 h-3.5" /> Log Out of All Other Devices
                </button>
              </div>

              <div className="p-5 divide-y divide-[#e9ebec] dark:divide-[#2a2f34]">
                {sessions.map((sess) => (
                  <div key={sess.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded bg-[#f3f6f9] dark:bg-[#31363c] flex items-center justify-center text-[#4eb529] shrink-0 border border-[#e9ebec] dark:border-[#2a2f34]">
                        {sess.type === 'desktop' ? (
                          <Laptop className="w-5 h-5" />
                        ) : (
                          <Smartphone className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-bold text-[#495057] dark:text-white">
                            {sess.device}
                          </span>
                          {sess.isCurrent && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                              THIS DEVICE
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-[#878a99] mt-0.5">
                          <span>IP: {sess.ip}</span>
                          <span>•</span>
                          <span>{sess.location}</span>
                          <span>•</span>
                          <span className={sess.isCurrent ? 'text-emerald-500 font-semibold' : ''}>
                            {sess.lastActive}
                          </span>
                        </div>
                      </div>
                    </div>

                    {!sess.isCurrent && (
                      <button
                        type="button"
                        onClick={() => terminateSession(sess.id)}
                        className="px-2.5 py-1 rounded text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900 transition cursor-pointer"
                      >
                        Terminate
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: PREFERENCES & LOCALIZATION */}
          {activeTab === 'preferences' && (
            <div className="bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] shadow-2xs p-5 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#e9ebec] dark:border-[#2a2f34]">
                <div>
                  <h3 className="text-base font-bold text-[#495057] dark:text-white flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#4eb529]" />
                    Regional Localization & System Preferences
                  </h3>
                  <p className="text-[12px] text-[#878a99]">
                    Set your preferred UI language, temporal timezone, date formatting, and financial currency.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSaveNotification('Preferences saved successfully.')}
                  className="px-4 py-2 rounded bg-[#4eb529] hover:bg-[#3d9221] text-white text-[13px] font-semibold transition cursor-pointer"
                >
                  Save Preferences
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                    Interface Language
                  </label>
                  <select
                    value={preferences.language}
                    onChange={(e) => setPreferences({ ...preferences, language: e.target.value })}
                    className="w-full px-3 py-2 text-[13px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
                  >
                    <option value="en">English (US / Global Enterprise)</option>
                    <option value="bn">বাংলা (Bangladesh Localization)</option>
                    <option value="ar">العربية (Arabic MENA)</option>
                    <option value="es">Español (Latin America)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                    Operating Timezone
                  </label>
                  <select
                    value={preferences.timezone}
                    onChange={(e) => setPreferences({ ...preferences, timezone: e.target.value })}
                    className="w-full px-3 py-2 text-[13px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
                  >
                    <option value="Asia/Dhaka">(GMT+06:00) Asia/Dhaka (Bangladesh Standard)</option>
                    <option value="Asia/Dubai">(GMT+04:00) Asia/Dubai (Gulf Standard)</option>
                    <option value="Europe/London">(GMT+00:00) Europe/London (GMT/BST)</option>
                    <option value="America/New_York">(GMT-05:00) America/New_York (Eastern)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                    Date Presentation Format
                  </label>
                  <select
                    value={preferences.dateFormat}
                    onChange={(e) => setPreferences({ ...preferences, dateFormat: e.target.value })}
                    className="w-full px-3 py-2 text-[13px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY (e.g. 13/11/2026)</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD (ISO 8601 e.g. 2026-11-13)</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY (US e.g. 11/13/2026)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                    Primary Currency Display
                  </label>
                  <select
                    value={preferences.currency}
                    onChange={(e) => setPreferences({ ...preferences, currency: e.target.value })}
                    className="w-full px-3 py-2 text-[13px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
                  >
                    <option value="BDT">BDT (৳ - Bangladeshi Taka)</option>
                    <option value="USD">USD ($ - United States Dollar)</option>
                    <option value="EUR">EUR (€ - Euro)</option>
                    <option value="GBP">GBP (£ - British Pound)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] shadow-2xs p-5 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#e9ebec] dark:border-[#2a2f34]">
                <div>
                  <h3 className="text-base font-bold text-[#495057] dark:text-white flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#4eb529]" />
                    Enterprise Notification Dispatch Matrix
                  </h3>
                  <p className="text-[12px] text-[#878a99]">
                    Select which transmission channels deliver real-time operational notifications to you.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSaveNotification('Notification matrix updated.')}
                  className="px-4 py-2 rounded bg-[#4eb529] hover:bg-[#3d9221] text-white text-[13px] font-semibold transition cursor-pointer"
                >
                  Save Matrix
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#e9ebec] dark:border-[#2a2f34] text-[11px] font-bold text-[#878a99] uppercase">
                      <th className="py-2.5">Category & Purpose</th>
                      <th className="py-2.5 text-center">In-App Popups</th>
                      <th className="py-2.5 text-center">Corporate Email</th>
                      <th className="py-2.5 text-center">SMS / Mobile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e9ebec] dark:divide-[#2a2f34]">
                    <tr>
                      <td className="py-3">
                        <span className="font-semibold text-[#495057] dark:text-white block">
                          Security & Sign-in Alerts
                        </span>
                        <span className="text-[11px] text-[#878a99]">
                          New device logins, password resets, 2FA recovery alerts
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        <input
                          type="checkbox"
                          checked={notifications.securityInApp}
                          onChange={(e) => setNotifications({ ...notifications, securityInApp: e.target.checked })}
                          className="rounded text-[#4eb529]"
                        />
                      </td>
                      <td className="py-3 text-center">
                        <input
                          type="checkbox"
                          checked={notifications.securityEmail}
                          onChange={(e) => setNotifications({ ...notifications, securityEmail: e.target.checked })}
                          className="rounded text-[#4eb529]"
                        />
                      </td>
                      <td className="py-3 text-center">
                        <input
                          type="checkbox"
                          checked={notifications.securitySms}
                          onChange={(e) => setNotifications({ ...notifications, securitySms: e.target.checked })}
                          className="rounded text-[#4eb529]"
                        />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3">
                        <span className="font-semibold text-[#495057] dark:text-white block">
                          Approvals & Workflow Sign-offs
                        </span>
                        <span className="text-[11px] text-[#878a99]">
                          Purchase requisitions, leave applications, payroll disbursement
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        <input
                          type="checkbox"
                          checked={notifications.approvalsInApp}
                          onChange={(e) => setNotifications({ ...notifications, approvalsInApp: e.target.checked })}
                          className="rounded text-[#4eb529]"
                        />
                      </td>
                      <td className="py-3 text-center">
                        <input
                          type="checkbox"
                          checked={notifications.approvalsEmail}
                          onChange={(e) => setNotifications({ ...notifications, approvalsEmail: e.target.checked })}
                          className="rounded text-[#4eb529]"
                        />
                      </td>
                      <td className="py-3 text-center">
                        <input
                          type="checkbox"
                          checked={notifications.approvalsSms}
                          onChange={(e) => setNotifications({ ...notifications, approvalsSms: e.target.checked })}
                          className="rounded text-[#4eb529]"
                        />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3">
                        <span className="font-semibold text-[#495057] dark:text-white block">
                          Sales Orders & Delivery Challans
                        </span>
                        <span className="text-[11px] text-[#878a99]">
                          Order placed, dispatch verified, stock threshold alerts
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        <input
                          type="checkbox"
                          checked={notifications.ordersInApp}
                          onChange={(e) => setNotifications({ ...notifications, ordersInApp: e.target.checked })}
                          className="rounded text-[#4eb529]"
                        />
                      </td>
                      <td className="py-3 text-center">
                        <input
                          type="checkbox"
                          checked={notifications.ordersEmail}
                          onChange={(e) => setNotifications({ ...notifications, ordersEmail: e.target.checked })}
                          className="rounded text-[#4eb529]"
                        />
                      </td>
                      <td className="py-3 text-center">
                        <input
                          type="checkbox"
                          checked={notifications.ordersSms}
                          onChange={(e) => setNotifications({ ...notifications, ordersSms: e.target.checked })}
                          className="rounded text-[#4eb529]"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 6: ROLES & PERMISSIONS */}
          {activeTab === 'roles' && (
            <div className="bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] shadow-2xs p-5 space-y-5">
              <div className="pb-3 border-b border-[#e9ebec] dark:border-[#2a2f34]">
                <h3 className="text-base font-bold text-[#495057] dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#4eb529]" />
                  Assigned RBAC Roles & System Permissions
                </h3>
                <p className="text-[12px] text-[#878a99]">
                  Review your active security grants, authorized modules, and operational execution privileges.
                </p>
              </div>

              <div className="p-4 rounded bg-[#f3f6f9] dark:bg-[#31363c] flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-[#878a99] block">Primary System Role</span>
                  <span className="text-[15px] font-bold text-[#4eb529] dark:text-[#a89ce6]">
                    Super Admin / Enterprise Global Controller
                  </span>
                  <span className="text-[11px] text-[#878a99] block mt-0.5">
                    Tenant ID: 00000000-0000-0000-0000-000000000001 (Master Enterprise)
                  </span>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                  FULL UNRESTRICTED ACCESS
                </span>
              </div>

              {/* Permission Matrix */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="border-b border-[#e9ebec] dark:border-[#2a2f34] text-[11px] font-bold text-[#878a99] uppercase">
                      <th className="py-2.5">Domain / Subsystem</th>
                      <th className="py-2.5 text-center">View</th>
                      <th className="py-2.5 text-center">Create</th>
                      <th className="py-2.5 text-center">Edit</th>
                      <th className="py-2.5 text-center">Delete</th>
                      <th className="py-2.5 text-center">Approve</th>
                      <th className="py-2.5 text-center">Export</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e9ebec] dark:divide-[#2a2f34]">
                    {[
                      { domain: 'Financial GL & Ledgers', read: true, write: true, edit: true, del: true, app: true, exp: true },
                      { domain: 'Sales Orders & Dispatch', read: true, write: true, edit: true, del: true, app: true, exp: true },
                      { domain: 'HRM, Payroll & Attendance', read: true, write: true, edit: true, del: true, app: true, exp: true },
                      { domain: 'Inventory & Warehousing', read: true, write: true, edit: true, del: true, app: true, exp: true },
                      { domain: 'System IAM & User Audit', read: true, write: true, edit: true, del: true, app: true, exp: true },
                    ].map((row) => (
                      <tr key={row.domain}>
                        <td className="py-2.5 font-semibold text-[#495057] dark:text-white">{row.domain}</td>
                        <td className="py-2.5 text-center text-emerald-600 font-bold">✓</td>
                        <td className="py-2.5 text-center text-emerald-600 font-bold">✓</td>
                        <td className="py-2.5 text-center text-emerald-600 font-bold">✓</td>
                        <td className="py-2.5 text-center text-emerald-600 font-bold">✓</td>
                        <td className="py-2.5 text-center text-emerald-600 font-bold">✓</td>
                        <td className="py-2.5 text-center text-emerald-600 font-bold">✓</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 7: API KEYS & CONNECTED SSO */}
          {activeTab === 'api' && (
            <div className="space-y-6">
              {/* SSO Integrations */}
              <div className="bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] shadow-2xs p-5 space-y-4">
                <div className="pb-3 border-b border-[#e9ebec] dark:border-[#2a2f34]">
                  <h3 className="text-base font-bold text-[#495057] dark:text-white flex items-center gap-2">
                    <ExternalLink className="w-4 h-4 text-[#4eb529]" />
                    Connected Social & Enterprise SSO Providers
                  </h3>
                  <p className="text-[12px] text-[#878a99]">
                    Link external identity accounts for instant single sign-on without re-entering credentials.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded border border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-red-50 text-red-600 font-bold flex items-center justify-center text-sm border border-red-200">
                        G
                      </div>
                      <div>
                        <span className="text-[13px] font-bold text-[#495057] dark:text-white block">
                          Google Workspace SSO
                        </span>
                        <span className="text-[11px] text-emerald-600 font-semibold">
                          Linked as admin@erp.com
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      CONNECTED
                    </span>
                  </div>

                  <div className="p-3.5 rounded border border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-blue-50 text-blue-600 font-bold flex items-center justify-center text-sm border border-blue-200">
                        M
                      </div>
                      <div>
                        <span className="text-[13px] font-bold text-[#495057] dark:text-white block">
                          Microsoft 365 / Entra ID
                        </span>
                        <span className="text-[11px] text-[#878a99]">Not connected</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveNotification('Microsoft SSO linked.')}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded bg-[#f3f6f9] dark:bg-[#31363c] text-[#4eb529] hover:bg-[#e9ebec]"
                    >
                      Connect
                    </button>
                  </div>
                </div>
              </div>

              {/* Personal Access Tokens (PAT) */}
              <div className="bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] shadow-2xs p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#e9ebec] dark:border-[#2a2f34]">
                  <div>
                    <h3 className="text-base font-bold text-[#495057] dark:text-white flex items-center gap-2">
                      <Key className="w-4 h-4 text-[#4eb529]" />
                      Personal Access Tokens (Developer API)
                    </h3>
                    <p className="text-[12px] text-[#878a99]">
                      API keys to authenticate programmatic requests, offline sync bots, or external pipeline scripts.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Token label (e.g. CI/CD)"
                      value={newTokenName}
                      onChange={(e) => setNewTokenName(e.target.value)}
                      className="px-2.5 py-1.5 text-[12px] rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white"
                    />
                    <button
                      type="button"
                      disabled={!newTokenName}
                      onClick={() => {
                        setTokens([
                          ...tokens,
                          {
                            id: `pat-${Date.now()}`,
                            name: newTokenName,
                            prefix: `erp_live_${Date.now().toString().slice(-4)}...`,
                            created: 'Just now',
                            lastUsed: 'Never',
                            scopes: ['read:all'],
                          },
                        ]);
                        setNewTokenName('');
                        handleSaveNotification('New access token created.');
                      }}
                      className="px-3 py-1.5 rounded bg-[#4eb529] hover:bg-[#3d9221] disabled:opacity-50 text-white text-[12px] font-semibold transition cursor-pointer"
                    >
                      Generate Token
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-[#e9ebec] dark:divide-[#2a2f34]">
                  {tokens.map((tok) => (
                    <div key={tok.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-bold text-[#495057] dark:text-white">
                            {tok.name}
                          </span>
                          <span className="font-mono text-[11px] text-[#4eb529] px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950/40">
                            {tok.prefix}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-[#878a99] mt-0.5">
                          <span>Created: {tok.created}</span>
                          <span>•</span>
                          <span>Last used: {tok.lastUsed}</span>
                          <span>•</span>
                          <span>Scopes: {tok.scopes.join(', ')}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setTokens(tokens.filter((t) => t.id !== tok.id));
                          handleSaveNotification('Token revoked.');
                        }}
                        className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 p-1"
                      >
                        Revoke
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: DANGER ZONE */}
          {activeTab === 'danger' && (
            <div className="bg-white dark:bg-[#262a2f] rounded border border-rose-200 dark:border-rose-900/40 shadow-2xs divide-y divide-[#e9ebec] dark:divide-[#2a2f34]">
              <div className="p-5 bg-rose-50/40 dark:bg-rose-950/10">
                <h3 className="text-base font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                  Danger Zone & Account Disposal
                </h3>
                <p className="text-[12px] text-[#878a99] mt-0.5">
                  Irreversible actions concerning your identity, personal archives, and organizational access rights.
                </p>
              </div>

              {/* GDPR Data Archive */}
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-[13px] font-bold text-[#495057] dark:text-white">
                    Export Personal Data Archive (GDPR Article 20)
                  </h4>
                  <p className="text-[12px] text-[#878a99] mt-0.5">
                    Download a comprehensive JSON package containing your activity history, audit logs, and account profile.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportDataJson}
                  className="px-3.5 py-2 rounded bg-gray-100 hover:bg-gray-200 dark:bg-[#31363c] dark:hover:bg-[#2a3248] text-[#495057] dark:text-white text-[12px] font-semibold transition flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#4eb529]" /> Export Account JSON
                </button>
              </div>

              {/* Account Deactivation */}
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-[13px] font-bold text-[#495057] dark:text-white">
                    Temporary Account Deactivation
                  </h4>
                  <p className="text-[12px] text-[#878a99] mt-0.5">
                    Suspend your login and API access. Your assigned tasks and enterprise history remain intact for reactivation.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSaveNotification('Deactivation request logged for enterprise administrator review.')}
                  className="px-3.5 py-2 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 dark:border-amber-900 text-[12px] font-semibold transition cursor-pointer self-start sm:self-auto"
                >
                  Deactivate Account
                </button>
              </div>

              {/* Permanent Deletion */}
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-[13px] font-bold text-rose-600">
                    Permanent Account Termination
                  </h4>
                  <p className="text-[12px] text-[#878a99] mt-0.5">
                    Revoke all credentials, purge active sessions, and mark the identity as soft-deleted across all tenant databases.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => alert({
                    title: 'Access Restricted',
                    message: 'This action is protected for Super Admin. Please contact corporate governance to revoke primary root accounts.',
                    type: 'warning',
                  })}
                  className="px-3.5 py-2 rounded bg-rose-600 hover:bg-rose-700 text-white text-[12px] font-semibold transition cursor-pointer self-start sm:self-auto"
                >
                  Delete Account
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
