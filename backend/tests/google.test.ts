import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyGoogleToken } from '../src/services/google.service';

test('Google tokens are only accepted when issued for this site', async () => {
  const original = globalThis.fetch;
  process.env.GOOGLE_CLIENT_ID = 'our-client';
  const good = { aud: 'our-client', iss: 'https://accounts.google.com', email_verified: 'true', email: 'A@Example.com', name: 'A', exp: String(Math.floor(Date.now() / 1000) + 600) };
  const reply = (claims: object, status = 200) => { globalThis.fetch = (async () => new Response(JSON.stringify(claims), { status })) as typeof fetch; };
  try {
    reply(good);
    assert.deepEqual(await verifyGoogleToken('t'), { email: 'a@example.com', name: 'A' });
    for (const bad of [{ aud: 'someone-else' }, { iss: 'https://evil.example' }, { email_verified: 'false' }, { exp: '1' }]) {
      reply({ ...good, ...bad });
      assert.equal(await verifyGoogleToken('t'), null);
    }
    reply({ error: 'invalid_token' }, 400);
    assert.equal(await verifyGoogleToken('t'), null);
    delete process.env.GOOGLE_CLIENT_ID;
    reply(good);
    assert.equal(await verifyGoogleToken('t'), null);
  } finally { globalThis.fetch = original; }
});
