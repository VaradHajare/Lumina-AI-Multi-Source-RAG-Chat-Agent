import fs from 'node:fs';
import { createRequire } from 'node:module';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const require = createRequire(import.meta.url);

// Serve pdf.js's classic UMD worker directly from /pdf.worker.min.js instead of
// letting Vite's module transform pipeline intercept /node_modules/.../pdf.worker.min.js.
function pdfjsWorkerPlugin() {
  const workerPath = require.resolve('pdfjs-dist/build/pdf.worker.min.js');
  let base = '/';

  return {
    name: 'pdfjs-worker',
    configResolved(config) {
      base = config.base || '/';
    },
    configureServer(server) {
      const route = `${base.replace(/\/?$/, '/')}pdf.worker.min.js`;
      server.middlewares.use((req, res, next) => {
        const urlPath = (req.url || '').split('?')[0];
        if (urlPath !== route) return next();
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        fs.createReadStream(workerPath).pipe(res);
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'pdf.worker.min.js',
        source: fs.readFileSync(workerPath),
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), pdfjsWorkerPlugin()],
  server: {
    port: 5173,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
});
