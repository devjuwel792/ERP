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
      createButton: 'Create Company'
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
      createButton: 'কোম্পানি তৈরি করুন'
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

