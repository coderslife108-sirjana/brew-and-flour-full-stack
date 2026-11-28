import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import * as defaultDatabase from './db.js';
import createAuthRoutes from './routes/auth.js';
import createCatalogRoutes from './routes/catalog.js';
import createContactRoutes from './routes/contact.js';
import createImageRoutes from './routes/images.js';
import createNewsletterRoutes from './routes/newsletter.js';
import createOrderRoutes from './routes/orders.js';
import createReservationRoutes from './routes/reservations.js';
import { createRequireAdmin } from './adminAuth.js';
import { createCloudinaryStorage } from './cloudinaryStorage.js';
import { loadCafeSettings } from './config/settings.js';

function createLimiter(windowMs, limit) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) =>
      res.status(429).json({
        ok: false,
        error: 'Too many requests. Please try again later.',
      }),
  });
}

export function createApp({
  config,
  database = defaultDatabase,
  settings = loadCafeSettings(),
  imageStorage,
  getDatabaseStatus = defaultDatabase.getDatabaseInfo,
} = {}) {
  if (!config) throw new Error('Server configuration is required to create the app.');
  const app = express();
  const requireAdmin = createRequireAdmin(database, config);
  const storage = imageStorage ?? createCloudinaryStorage(config);
  const apiLimiter = createLimiter(15 * 60 * 1000, 300);
  const submissionLimiter = createLimiter(15 * 60 * 1000, 12);
  const loginLimiter = createLimiter(15 * 60 * 1000, 8);
  const logoOrigin = settings.logoUrl ? new URL(settings.logoUrl).origin : null;

  app.disable('x-powered-by');
  app.set('trust proxy', config.TRUST_PROXY);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          connectSrc: ["'self'", ...config.CLIENT_ORIGINS],
          frameSrc: ["'self'", 'https://www.google.com'],
          imgSrc: [
            "'self'",
            'data:',
            'https://images.unsplash.com',
            ...(logoOrigin ? [logoOrigin] : []),
          ],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        },
      },
    }),
  );
  app.use((req, res, next) => {
    const origin = req.get('origin');
    if (origin && !config.CLIENT_ORIGINS.includes(origin)) {
      return res.status(403).json({ ok: false, error: 'Origin is not allowed.' });
    }
    next();
  });
  app.use(cors({ origin: config.CLIENT_ORIGINS, credentials: true }));
  app.use(cookieParser());
  app.use(express.json({ limit: '16kb' }));
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    next();
  });

  app.get('/api/health', (_req, res) => {
    const databaseStatus = getDatabaseStatus();
    const ok =
      databaseStatus.type === 'json' ? config.NODE_ENV === 'development' : databaseStatus.connected;
    res.status(ok ? 200 : 503).json({ ok, status: ok ? 'ok' : 'unavailable' });
  });

  app.use('/api', apiLimiter);
  app.use('/api/contact', submissionLimiter);
  app.use('/api/images', submissionLimiter);
  app.use('/api/newsletter', submissionLimiter);
  app.use('/api/orders', submissionLimiter);
  app.use('/api/auth', loginLimiter);
  app.use('/api', createAuthRoutes(database, config));
  app.use('/api', createCatalogRoutes(database, settings));
  app.use('/api', createReservationRoutes(database, requireAdmin));
  app.use('/api', createContactRoutes(database, requireAdmin));
  app.use('/api', createNewsletterRoutes(database, settings, requireAdmin));
  app.use('/api', createOrderRoutes(database, requireAdmin));
  app.use('/api', createImageRoutes(database, requireAdmin, storage));
  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: 'Not found' });
  });

  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.too.large') {
      return res.status(413).json({ ok: false, error: 'Request body is too large.' });
    }
    if (error instanceof SyntaxError && 'body' in error) {
      return res.status(400).json({ ok: false, error: 'Request body must be valid JSON.' });
    }
    console.error(error);
    res.status(500).json({ ok: false, error: 'Something went wrong on the server.' });
  });

  return app;
}
