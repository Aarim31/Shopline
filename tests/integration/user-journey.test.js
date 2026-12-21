const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');

describe('User registration and sign-in journey', () => {
  test('sign up, log out, log back in and get the same account', async () => {
    const { app } = createTestApp();

    const signup = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Grace Hopper', email: 'grace@example.com', password: 'compiler1' });
    expect(signup.status).toBe(201);

    const logout = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${signup.body.token}`);
    expect(logout.status).toBe(200);

    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'grace@example.com', password: 'nope-nope' });
    expect(badLogin.status).toBe(401);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'grace@example.com', password: 'compiler1' });
    expect(login.status).toBe(200);
    expect(login.body.user.id).toBe(signup.body.user.id);
    expect(login.body.user.email).toBe('grace@example.com');
    expect(login.body.user.name).toBe('Grace Hopper');
    expect(login.body.token).toEqual(expect.any(String));

    const secondLogout = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${login.body.token}`);
    expect(secondLogout.status).toBe(200);
  });
});
