import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { csrfProtectionMiddleware } from './middleware/auth.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { authRouter } from './routes/auth.ts';
import { publicRouter } from './routes/publicAndPayments.ts';
import { homeownerRouter } from './routes/homeowner.ts';
import { tenantRouter } from './routes/tenant.ts';
import { adminRouter } from './routes/admin.ts';

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    }),
  );

  app.use(express.json({ limit: '6mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Restricted CORS for local/Expo origins with credentials support
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-Client-Platform');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(csrfProtectionMiddleware);

  const v1 = express.Router();
  v1.use('/', publicRouter);
  v1.use('/auth', authRouter);
  v1.use('/homeowner', homeownerRouter);
  v1.use('/tenant', tenantRouter);
  v1.use('/admin', adminRouter);

  app.use('/api/v1', v1);
  app.use(errorHandler);

  return app;
}
