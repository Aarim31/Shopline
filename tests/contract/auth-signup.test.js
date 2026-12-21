const request = require('supertest');
const bcrypt = require('bcrypt');
const { createTestApp } = require('../helpers/test_app');

describe('POST /api/auth/signup', () => {
  let app;
  let User;

  beforeEach(() => {
    ({ app, User } = createTestApp());
  });

  test('creates an account, hashes the password and returns a token and user', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Ada Lovelace', email: 'Ada@Example.com', password: 'secret123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'buyer'
    });
    expect(res.body.user.password_hash).toBeUndefined();

    expect(User.users).toHaveLength(1);
    expect(User.users[0].password_hash).not.toBe('secret123');
    expect(await bcrypt.compare('secret123', User.users[0].password_hash)).toBe(true);
  });

  test('rejects a duplicate email (case-insensitive) with 409', async () => {
    const first = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Ada Lovelace', email: 'ada@example.com', password: 'secret123' });
    expect(first.status).toBe(201);

    const duplicate = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Ada Again', email: 'ADA@Example.com', password: 'secret123' });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({ message: 'Email already in use' });
    expect(User.users).toHaveLength(1);
  });

  test('returns field-level validation errors with 400', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'A', email: 'not-an-email', password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual({
      name: expect.stringContaining('at least 2'),
      email: expect.stringContaining('valid email'),
      password: expect.stringContaining('at least 6')
    });
    expect(User.users).toHaveLength(0);
  });

  test('reports missing fields individually', async () => {
    const res = await request(app).post('/api/auth/signup').send({});

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual({
      name: 'Name is required',
      email: 'Email is required',
      password: 'Password is required'
    });
  });
});
