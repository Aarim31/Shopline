const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');
const { seedProduct } = require('../helpers/seed');

describe('PUT /api/cart/items/:product_id (US3 contract)', () => {
  let app;
  let store;
  let product;

  beforeEach(async () => {
    ({ app, store } = createTestApp());
    product = seedProduct(store, { regular_price_cents: 1250, stock_quantity: 4 });
    await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-1')
      .send({ product_id: product.id, quantity: 1 });
  });

  test('updates the quantity and recalculates line totals and cart total', async () => {
    const res = await request(app)
      .put(`/api/cart/items/${product.id}`)
      .set('X-Session-Id', 'guest-1')
      .send({ quantity: 3 });

    expect(res.status).toBe(200);
    expect(res.body.items[0].quantity).toBe(3);
    expect(res.body.items[0].line_total).toBe('37.50');
    expect(res.body.subtotal).toBe('37.50');
    expect(res.body.total).toBe('37.50');
    expect(res.body.item_count).toBe(3);
  });

  test('rejects quantities above stock and invalid quantities', async () => {
    const above = await request(app)
      .put(`/api/cart/items/${product.id}`)
      .set('X-Session-Id', 'guest-1')
      .send({ quantity: 5 });
    expect(above.status).toBe(400);
    expect(above.body.errors.quantity).toBe('Only 4 available in stock');

    for (const quantity of [0, -2, 'abc', 2.5]) {
      const res = await request(app)
        .put(`/api/cart/items/${product.id}`)
        .set('X-Session-Id', 'guest-1')
        .send({ quantity });
      expect(res.status).toBe(400);
      expect(res.body.errors.quantity).toEqual(expect.any(String));
    }
  });

  test('returns 404 when the item is not in the cart', async () => {
    const notInCart = await request(app)
      .put('/api/cart/items/some-other-product')
      .set('X-Session-Id', 'guest-1')
      .send({ quantity: 1 });
    expect(notInCart.status).toBe(404);
    expect(notInCart.body).toEqual({ message: 'Item is not in your cart' });
  });

  test('rejects updating a product that was removed', async () => {
    product.status = 'removed';
    const res = await request(app)
      .put(`/api/cart/items/${product.id}`)
      .set('X-Session-Id', 'guest-1')
      .send({ quantity: 2 });

    expect(res.status).toBe(400);
    expect(res.body.errors.quantity).toBe('This product is no longer available');
  });
});
