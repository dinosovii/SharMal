import test from 'node:test';
import assert from 'node:assert/strict';
import { LoginTicket, OAuth2Client, type TokenPayload } from 'google-auth-library';
import app from '../src/app';
import {
  GoogleVerificationUnavailableError,
  verifyGoogleToken,
} from '../src/services/google.service';
import prisma from '../src/config/prisma';

const claims = (overrides: Partial<TokenPayload> = {}): TokenPayload => ({
  iss: 'https://accounts.google.com',
  aud: 'our-client',
  sub: 'google-subject',
  email: 'google@example.com',
  email_verified: true,
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + 600,
  name: 'Google User',
  ...overrides,
});

function stubGoogleVerifier(getClaims: () => TokenPayload | undefined) {
  const original = OAuth2Client.prototype.verifyIdToken;
  OAuth2Client.prototype.verifyIdToken = async function (options: { idToken: string; audience: string }) {
    assert.equal(options.audience, 'our-client');
    const payload = getClaims();
    if (!payload) throw new Error('Invalid token signature.');
    return new LoginTicket(undefined, payload);
  } as typeof original;
  return () => { OAuth2Client.prototype.verifyIdToken = original; };
}

test('Google ID tokens require verified identity claims for this client', async () => {
  const originalClientId = process.env.GOOGLE_CLIENT_ID;
  let tokenClaims: TokenPayload | undefined = claims();
  const restoreVerifier = stubGoogleVerifier(() => tokenClaims);
  process.env.GOOGLE_CLIENT_ID = 'our-client';
  try {
    assert.deepEqual(await verifyGoogleToken('header.payload.signature'), {
      sub: 'google-subject',
      email: 'google@example.com',
      name: 'Google User',
    });

    for (const invalid of [
      { aud: 'another-client' },
      { iss: 'https://attacker.example' },
      { email_verified: false },
      { email: '' },
      { sub: '' },
    ]) {
      tokenClaims = claims(invalid);
      assert.equal(await verifyGoogleToken('header.payload.signature'), null);
    }

    tokenClaims = undefined;
    assert.equal(await verifyGoogleToken('header.payload.signature'), null);
    assert.equal(await verifyGoogleToken('not-a-jwt'), null);

    tokenClaims = claims();
    OAuth2Client.prototype.verifyIdToken = async function () {
      throw new Error('Failed to retrieve verification certificates: network unavailable');
    } as typeof OAuth2Client.prototype.verifyIdToken;
    await assert.rejects(verifyGoogleToken('header.payload.signature'), GoogleVerificationUnavailableError);

    delete process.env.GOOGLE_CLIENT_ID;
    assert.equal(await verifyGoogleToken('header.payload.signature'), null);
  } finally {
    restoreVerifier();
    if (originalClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = originalClientId;
  }
});

test('Google registration, password-account linking, roles, sessions and logout', async () => {
  const originalDemoMode = process.env.SHARMAL_DEMO_MODE;
  const originalClientId = process.env.GOOGLE_CLIENT_ID;
  let tokenClaims = claims();
  const restoreVerifier = stubGoogleVerifier(() => tokenClaims);
  process.env.SHARMAL_DEMO_MODE = 'true';
  process.env.GOOGLE_CLIENT_ID = 'our-client';

  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address() as { port: number };
  const base = `http://127.0.0.1:${address.port}`;
  const post = (path: string, body: object, bearer?: string) => fetch(base + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
    },
    body: JSON.stringify(body),
  });

  try {
    const config = await fetch(base + '/api/auth/google');
    assert.equal((await config.json()).data.clientId, 'our-client');

    const registered = await post('/api/auth/register', {
      name: 'Password User',
      email: 'password@example.com',
      password: 'valid-password-123',
    });
    assert.equal(registered.status, 201);

    tokenClaims = claims({ email: 'password@example.com', sub: 'password-user-google' });
    const duplicateGoogle = await post('/api/auth/google', { credential: 'header.payload.signature' });
    assert.equal(duplicateGoogle.status, 409);

    const passwordLogin = await post('/api/auth/login', {
      email: 'password@example.com',
      password: 'valid-password-123',
    });
    assert.equal(passwordLogin.status, 200);
    const passwordSession = (await passwordLogin.json()).data;
    assert.equal(passwordSession.user.googleLinked, false);

    tokenClaims = claims({ email: 'different@example.com', sub: 'mismatched-google' });
    const mismatchedLink = await post('/api/auth/google/link', {
      credential: 'header.payload.signature',
    }, passwordSession.token);
    assert.equal(mismatchedLink.status, 409);

    tokenClaims = claims({ email: 'password@example.com', sub: 'password-user-google' });
    const linked = await post('/api/auth/google/link', {
      credential: 'header.payload.signature',
    }, passwordSession.token);
    assert.equal(linked.status, 200);
    const linkedUser = (await linked.json()).data;
    assert.equal(linkedUser.googleLinked, true);
    assert.equal(linkedUser.role, 'USER');
    assert.equal(linkedUser.agent, null);

    const passwordLoginAfterLink = await post('/api/auth/login', {
      email: 'password@example.com',
      password: 'valid-password-123',
    });
    assert.equal(passwordLoginAfterLink.status, 200);

    const googleLogin = await post('/api/auth/google', { credential: 'header.payload.signature' });
    assert.equal(googleLogin.status, 200);
    const googleSession = (await googleLogin.json()).data;
    assert.equal(googleSession.user.id, linkedUser.id);

    const googleProfile = await fetch(base + '/api/auth/me', {
      headers: { Authorization: `Bearer ${googleSession.token}` },
    });
    assert.equal(googleProfile.status, 200);
    assert.equal((await googleProfile.json()).data.googleLinked, true);

    tokenClaims = claims({ email: 'new-google@example.com', sub: 'new-google-user' });
    const googleRegistration = await post('/api/auth/google', { credential: 'header.payload.signature' });
    assert.equal(googleRegistration.status, 200);
    const newSession = (await googleRegistration.json()).data;
    assert.equal(newSession.user.role, 'USER');
    assert.equal(newSession.user.agent, null);

    const repeatGoogleLogin = await post('/api/auth/google', { credential: 'header.payload.signature' });
    assert.equal((await repeatGoogleLogin.json()).data.user.id, newSession.user.id);

    const loggedOut = await post('/api/auth/logout', {}, newSession.token);
    assert.equal(loggedOut.status, 200);
    const afterLogout = await fetch(base + '/api/auth/me', {
      headers: { Authorization: `Bearer ${newSession.token}` },
    });
    assert.equal(afterLogout.status, 401);

    tokenClaims = claims({ email_verified: false });
    const invalidGoogle = await post('/api/auth/google', { credential: 'header.payload.signature' });
    assert.equal(invalidGoogle.status, 401);

    tokenClaims = claims({ email: 'agent@example.com', sub: 'agent-google' });
    const agentRegistered = await post('/api/auth/register', {
      name: 'Agent User',
      email: 'agent@example.com',
      password: 'valid-password-456',
      agentPhone: '0912345678',
    });
    assert.equal(agentRegistered.status, 201);
    const agentSession = (await agentRegistered.json()).data;
    const agentLinked = await post('/api/auth/google/link', {
      credential: 'header.payload.signature',
    }, agentSession.token);
    assert.equal(agentLinked.status, 200);
    const agentUser = (await agentLinked.json()).data;
    assert.equal(agentUser.role, 'USER');
    assert.equal(agentUser.agent, 'PENDING');
  } finally {
    restoreVerifier();
    if (originalDemoMode === undefined) delete process.env.SHARMAL_DEMO_MODE;
    else process.env.SHARMAL_DEMO_MODE = originalDemoMode;
    if (originalClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = originalClientId;
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test('Google rate-limit database failures are diagnosable without exposing details to clients', async () => {
  const originalDemoMode = process.env.SHARMAL_DEMO_MODE;
  const originalNodeEnv = process.env.NODE_ENV;
  const originalQueryRaw = prisma.$queryRaw;
  const originalEventCreate = prisma.event.create;
  const originalConsoleError = console.error;
  const logged: unknown[][] = [];
  process.env.SHARMAL_DEMO_MODE = 'false';
  process.env.NODE_ENV = 'development';
  prisma.$queryRaw = (async () => {
    throw Object.assign(
      new Error('Cannot connect to postgresql://db-user:secret@localhost:5433/sharmal_db'),
      { code: 'P1001' },
    );
  }) as typeof originalQueryRaw;
  prisma.event.create = (async () => undefined) as typeof originalEventCreate;
  console.error = (...args: unknown[]) => { logged.push(args); };

  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address() as { port: number };

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: 'not-a-token' }),
    });
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
      success: false,
      message: 'Internal server error',
    });
    const diagnostic = JSON.stringify(logged);
    assert.match(diagnostic, /Google sign-in rate limiter/);
    assert.match(diagnostic, /P1001/);
    assert.doesNotMatch(diagnostic, /secret|db-user/);
  } finally {
    console.error = originalConsoleError;
    prisma.$queryRaw = originalQueryRaw;
    prisma.event.create = originalEventCreate;
    if (originalDemoMode === undefined) delete process.env.SHARMAL_DEMO_MODE;
    else process.env.SHARMAL_DEMO_MODE = originalDemoMode;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
