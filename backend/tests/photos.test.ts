import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app';
import prisma from '../src/config/prisma';
test('photo route returns JPEG bytes and handles missing images', async () => {
  const original = prisma.photo.findFirst;
  const bytes = Buffer.from([255, 216, 255, 217]);
  prisma.photo.findFirst = (async (args: any) => {
    assert.equal(args.where.id, 6);
    assert.equal(args.where.listing.deletedAt, null);
    return { data: bytes };
  }) as any;
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const url = `http://127.0.0.1:${(server.address() as any).port}/api/photos/6`;
  try {
    const res = await fetch(url);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type')!, /image\/jpeg/);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), bytes);
    prisma.photo.findFirst = (async () => null) as any;
    assert.equal((await fetch(url)).status, 404);
  } finally {
    prisma.photo.findFirst = original;
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
