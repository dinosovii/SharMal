import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app';
import prisma from '../src/config/prisma';

process.env.SHOW_SAMPLE_LISTINGS = 'false';

test('health, private routes and single listing behavior', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address() as { port: number };
  const base = `http://127.0.0.1:${address.port}`;
  try {
    for (const path of ['/health', '/api/health']) {
      const response = await fetch(base + path);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.equal((await response.json()).status, 'ok');
    }
    for (const [method, path] of [['GET','/api/agents/me'], ['POST','/api/agents/me'], ['GET','/api/roommates']]) {
      const response = await fetch(base + path, { method });
      assert.equal(response.status, 401);
      assert.match(response.headers.get('cache-control')!, /no-store/);
      assert.equal((await response.json()).data, undefined);
    }
    // Agent detail responses must never be publicly cached.
    const originalAgent = prisma.user.findFirst;
    try {
      prisma.user.findFirst = (async () => ({
        id: 42,
        name: 'Test Agent',
        agentApproved: true,
      })) as typeof originalAgent;

      const agentResponse = await fetch(base + '/api/agents/42');
      assert.equal(agentResponse.status, 200);
      assert.equal(
        agentResponse.headers.get('cache-control'),
        'private, no-store'
      );
      assert.equal((await agentResponse.json()).data.mine, false);

      prisma.user.findFirst = (async () => ({
        id: 42,
        name: 'Test Agent',
        agentApproved: false,
      })) as typeof originalAgent;

      const privateResponse = await fetch(base + '/api/agents/42');
      assert.equal(privateResponse.status, 404);
      assert.equal(
        privateResponse.headers.get('cache-control'),
        'private, no-store'
      );

      prisma.user.findFirst = (async () => null) as typeof originalAgent;

      const missingResponse = await fetch(base + '/api/agents/42');
      assert.equal(missingResponse.status, 404);
      assert.equal(
        missingResponse.headers.get('cache-control'),
        'private, no-store'
      );
    } finally {
      prisma.user.findFirst = originalAgent;
    }
    const original = prisma.listing.findFirst;
    prisma.listing.findFirst = (async (args: any) => {
      assert.equal(args.where.id, 42);
      assert.equal(args.where.isSample, false);
      assert.equal(args.where.deletedAt, null);
      return { id: 42, contactConsent: false, contactPhone: 'private' };
    }) as typeof original;
    try {
      const response = await fetch(base + '/api/listings/42');
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      const body = await response.json();
      assert.equal(body.data.id, 42);
      assert.equal(body.data.contactPhone, null);
      prisma.listing.findFirst = (async () => null) as typeof original;
      assert.equal((await fetch(base + '/api/listings/42')).status, 404);
      assert.equal((await fetch(base + '/api/listings/invalid')).status, 400);
    } finally { prisma.listing.findFirst = original; }
  } finally { await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
});
