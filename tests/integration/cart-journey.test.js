const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');
const { seedProduct, offerWindow } = require('../helpers/seed');

describe('Cart management journey (US3 integration)', () => {
  const NOW = Date.UTC(2026, 11, 21, 12, 0, 0);
  const SESSION = 'guest-journey';

  test('add two products, change quantity, remove one and verify totals at every step', async () => {
    const { app, store } = createTestApp({ now: () => NOW });
    const productA = seedProduct(store, {
      title: 'Plain Mug',
      regular_price_cents: 2000,
      stock_quantity: 4
    });
    const productB = seedProduct(store, {
      title: 'Sale Headphones',
      regular_price_cents: 10000,
      stock_quantity: 2,
      offer: offerWindow(NOW)
    });

    // Step 1: add product A
    const addA = await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', SESSION)
      .send({ product_id: productA.id, quantity: 1 });
    expect(addA.status).toBe(200);
    expect(addA.body).toMatchObject({ subtotal: '20.00', total: '20.00', item_count: 1 });

    // Step 2: add product B (offer price 80.00)
    const addB = await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', SESSION)
      .send({ product_id: productB.id, quantity: 1 });
    expect(addB.status).toBe(200);
    expect(addB.body).toMatchObject({ subtotal: '120.00', total: '100.00', item_count: 2 });
    expect(addB.body.items).toHaveLength(2);

    // Step 3: change product A quantity to 3
    const updateA = await request(app)
      .put(`/api/cart/items/${productA.id}`)
      .set('X-Session-Id', SESSION)
      .send({ quantity: 3 });
    expect(updateA.status).toBe(200);
    expect(updateA.body).toMatchObject({ subtotal: '160.00', total: '140.00', item_count: 4 });
    const lineA = updateA.body.items.find((item) => item.product_id === productA.id);
    expect(lineA.line_total).toBe('60.00');

    // Step 4: remove product B
    const removeB = await request(app)
      .delete(`/api/cart/items/${productB.id}`)
      .set('X-Session-Id', SESSION);
    expect(removeB.status).toBe(200);
    expect(removeB.body).toMatchObject({ subtotal: '60.00', total: '60.00', item_count: 3 });
    expect(removeB.body.items.map((item) => item.product_id)).toEqual([productA.id]);
  });

  test('cart reprices to the current price when an offer expires and points out the change (FR-019)', async () => {
    let currentTime = NOW;
    const { app, store } = createTestApp({ now: () => currentTime });
    const product = seedProduct(store, {
      title: 'Flash Sale Lamp',
      regular_price_cents: 10000,
      stock_quantity: 3,
      offer: offerWindow(NOW)
    });

    await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', SESSION)
      .send({ product_id: product.id, quantity: 2 });

    currentTime += 25 * 60 * 60 * 1000; // offer end time passes

    const cart = await request(app).get('/api/cart').set('X-Session-Id', SESSION);
    expect(cart.status).toBe(200);
    expect(cart.body).toMatchObject({
      subtotal: '200.00',
      total: '200.00',
      item_count: 2
    });
    expect(cart.body.items[0]).toMatchObject({
      unit_price: '100.00',
      line_total: '200.00',
      previous_unit_price: '80.00',
      price_changed: true,
      has_offer: false
    });
  });

  test('cart reflects a regular price change made after adding the product', async () => {
    const { app, store } = createTestApp({ now: () => NOW });
    const product = seedProduct(store, { regular_price_cents: 5000, stock_quantity: 3 });
    await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', SESSION)
      .send({ product_id: product.id, quantity: 1 });

    product.regular_price_cents = 6000;
    const cart = await request(app).get('/api/cart').set('X-Session-Id', SESSION);
    expect(cart.body.items[0]).toMatchObject({
      unit_price: '60.00',
      line_total: '60.00',
      previous_unit_price: '50.00',
      price_changed: true
    });
    expect(cart.body.total).toBe('60.00');
  });

  test('guest cart persists by session id and merges into the signed-in cart on sign-in (FR-021)', async () => {
    const { app, store } = createTestApp({ now: () => NOW });
    const productA = seedProduct(store, { title: 'Guest Mug', stock_quantity: 5 });
    const productB = seedProduct(store, { title: 'User Plate', stock_quantity: 5 });

    // Guest adds product A
    const guestAdd = await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-merge')
      .send({ product_id: productA.id, quantity: 2 });
    expect(guestAdd.status).toBe(200);
    expect(guestAdd.body.items[0].quantity).toBe(2);

    // Guest creates an account: cart request with bearer + guest session merges
    const signup = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Ada Lovelace', email: 'ada@example.com', password: 'secret123' });
    expect(signup.status).toBe(201);
    const token = signup.body.token;
    const userId = signup.body.user.id;

    const merged = await request(app)
      .get('/api/cart')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Session-Id', 'guest-merge');
    expect(merged.status).toBe(200);
    expect(merged.body.user_id).toBe(userId);
    expect(merged.body.session_id).toBeNull();
    expect(merged.body.items).toHaveLength(1);
    expect(merged.body.items[0]).toMatchObject({ product_id: productA.id, quantity: 2 });
    expect(store.carts.some((cart) => cart.session_id === 'guest-merge')).toBe(false);

    // User adds product B while signed in
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ product_id: productB.id, quantity: 1 });

    // Later login on a different guest session still sees the persisted user cart
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'secret123' });
    const persisted = await request(app)
      .get('/api/cart')
      .set('Authorization', `Bearer ${login.body.token}`)
      .set('X-Session-Id', 'another-guest-session');

    expect(persisted.status).toBe(200);
    expect(persisted.body.user_id).toBe(userId);
    expect(persisted.body.items.map((item) => item.product_id).sort())
      .toEqual([productA.id, productB.id].sort());
    expect(persisted.body.item_count).toBe(3);
  });

  test('merging combines duplicate lines up to available stock instead of duplicating them', async () => {
    const { app, store } = createTestApp({ now: () => NOW });
    const product = seedProduct(store, { stock_quantity: 3 });

    const signup = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Grace Hopper', email: 'grace@example.com', password: 'compiler1' });
    const token = signup.body.token;

    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ product_id: product.id, quantity: 1 });
    await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-dup')
      .send({ product_id: product.id, quantity: 2 });

    const merged = await request(app)
      .get('/api/cart')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Session-Id', 'guest-dup');
    expect(merged.body.items).toHaveLength(1);
    expect(merged.body.items[0].quantity).toBe(3);

    // Another guest with quantity 2 cannot push the merged quantity past stock 3
    await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-over')
      .send({ product_id: product.id, quantity: 2 });
    const capped = await request(app)
      .get('/api/cart')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Session-Id', 'guest-over');
    expect(capped.body.items).toHaveLength(1);
    expect(capped.body.items[0].quantity).toBe(3);
  });
});
