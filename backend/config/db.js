import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

export default async function connectDB() {
  try {
    // Work around Node/c-ares falling back to 127.0.0.1 on Windows for SRV lookups
    if (
      env.mongoUri.startsWith('mongodb+srv://') &&
      dns.getServers().every((s) => s === '127.0.0.1' || s === '::1')
    ) {
      dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
    }
    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(env.mongoUri);
    console.log(`✅ MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    console.error('   Make sure MongoDB is running and MONGO_URI in the root .env is correct.');
    process.exit(1);
  }
}
