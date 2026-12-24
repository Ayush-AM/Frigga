require('dotenv').config();
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');

const connectDB = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/user.model');
const Session = require('../src/models/session.model');
const Review = require('../src/models/review.model');

describe('Verdict MERN Backend — API & MongoDB Integration Suite', () => {
  let server;
  let baseUrl;
  let sessionCookie = '';
  let authToken = '';
  let createdUserId = '';
  let seededReviewId = '';

  const testEmail = `test_suite_${Date.now()}@verdict.local`;
  const testPassword = 'SecurePassword123!';

  before(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key_for_ci';
    await connectDB();

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    if (createdUserId) {
      await Promise.all([
        Session.deleteMany({ user: createdUserId }),
        Review.deleteMany({ user: createdUserId }),
        User.deleteOne({ _id: createdUserId }),
      ]);
    } else {
      await User.deleteOne({ email: testEmail });
    }

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
  });

  it('GET /health reports API ok and MongoDB connected', async () => {
    const res = await fetch(`${baseUrl}/health`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.status, 'ok');
    assert.equal(body.database, 'connected');
  });

  it('blocks unauthenticated requests to protected /ai/reviews route with 401', async () => {
    const res = await fetch(`${baseUrl}/ai/reviews`);
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.ok(body.error);
  });

  it('validates registration payload and rejects short passwords with 400', async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ayush',
        email: testEmail,
        password: '123',
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.match(body.error, /at least 6 characters/i);
  });

  it('POST /auth/register creates a MongoDB User + Session and issues httpOnly cookie', async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ayush Test',
        email: testEmail,
        password: testPassword,
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(body.user.email, testEmail);
    assert.ok(body.user.id);
    assert.ok(body.token);

    const rawCookie = res.headers.get('set-cookie');
    assert.ok(rawCookie && rawCookie.includes('verdict_token='));

    sessionCookie = rawCookie.split(';')[0];
    authToken = body.token;
    createdUserId = body.user.id;
  });

  it('rejects duplicate email registration with 409 Conflict', async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate User',
        email: testEmail,
        password: testPassword,
      }),
    });

    assert.equal(res.status, 409);
  });

  it('POST /auth/login authenticates valid credentials and rejects wrong password', async () => {
    const badRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'WrongPassword!',
      }),
    });
    assert.equal(badRes.status, 401);

    const okRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    });
    const okBody = await okRes.json();

    assert.equal(okRes.status, 200);
    assert.equal(okBody.user.email, testEmail);
    sessionCookie = okRes.headers.get('set-cookie').split(';')[0];
    authToken = okBody.token;
  });

  it('PATCH /auth/workspace & GET /auth/me persist and restore draft code in MongoDB', async () => {
    const draft = {
      language: 'python',
      code: 'def fib(n):\n    return n if n < 2 else fib(n-1) + fib(n-2)',
    };

    const patchRes = await fetch(`${baseUrl}/auth/workspace`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: sessionCookie,
      },
      body: JSON.stringify(draft),
    });
    assert.equal(patchRes.status, 200);

    const meRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const meBody = await meRes.json();

    assert.equal(meRes.status, 200);
    assert.equal(meBody.user.lastWorkspace.language, 'python');
    assert.equal(meBody.user.lastWorkspace.code, draft.code);
  });

  it('POST /ai/get-review validates empty code input with 400 Bad Request', async () => {
    const res = await fetch(`${baseUrl}/ai/get-review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: sessionCookie,
      },
      body: JSON.stringify({ code: '   ', language: 'javascript' }),
    });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.match(body.error, /required/i);
  });

  it('supports full MongoDB CRUD lifecycle for user Review documents', async () => {
    const doc = await Review.create({
      user: createdUserId,
      title: 'function sum(a, b)',
      language: 'javascript',
      code: 'function sum(a, b) { return a + b; }',
      review: '### Review\n- Clean pure function.',
      durationMs: 940,
    });
    seededReviewId = doc._id.toString();

    // List reviews
    const listRes = await fetch(`${baseUrl}/ai/reviews`, {
      headers: { Cookie: sessionCookie },
    });
    const listBody = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.equal(listBody.reviews.length, 1);
    assert.equal(listBody.reviews[0].title, 'function sum(a, b)');

    // Get single review by ID
    const getRes = await fetch(`${baseUrl}/ai/reviews/${seededReviewId}`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(getRes.status, 200);

    // Delete single review
    const delRes = await fetch(`${baseUrl}/ai/reviews/${seededReviewId}`, {
      method: 'DELETE',
      headers: { Cookie: sessionCookie },
    });
    assert.equal(delRes.status, 200);

    // Confirm empty after deletion
    const afterListRes = await fetch(`${baseUrl}/ai/reviews`, {
      headers: { Cookie: sessionCookie },
    });
    const afterListBody = await afterListRes.json();
    assert.equal(afterListBody.reviews.length, 0);
  });

  it('POST /auth/logout revokes the Session in MongoDB and invalidates the token', async () => {
    const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: { Cookie: sessionCookie },
    });
    assert.equal(logoutRes.status, 200);

    const meAfterLogout = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(meAfterLogout.status, 401);
  });

  it('DELETE /ai/reviews clears multiple saved reviews and returns deletedCount', async () => {
    // Re-authenticate after prior logout invalidated the cookie
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    });
    assert.equal(loginRes.status, 200);
    sessionCookie = loginRes.headers.get('set-cookie').split(';')[0];

    // Create multiple reviews for the user
    await Promise.all([
      Review.create({
        user: createdUserId,
        title: 'function sum(a, b)',
        language: 'javascript',
        code: 'function sum(a, b) { return a + b; }',
        review: '### Review\n- Clean pure function.',
        durationMs: 940,
      }),
      Review.create({
        user: createdUserId,
        title: 'function calc(c, d)',
        language: 'python',
        code: 'def calc(c, d):\n    return c + d',
        review: '### Review\n- Simple calc.',
        durationMs: 500,
      }),
      Review.create({
        user: createdUserId,
        title: 'function max(e, f)',
        language: 'go',
        code: 'func max(e, f) int { if e > f { return e } return f }',
        review: '### Review\n- Max function.',
        durationMs: 300,
      }),
    ]);

    // Verify all three are listed
    const listRes = await fetch(`${baseUrl}/ai/reviews`, {
      headers: { Cookie: sessionCookie },
    });
    const listBody = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.equal(listBody.reviews.length, 3);

    // Delete all reviews
    const delRes = await fetch(`${baseUrl}/ai/reviews`, {
      method: 'DELETE',
      headers: { Cookie: sessionCookie },
    });
    const delBody = await delRes.json();
    assert.equal(delRes.status, 200);
    assert.equal(delBody.deletedCount, 3);
    assert.equal(delBody.message, 'All saved reviews cleared from MongoDB.');

    // Confirm empty after deletion
    const afterListRes = await fetch(`${baseUrl}/ai/reviews`, {
      headers: { Cookie: sessionCookie },
    });
    const afterListBody = await afterListRes.json();
    assert.equal(afterListRes.status, 200);
    assert.equal(afterListBody.reviews.length, 0);
  });
});
