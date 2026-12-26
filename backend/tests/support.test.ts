import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app';
import prisma from '../src/config/prisma';
test('support receipts, validation and rate limiting', async () => {
  const rate = prisma.$queryRaw, save = prisma.supportTicket.upsert;
  const receipts = new Map<string, { id: number }>();
  prisma.$queryRaw = (async () => [{ count: 1 }]) as any;
  prisma.supportTicket.upsert = (async (args: any) => {
    if (!receipts.has(args.where.requestId)) receipts.set(args.where.requestId, { id: receipts.size + 1 });
    return receipts.get(args.where.requestId);
  }) as any;
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const url = `http://127.0.0.1:${(server.address() as any).port}/api/support`;
  const body = { requestId: crypto.randomUUID(), name: 'Guest', email: 'guest@example.com', phone: '', subject: 'Question', message: 'Please check this listing.' };
  const send = (data: object) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  try {
    for (let i = 0; i < 2; i++) {
      const res = await send(body);
      assert.equal(res.status, 201);
      assert.equal(res.headers.get('cache-control'), 'no-store');
      assert.deepEqual((await res.json()).data, { id: 1 });
    }
    assert.equal(receipts.size, 1);
    for (const invalid of [{ email: 'bad' }, { phone: 'letters' }, { message: '' }]) assert.equal((await send({ ...body, ...invalid })).status, 400);
    prisma.$queryRaw = (async () => [{ count: 101 }]) as any;
    assert.equal((await send(body)).status, 429);
  } finally {
    prisma.$queryRaw = rate; prisma.supportTicket.upsert = save;
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
