const request = require('supertest');

async function signupUser(app, { role = 'buyer', email = 'user@example.com', name = 'Test User' } = {}) {
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ name, email, password: 'secret123', role });
  if (res.status !== 201) {
    throw new Error('signup failed: ' + res.status + ' ' + JSON.stringify(res.body));
  }
  return { token: res.body.token, user: res.body.user };
}

function productBody(overrides = {}) {
  return Object.assign({
    title: 'Test Widget',
    description: 'A useful test widget',
    category: 'Gadgets',
    price: '25.00',
    stock_quantity: 5,
    images: ['https://example.com/widget.jpg']
  }, overrides);
}

module.exports = { signupUser, productBody };
