import assert from 'node:assert/strict';
import test from 'node:test';
import { createClaimController } from '../src/interfaces/http/controllers/claimController.js';
import { createItemController } from '../src/interfaces/http/controllers/itemController.js';
import { claimDecisionSchema, claimSchema, itemSchema, parseQuery } from '../src/validation.js';

function createResponse() {
  return {
    code: 200,
    body: undefined,
    ended: false,
    status(code) {
      this.code = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
}

test('item payload and browse query validation accept supported fields', () => {
  const item = itemSchema.parse({
    type: 'lost',
    title: 'Green notebook',
    category: 'Books',
    description: 'A green notebook with a fabric cover.',
    location: 'Science library',
    occurredAt: '2026-12-20T10:00:00.000Z',
  });
  assert.equal(item.category, 'Books');

  const filters = parseQuery({ type: 'found', page: '2', limit: '10', location: 'Library' });
  assert.deepEqual(
    { type: filters.type, page: filters.page, limit: filters.limit, location: filters.location },
    { type: 'found', page: 2, limit: 10, location: 'Library' },
  );
  assert.equal(parseQuery({}).limit, 12);
});

test('invalid item, claim, and date range inputs are rejected', () => {
  assert.equal(itemSchema.safeParse({ title: 'tiny' }).success, false);
  assert.equal(claimSchema.safeParse({ responseDetails: 'too short' }).success, false);
  assert.equal(claimDecisionSchema.safeParse({ status: 'pending' }).success, false);
  assert.throws(() => parseQuery({ from: '2026-12-21', to: '2026-12-20' }), /start date/i);
});

test('claim controller returns a created claim and maps common submission failures', async () => {
  const outcomes = [
    { kind: 'created', claim: { _id: 'claim-1', item: 'item-1', status: 'pending' } },
    { kind: 'own_item' },
    { kind: 'duplicate' },
  ];
  const controller = createClaimController({
    submit: async () => outcomes.shift(),
  });
  const request = {
    params: { itemId: 'item-1' },
    userId: 'user-1',
    validatedBody: { responseDetails: 'The item has a blue mark.' },
  };

  const created = createResponse();
  await controller.submit(request, created);
  assert.equal(created.code, 201);
  assert.equal(created.body.claim.status, 'pending');

  const ownPost = createResponse();
  await controller.submit(request, ownPost);
  assert.equal(ownPost.code, 403);

  const duplicate = createResponse();
  await controller.submit(request, duplicate);
  assert.equal(duplicate.code, 409);
});

test('claim decisions and item closure return the expected API statuses', async () => {
  const claimController = createClaimController({
    decide: async () => ({ kind: 'updated', claim: { _id: 'claim-2', status: 'approved' } }),
  });
  const decision = createResponse();
  await claimController.decide(
    { params: { id: 'claim-2' }, userId: 'owner-1', validatedBody: { status: 'approved' } },
    decision,
  );
  assert.deepEqual(decision.body, { claim: { id: 'claim-2', status: 'approved' } });

  const itemController = createItemController({
    close: async () => ({ kind: 'closed', item: { id: 'item-1', status: 'closed' } }),
  });
  const closed = createResponse();
  await itemController.close({ params: { id: 'item-1' }, userId: 'owner-1' }, closed);
  assert.equal(closed.code, 200);
  assert.equal(closed.body.item.status, 'closed');
});
