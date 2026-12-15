import express from 'express';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createErpApiRouter } from './server/erpApi.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const host = '0.0.0.0';
  const frontendDir = path.resolve(__dirname, 'frontend');

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'velzon-erp-node-gateway', timestamp: new Date().toISOString() });
  });

  app.use('/api/v1', createErpApiRouter());

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(frontendDir, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const viteEntry = pathToFileURL(
      path.resolve(frontendDir, 'node_modules/vite/dist/node/index.js')
    ).href;
    const { createServer: createViteServer } = await import(viteEntry);
    const vite = await createViteServer({
      configFile: path.resolve(frontendDir, 'vite.config.ts'),
      root: frontendDir,
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, host, () => {
    console.log(`Velzon Enterprise ERP server running at http://${host}:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
