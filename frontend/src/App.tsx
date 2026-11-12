import { useEffect } from 'react';
import { initPowerSync } from './powersync/PowerSyncClient';
import { HorizonAppLayout } from './layouts/HorizonAppLayout';

export function App() {
  useEffect(() => {
    async function setupDb() {
      try {
        await initPowerSync();
      } catch {
        // Local database fallback
      }
    }
    setupDb();
  }, []);

  return <HorizonAppLayout />;
}

export default App;
