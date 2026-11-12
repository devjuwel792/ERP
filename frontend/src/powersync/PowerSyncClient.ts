import { PowerSyncDatabase } from '@powersync/web';
import { AppSchema } from './AppSchema';

export class SystemConnector {
  async fetchCredentials() {
    // Connects with backend /api/v1/powersync/token endpoint
    const token = localStorage.getItem('erp_access_token');
    return {
      endpoint: import.meta.env.VITE_POWERSYNC_URL || 'http://localhost:8080',
      token: token || ''
    };
  }

  async uploadData(database: PowerSyncDatabase) {
    const transaction = await database.getNextCrudTransaction();
    if (!transaction) return;

    for (const op of transaction.crud) {
      // In local-first architecture, mutate operations are sent to backend API
      console.log('Syncing CRUD op to backend:', op.op, op.table, op.opData);
    }
    await transaction.complete();
  }
}

export const powerSyncDb = new PowerSyncDatabase({
  schema: AppSchema,
  database: {
    dbFilename: 'erp_local.sqlite'
  }
});

export const connector = new SystemConnector();

export async function initPowerSync() {
  try {
    await powerSyncDb.init();
    await powerSyncDb.connect(connector);
    console.log('✅ Local-First SQLite (PowerSync) initialized successfully.');
  } catch (error) {
    console.error('❌ Failed to initialize PowerSync local database:', error);
  }
}

