const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');
const { seedProduct } = require('../helpers/seed');

describe('DELETE /api/cart/items/:product_id (US3 contract)', () => {
  let app;
  let store;
  let product;

  beforeEach(async () => {
    ({ app, store } = createTestApp());
    product = seedProduct(store, { regular_price_cents: 500, stock_quantity: 4 });
    await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-1')
      .send({ product_id: product.id, quantity: 2 });
  });

  test('removes the item and returns an empty cart', async () => {
    const res = await request(app)
      .delete(`/api/cart/items/${product.id}`)
      .set('X-Session-Id', 'guest-1');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [],
      subtotal: '0.00',
      total: '0.00',
      item_count: 0
    });
  });

  test('returns 404 when the item is not in the cart', async () => {
    await request(app)
      .delete(`/api/cart/items/${product.id}`)
      .set('X-Session-Id', 'guest-1');
    const again = await request(app)
      .delete(`/api/cart/items/${product.id}`)
      .set('X-Session-Id', 'guest-1');

    expect(again.status).toBe(404);
    expect(again.body).toEqual({ message: 'Item is not in your cart' });
  });
});
