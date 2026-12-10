import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// The single .env lives in the project root (one level above /backend)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const uploadsDir = path.resolve(__dirname, '../uploads');

const parseOrigins = (val = '') =>
  val.split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET || 'dev_secret_change_me';
const INSECURE_SECRETS = new Set(['dev_secret_change_me', 'change_this_to_a_long_random_secret_string']);

if (nodeEnv === 'production' && (!jwtSecret || INSECURE_SECRETS.has(jwtSecret))) {
  throw new Error('JWT_SECRET must be set to a strong random value in production.');
}

const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const adminUrl = process.env.ADMIN_URL || 'http://localhost:5174';

export const env = {
  nodeEnv,
  port: Number(process.env.PORT || process.env.BACKEND_PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/kitabghar',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl,
  adminUrl,
  clientUrls: parseOrigins(clientUrl),
  adminUrls: parseOrigins(adminUrl),
  adminName: process.env.ADMIN_NAME || 'KitabGhar Admin',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@kitabghar.com',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@12345',
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 50,
};
