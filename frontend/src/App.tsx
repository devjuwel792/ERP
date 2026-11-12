import { useEffect, useState } from 'react';
import { initPowerSync, powerSyncDb } from './powersync/PowerSyncClient';
import { CompanyForm } from './features/organization/CompanyForm';

export function App() {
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
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <header style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '1rem', marginBottom: '2rem' }}>
        <h1 style={{ color: '#0f172a', margin: 0 }}>Enterprise ERP</h1>
        <p style={{ color: '#64748b', marginTop: '0.5rem' }}>
          ASP.NET Core Clean Architecture + PostgreSQL + Redis + PowerSync Local SQLite + RTK Query
        </p>
      </header>

      <main>
        <div style={{ background: '#f8fafc', padding: '1.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
          <h2 style={{ fontSize: '1.25rem', color: '#1e293b', marginTop: 0 }}>⚡ Engine Status</h2>
          <p>
            <strong>SQLite Database Status: </strong>
            <span style={{ color: isDbReady ? '#16a34a' : '#ea580c', fontWeight: 'bold' }}>
              {isDbReady ? 'Connected & Operational (Web WASM / OPFS)' : 'Initializing...'}
            </span>
          </p>
          <p>
            <strong>Local Products Cached: </strong>
            <span>{productCount} items</span>
          </p>
        </div>

        <CompanyForm />
      </main>
    </div>
  );
}

export default App;
