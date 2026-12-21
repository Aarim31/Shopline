const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');

describe('POST /api/auth/login and POST /api/auth/logout', () => {
  let app;

  beforeEach(async () => {
    ({ app } = createTestApp());
    await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Ada Lovelace', email: 'ada@example.com', password: 'secret123' });
  });

  test('logs in with valid credentials and returns a token and user', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'Ada@Example.com', password: 'secret123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'buyer'
    });
  });

  test('returns the same 401 error for a wrong password and an unknown email', async () => {
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'secret123' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual({ message: 'Invalid email or password' });
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  test('returns field-level validation errors for empty login fields', async () => {
    const res = await request(app).post('/api/auth/login').send({});

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual({
      email: 'Email is required',
      password: 'Password is required'
    });
  });

  test('logout requires a valid bearer token', async () => {
    const noToken = await request(app).post('/api/auth/logout');
    expect(noToken.status).toBe(401);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'secret123' });
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Session ended' });

    const badToken = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', 'Bearer not-a-real-token');
    expect(badToken.status).toBe(401);
  });

  test('password reset request never reveals whether an email exists', async () => {
    const existing = await request(app)
      .post('/api/auth/password-reset-request')
      .send({ email: 'ada@example.com' });
    const unknown = await request(app)
      .post('/api/auth/password-reset-request')
      .send({ email: 'nobody@example.com' });

    expect(existing.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(existing.body).toEqual(unknown.body);
  });
});
