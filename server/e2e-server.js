import { once } from 'node:events';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from './src/app.js';
import { Claim, Item, User } from './src/models.js';

process.env.JWT_SECRET = 'playwright-test-secret-long-enough-for-jwt';
process.env.NODE_ENV = 'test';

const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri('foundly_browser_test'));
await Promise.all([User.init(), Item.init(), Claim.init()]);

const port = Number(process.env.PORT || 4318);
const server = createApp().listen(port);
await once(server, 'listening');
console.log(`Playwright API listening on port ${port}.`);

let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  await mongo.stop();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
