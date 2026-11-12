import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  en: {
    translation: {
      appName: 'Enterprise ERP',
      engineStatus: 'Core Engine & Local-First Status',
      sqliteStatus: 'SQLite Database:',
      cachedProducts: 'Cached Offline Products:',
      registeredCompanies: 'Registered Companies',
      searchPlaceholder: 'Type a command, search menu, or customer (Ctrl+K)...',
      addCompany: 'Add New Company',
      companyName: 'Company Name',
      companyCode: 'Company Code',
      taxNumber: 'Tax Number / BIN',
      currency: 'Currency',
      createButton: 'Create Company',
      navDashboard: 'Executive Dashboard',
      navOrganization: 'Organization',
      navMasterData: 'Products & Masters',
      navSales: 'Sales & Orders',
      navPurchasing: 'Procurement',
      navInventory: 'Inventory & WMS',
      navFinance: 'Finance & GL',
      navPos: 'Retail POS',
      navCrm: 'CRM & Leads',
      metricRevenue: 'Total Revenue',
      metricExpense: 'Total Expense',
      metricNetProfit: 'Net Profit',
      metricCashInHand: 'Cash in Hand',
      metricCashAtBank: 'Cash at Bank',
      metricAr: 'Accounts Receivable',
      metricAp: 'Accounts Payable',
      metricStockValuation: 'Stock Valuation',
      metricLowStock: 'Low Stock Items',
      metricPendingPos: 'Pending POs',
      metricPendingSos: 'Pending SOs',
      metricActiveLeads: 'Active CRM Leads'
    }
  },
  bn: {
    translation: {
      appName: 'এন্টারপ্রাইজ ইআরপি',
      engineStatus: 'কোর ইঞ্জিন ও লোকাল-ফার্স্ট স্ট্যাটাস',
      sqliteStatus: 'এসকিউলাইট ডাটাবেজ:',
      cachedProducts: 'ক্যাশড অফলাইন পণ্যসমূহ:',
      registeredCompanies: 'নিবন্ধিত কোম্পানিসমূহ',
      searchPlaceholder: 'কমান্ড টাইপ করুন বা মেনু খুঁজুন (Ctrl+K)...',
      addCompany: 'নতুন কোম্পানি যুক্ত করুন',
      companyName: 'কোম্পানির নাম',
      companyCode: 'কোম্পানি কোড',
      taxNumber: 'ট্যাক্স / বিআইএন নম্বর',
      currency: 'কারেন্সি',
      createButton: 'কোম্পানি তৈরি করুন',
      navDashboard: 'নির্বাহী ড্যাশবোর্ড',
      navOrganization: 'প্রতিষ্ঠান ও শাখা',
      navMasterData: 'পণ্য ও মাস্টার ডাটা',
      navSales: 'বিক্রয় ও অর্ডার',
      navPurchasing: 'ক্রয় ব্যবস্থাপনা',
      navInventory: 'মজুদ ও ওয়্যারহাউজ',
      navFinance: 'অর্থ ও খতিয়ান',
      navPos: 'রিটেইল পিওএস',
      navCrm: 'সিআরএম ও লিড',
      metricRevenue: 'মোট রাজস্ব',
      metricExpense: 'মোট ব্যয়',
      metricNetProfit: 'নীট লাভ',
      metricCashInHand: 'নগদ তহবিল',
      metricCashAtBank: 'ব্যাংক ব্যালেন্স',
      metricAr: 'গ্রাহক বকেয়া',
      metricAp: 'সরবরাহকারী দেনা',
      metricStockValuation: 'মজুদ পণ্যের মূল্যায়ন',
      metricLowStock: 'স্বল্প মজুদ আইটেম',
      metricPendingPos: 'অপেক্ষমাণ পিও',
      metricPendingSos: 'অপেক্ষমাণ এসও',
      metricActiveLeads: 'সক্রিয় সিআরএম লিড'
    }
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;

