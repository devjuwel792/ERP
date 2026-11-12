import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { initPowerSync, powerSyncDb } from './powersync/PowerSyncClient';
import { CompanyForm } from './features/organization/CompanyForm';
import { SearchPalette } from './components/common/SearchPalette';
import { LanguageToggle } from './components/common/LanguageToggle';
import { DataTable } from './components/data-table/DataTable';
import { type ColumnDef } from '@tanstack/react-table';

interface DemoCompany {
  code: string;
  name: string;
  currency: string;
  status: string;
}

const sampleColumns: ColumnDef<DemoCompany>[] = [
  { accessorKey: 'code', header: 'Code' },
  { accessorKey: 'name', header: 'Company Name' },
  { accessorKey: 'currency', header: 'Currency' },
  { accessorKey: 'status', header: 'Status' }
];

const sampleData: DemoCompany[] = [
  { code: 'HQ-01', name: 'Dhaka Headquarter Ltd', currency: 'BDT', status: 'Active' },
  { code: 'CTG-02', name: 'Chittagong Distribution Hub', currency: 'BDT', status: 'Active' }
];

export function App() {
  const { t } = useTranslation();
  const [isDbReady, setIsDbReady] = useState(false);
  const [productCount, setProductCount] = useState<number>(0);

  useEffect(() => {
    async function setupDb() {
      await initPowerSync();
      setIsDbReady(true);
      try {
        const res = await powerSyncDb.getOptional<{ count: number }>('SELECT count(*) as count FROM products');
        setProductCount(res?.count ?? 0);
      } catch {
        // Ready
      }
    }
    setupDb();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-8 font-sans">
      <SearchPalette />
      
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="border-b border-slate-200 pb-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{t('appName')}</h1>
            <p className="text-sm text-slate-500">
              Clean Architecture + Dapper + PostgreSQL + Redis + PowerSync Local SQLite + RTK Query
            </p>
          </div>
          <div className="flex items-center gap-3">
            <LanguageToggle />
            <div className="text-xs bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full border border-slate-200">
              Press <kbd className="font-semibold text-slate-800">Ctrl + K</kbd>
            </div>
          </div>
        </header>

        <section className="bg-white p-6 rounded-lg shadow-xs border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-800 mb-2">⚡ {t('engineStatus')}</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="p-3 bg-slate-50 rounded border border-slate-100">
              <span className="text-slate-500 block">{t('sqliteStatus')}</span>
              <span className={`font-semibold ${isDbReady ? 'text-green-600' : 'text-orange-500'}`}>
                {isDbReady ? 'Connected & Operational (Web WASM / OPFS)' : 'Initializing...'}
              </span>
            </div>
            <div className="p-3 bg-slate-50 rounded border border-slate-100">
              <span className="text-slate-500 block">{t('cachedProducts')}</span>
              <span className="font-semibold text-slate-800">{productCount} items</span>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-800">{t('registeredCompanies')}</h2>
          <DataTable columns={sampleColumns} data={sampleData} />
        </section>

        <CompanyForm />
      </div>
    </div>
  );
}

export default App;
