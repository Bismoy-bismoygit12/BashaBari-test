import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import next from 'next';
import { createApiApp } from './apps/api/src/app.ts';

function readArgValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  const prefixed = process.argv.find((a) => a.startsWith(`${flag}=`));
  return prefixed ? prefixed.split('=')[1] : undefined;
}

const port = Number(readArgValue('--port') || process.env.PORT || 3000);
const host = readArgValue('--host') || process.env.HOST || '0.0.0.0';
const dev = process.env.NODE_ENV !== 'production';

async function main() {
  const nextFactory =
    typeof next === 'function'
      ? next
      : ((next as unknown as { default?: typeof next }).default as typeof next);

  const webDir = path.resolve(process.cwd(), 'apps/web');
  const nextApp = nextFactory({ dev, dir: webDir });
  const nextHandler = nextApp.getRequestHandler();

  await nextApp.prepare();

  const apiApp = createApiApp();
  const assetsHandler = express.static(path.resolve(process.cwd(), 'src/assets'));

  const server = http.createServer((req, res) => {
    const reqUrl = req.url || '/';

    if (reqUrl === '/api/v1' || reqUrl.startsWith('/api/v1/')) {
      apiApp(req, res);
      return;
    }

    if (reqUrl.startsWith('/src/assets/')) {
      req.url = reqUrl.replace(/^\/src\/assets/, '') || '/';
      assetsHandler(req as express.Request, res as express.Response, () => {
        req.url = reqUrl;
        void nextHandler(req, res);
      });
      return;
    }

    void nextHandler(req, res);
  });

  server.listen(port, host, () => {
    console.log(`Bashabari web + API listening on http://${host}:${port} (dev=${dev})`);
  });
}

main().catch((err) => {
  console.error('Failed to start Bashabari server:', err);
  process.exit(1);
});
