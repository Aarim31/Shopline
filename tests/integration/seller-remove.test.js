const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');
const { signupUser, productBody } = require('../helpers/auth');

describe('Seller removes a product journey (US6 integration)', () => {
  const NOW = Date.UTC(2026, 11, 21, 12, 0, 0);

  test('removed product in existing cart shows "No longer available" and is excluded from totals; restoring brings it back', async () => {
    const { app } = createTestApp({ now: () => NOW });
    const seller = await signupUser(app, { role: 'seller' });
    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({ title: 'Soon Removed', price: '30.00', stock_quantity: 5 }));
    expect(created.status).toBe(201);

    await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-remove')
      .send({ product_id: created.body.id, quantity: 2 });

    const before = await request(app).get('/api/cart').set('X-Session-Id', 'guest-remove');
    expect(before.body).toMatchObject({ total: '60.00', item_count: 2 });

    const removed = await request(app)
      .delete(`/api/products/${created.body.id}`)
      .set('Authorization', `Bearer ${seller.token}`)
      .send({ confirm: true });
    expect(removed.status).toBe(200);
    expect(removed.body.status).toBe('removed');

    const cart = await request(app).get('/api/cart').set('X-Session-Id', 'guest-remove');
    expect(cart.status).toBe(200);
    expect(cart.body).toMatchObject({
      subtotal: '0.00',
      total: '0.00',
      item_count: 0
    });
    expect(cart.body.items).toEqual([
      expect.objectContaining({
        product_id: created.body.id,
        product_title: 'Soon Removed',
        quantity: 2,
        available: false,
        status: 'removed',
        unit_price: '0.00',
        line_total: '0.00',
        message: 'No longer available'
      })
    ]);

    // The removed product is gone from public search and listings
    const search = await request(app).get('/api/products?q=soon');
    expect(search.body.items).toEqual([]);
    const listing = await request(app).get('/api/products');
    expect(listing.body.items).toEqual([]);
    const detail = await request(app).get(`/api/products/${created.body.id}`);
    expect(detail.status).toBe(404);

    // Restore within 30 days: item becomes available/priced again in existing cart
    const restored = await request(app)
      .post(`/api/products/${created.body.id}/restore`)
      .set('Authorization', `Bearer ${seller.token}`);
    expect(restored.status).toBe(200);

    const cartRestored = await request(app).get('/api/cart').set('X-Session-Id', 'guest-remove');
    expect(cartRestored.body).toMatchObject({
      subtotal: '60.00',
      total: '60.00',
      item_count: 2
    });
    expect(cartRestored.body.items[0]).toMatchObject({
      available: true,
      status: 'active',
      line_total: '60.00'
    });
  });
});
