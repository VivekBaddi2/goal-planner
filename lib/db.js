import mongoose from 'mongoose';

// Reuse one connection across hot reloads and serverless invocations.
const cache = (globalThis.__mongoose ??= { promise: null });

export async function connectDb() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set. Copy .env.example to .env.local.');
  cache.promise ??= mongoose.connect(process.env.MONGODB_URI).catch((error) => {
    cache.promise = null;
    throw error;
  });
  return cache.promise;
}
