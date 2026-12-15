import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB(uri = env.mongoUri) {
  await mongoose.connect(uri);
  await mongoose.syncIndexes();
}

// Version serverless (Vercel) : connexion réutilisée entre les requêtes
let pending: Promise<typeof mongoose> | null = null;
export function connectDBServerless(uri = env.mongoUri) {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose);
  pending ??= mongoose.connect(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000, bufferCommands: false })
    .catch((e) => { pending = null; throw e; });
  return pending;
}