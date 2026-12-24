import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { Claim, Item, User } from '../src/models.js';

let mongo;
let server;
let baseUrl;

before(async () => {
  process.env.JWT_SECRET = 'integration-test-secret-long-enough-for-jwt';
  process.env.NODE_ENV = 'test';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('foundly_integration_test'));
  await Promise.all([User.init(), Item.init(), Claim.init()]);

  server = createApp().listen(0);
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server)
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

function createAgent() {
  let cookie;

  return async function request(path, { method = 'GET', body } = {}) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...(cookie ? { cookie } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const setCookie = response.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';', 1)[0];
    const payload = response.status === 204 ? null : await response.json();
    return { status: response.status, payload };
  };
}

test('MongoDB-backed item and private claim workflow', async () => {
  const owner = createAgent();
  const firstClaimant = createAgent();
  const secondClaimant = createAgent();

  const ownerRegistration = await owner('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Avery Owner',
      email: 'avery.owner@example.test',
      password: 'owner-password-123',
    },
  });
  assert.equal(ownerRegistration.status, 201);

  const itemResponse = await owner('/api/items', {
    method: 'POST',
    body: {
      type: 'found',
      title: 'Blue backpack',
      category: 'Bags',
      description: 'A blue backpack found near the science library.',
      location: 'Science library',
      occurredAt: '2026-12-20T10:00:00.000Z',
      verificationDetails: 'Small stitched star inside the front pocket.',
    },
  });
  assert.equal(itemResponse.status, 201);
  const itemId = itemResponse.payload.item.id;

  const publicItem = await owner(`/api/items/${itemId}`);
  assert.equal(publicItem.status, 200);
  assert.equal(publicItem.payload.item.title, 'Blue backpack');
  assert.equal('verificationDetails' in publicItem.payload.item, false);

  for (const [request, name, email] of [
    [firstClaimant, 'Riley First', 'riley.first@example.test'],
    [secondClaimant, 'Jordan Second', 'jordan.second@example.test'],
  ]) {
    const registration = await request('/api/auth/register', {
      method: 'POST',
      body: { name, email, password: 'claimant-password-123' },
    });
    assert.equal(registration.status, 201);
    const claim = await request(`/api/items/${itemId}/claims`, {
      method: 'POST',
      body: { responseDetails: 'I can identify the stitched mark inside the front pocket.' },
    });
    assert.equal(claim.status, 201);
  }

  const received = await owner('/api/claims/received');
  assert.equal(received.status, 200);
  assert.equal(received.payload.claims.length, 2);
  assert.ok(
    received.payload.claims.every(
      (claim) => claim.item.verificationDetails === 'Small stitched star inside the front pocket.',
    ),
  );
  const firstClaim = received.payload.claims.find((claim) => claim.claimant.name === 'Riley First');
  const secondClaim = received.payload.claims.find(
    (claim) => claim.claimant.name === 'Jordan Second',
  );
  assert.ok(firstClaim);
  assert.ok(secondClaim);

  const meetup = await owner(`/api/claims/${firstClaim._id}`, {
    method: 'PATCH',
    body: { status: 'meetup' },
  });
  assert.equal(meetup.status, 200);
  assert.equal(meetup.payload.claim.status, 'meetup');

  const approval = await owner(`/api/claims/${firstClaim._id}`, {
    method: 'PATCH',
    body: { status: 'approved' },
  });
  assert.equal(approval.status, 200);
  assert.equal(approval.payload.claim.status, 'approved');

  const declinedOther = await secondClaimant('/api/claims/sent');
  assert.equal(declinedOther.status, 200);
  assert.equal(declinedOther.payload.claims[0].status, 'declined');
  const returnedItem = await secondClaimant(`/api/items/${itemId}`);
  assert.equal(returnedItem.payload.item.status, 'returned');
  assert.equal('verificationDetails' in returnedItem.payload.item, false);
});
