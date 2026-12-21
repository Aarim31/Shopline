const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');
const { seedProduct, offerWindow } = require('../helpers/seed');

describe('POST /api/cart/items (US3 contract)', () => {
  const NOW = Date.UTC(2026, 11, 21, 12, 0, 0);
  let app;
  let store;
  let product;

  beforeEach(() => {
    ({ app, store } = createTestApp({ now: () => NOW }));
    product = seedProduct(store, {
      title: 'Sale Headphones',
      regular_price_cents: 10000,
      stock_quantity: 5,
      offer: offerWindow(NOW)
    });
  });

  test('adds an item for a guest session using server-side prices only', async () => {
    const res = await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-1')
      .send({ product_id: product.id, quantity: 2, price: '0.01', unit_price: '0.01', total: '0.01' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      user_id: null,
      session_id: 'guest-1',
      subtotal: '200.00',
      total: '160.00',
      item_count: 2
    });
    expect(res.body.items).toEqual([
      expect.objectContaining({
        product_id: product.id,
        product_title: 'Sale Headphones',
        quantity: 2,
        unit_price: '80.00',
        previous_unit_price: '80.00',
        regular_price: '100.00',
        sale_price: '80.00',
        line_total: '160.00',
        available: true,
        status: 'active',
        has_offer: true,
        price_changed: false
      })
    ]);
  });

  test('adding the same product again increases quantity instead of duplicating the line', async () => {
    await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-1')
      .send({ product_id: product.id, quantity: 2 });
    const res = await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-1')
      .send({ product_id: product.id, quantity: 1 });

    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].quantity).toBe(3);
    expect(res.body.item_count).toBe(3);
    expect(res.body.total).toBe('240.00');
  });

  test('rejects quantities above available stock (FR-022)', async () => {
    const first = await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-1')
      .send({ product_id: product.id, quantity: 4 });
    expect(first.status).toBe(200);

    const tooMany = await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-1')
      .send({ product_id: product.id, quantity: 2 });

    expect(tooMany.status).toBe(400);
    expect(tooMany.body.errors.quantity).toBe('Only 5 available in stock');

    const cart = await request(app).get('/api/cart').set('X-Session-Id', 'guest-1');
    expect(cart.body.items[0].quantity).toBe(4);
  });

  test('rejects out-of-stock products (FR-011)', async () => {
    const empty = seedProduct(store, { title: 'Sold Out Pan', stock_quantity: 0 });
    const res = await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-1')
      .send({ product_id: empty.id, quantity: 1 });

    expect(res.status).toBe(400);
    expect(res.body.errors.quantity).toBe('This product is out of stock');
  });

  test('rejects invalid input with field-level 400 errors', async () => {
    const noProduct = await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-1')
      .send({ quantity: 1 });
    expect(noProduct.status).toBe(400);
    expect(noProduct.body.errors.product_id).toEqual(expect.any(String));

    for (const quantity of [0, -1, 1.5, 'abc']) {
      const res = await request(app)
        .post('/api/cart/items')
        .set('X-Session-Id', 'guest-1')
        .send({ product_id: product.id, quantity });
      expect(res.status).toBe(400);
      expect(res.body.errors.quantity).toEqual(expect.any(String));
    }

    const unknown = await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-1')
      .send({ product_id: 'missing-product', quantity: 1 });
    expect(unknown.status).toBe(404);
  });

  test('requires a session id for guests and rejects invalid bearer tokens', async () => {
    const noSession = await request(app)
      .post('/api/cart/items')
      .send({ product_id: product.id, quantity: 1 });
    expect(noSession.status).toBe(400);
    expect(noSession.body.errors.session_id).toEqual(expect.any(String));

    const badToken = await request(app)
      .post('/api/cart/items')
      .set('Authorization', 'Bearer not-a-token')
      .send({ product_id: product.id, quantity: 1 });
    expect(badToken.status).toBe(401);
  });

  test('a signed-in user cart is keyed by the user rather than the guest session', async () => {
    const signup = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Grace Hopper', email: 'grace@example.com', password: 'compiler1' });
    const res = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${signup.body.token}`)
      .send({ product_id: product.id, quantity: 1 });

    expect(res.status).toBe(200);
    expect(res.body.user_id).toBe(signup.body.user.id);
    expect(res.body.session_id).toBeNull();
    expect(res.body.item_count).toBe(1);
  });
});
