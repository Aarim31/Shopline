const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');

describe('Failed-login throttling (FR-006)', () => {
  const WINDOW_MS = 15 * 60 * 1000;
  let currentTime;
  let app;

  beforeEach(async () => {
    currentTime = 1_000_000;
    ({ app } = createTestApp({ now: () => currentTime }));
    await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Ada Lovelace', email: 'ada@example.com', password: 'secret123' });
  });

  test('blocks further attempts with 429 after 5 failed logins, even with the correct password', async () => {
    for (let i = 0; i < 5; i += 1) {
      const attempt = await request(app)
        .post('/api/auth/login')
        .send({ email: 'ada@example.com', password: 'wrong-password' });
      expect(attempt.status).toBe(401);
    }

    const blocked = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'secret123' });

    expect(blocked.status).toBe(429);
    expect(blocked.body.message).toMatch(/too many failed login attempts/i);
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
  });

  test('allows login again once the throttle window has passed', async () => {
    for (let i = 0; i < 5; i += 1) {
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'ada@example.com', password: 'wrong-password' });
    }
    const blocked = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'secret123' });
    expect(blocked.status).toBe(429);

    currentTime += WINDOW_MS + 1;

    const allowed = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'secret123' });
    expect(allowed.status).toBe(200);
  });

  test('a successful login clears earlier failed attempts', async () => {
    for (let i = 0; i < 3; i += 1) {
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'ada@example.com', password: 'wrong-password' });
    }

    const success = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'secret123' });
    expect(success.status).toBe(200);

    for (let i = 0; i < 4; i += 1) {
      const attempt = await request(app)
        .post('/api/auth/login')
        .send({ email: 'ada@example.com', password: 'wrong-password' });
      expect(attempt.status).toBe(401);
    }
  });
});
