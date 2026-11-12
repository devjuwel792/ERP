import { useEffect, useState } from 'react';
import { initPowerSync, powerSyncDb } from './powersync/PowerSyncClient';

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
        // Table created via schema
      }
    }
    setupDb();
  }, []);

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <header style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '1rem', marginBottom: '2rem' }}>
        <h1 style={{ color: '#0f172a', margin: 0 }}>Enterprise ERP (Local-First Architecture)</h1>
        <p style={{ color: '#64748b', marginTop: '0.5rem' }}>
          ASP.NET Core (.NET 11) Clean Architecture + PostgreSQL + Redis + PowerSync Local SQLite
        </p>
      </header>

      <main>
        <div style={{ background: '#f8fafc', padding: '1.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
          <h2 style={{ fontSize: '1.25rem', color: '#1e293b', marginTop: 0 }}>⚡ Local-First Engine Status</h2>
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
          <p style={{ fontSize: '0.9rem', color: '#64748b' }}>
            সব অফলাইন মিউটেশন এবং রিড সরাসরি লোকাল SQLite-এ ঘটছে এবং পাওয়ারসিঙ্কের মাধ্যমে ব্যাকএন্ডে সিঙ্ক হবে।
          </p>
        </div>
      </main>
    </div>
  );
}

export default App;
