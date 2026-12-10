import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { env, uploadsDir } from './config/env.js';
import connectDB from './config/db.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();
app.set('trust proxy', 1);

const baseOrigins = [...env.clientUrls, ...env.adminUrls];
const allowedOrigins = new Set(
  env.nodeEnv === 'production'
    ? baseOrigins
    : [...baseOrigins, ...baseOrigins.map((u) => u.replace('://localhost', '://127.0.0.1'))]
);

const originAllowed = (origin) => {
  const clean = origin.replace(/\/+$/, '');
  if (allowedOrigins.has(clean)) return true;
  for (const entry of allowedOrigins) {
    if (entry.includes('*')) {
      const rx = new RegExp('^' + entry.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
      if (rx.test(clean)) return true;
    }
  }
  return false;
};

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || originAllowed(origin)) return cb(null, true);
      console.warn(`CORS blocked origin: ${origin}`);
      return cb(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

// Only cover images are public. Book files are served through a protected route.
app.use('/uploads/covers', express.static(path.join(uploadsDir, 'covers')));

app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, max: 600, standardHeaders: true, legacyHeaders: false }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 200, standardHeaders: true, legacyHeaders: false }));
app.get('/', (_req, res) => res.json({ status: 'ok', app: 'KitabGhar API', health: '/api/health' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', app: 'KitabGhar API', time: new Date() }));
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

connectDB().then(() => {
  const server = app.listen(env.port, () => {
    console.log(`📚 KitabGhar API running on port ${env.port} (${env.nodeEnv})`);
    console.log(`   Allowed origins: ${[...allowedOrigins].join(', ')}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
});
