import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const port = Number(process.env.PORT || 4000);
if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required.');
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('Set JWT_SECRET to a random string of at least 32 characters.');
}

await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 7000 });
console.log('Connected to MongoDB.');

const app = createApp();
const server = app.listen(port, () => console.log(`API listening at http://localhost:${port}`));

async function shutdown() {
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
