const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');
const { seedProduct, offerWindow } = require('../helpers/seed');

describe('GET /api/products/:id and /api/products/:id/offer (US2 contract)', () => {
  const NOW = Date.UTC(2026, 11, 21, 12, 0, 0);
  let app;
  let store;

  beforeEach(() => {
    ({ app, store } = createTestApp({ now: () => NOW }));
  });

  test('returns full product detail including images, description and active offer', async () => {
    const product = seedProduct(store, {
      title: 'Sale Headphones',
      description: 'Noise cancelling headphones',
      category: 'Electronics',
      images: ['https://example.com/front.jpg', 'https://example.com/side.jpg'],
      regular_price_cents: 10000,
      stock_quantity: 7,
      offer: offerWindow(NOW, { sale_price_cents: 7500 })
    });

    const res = await request(app).get(`/api/products/${product.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: product.id,
      title: 'Sale Headphones',
      description: 'Noise cancelling headphones',
      category: 'Electronics',
      images: ['https://example.com/front.jpg', 'https://example.com/side.jpg'],
      regular_price: '100.00',
      price: '75.00',
      sale_price: '75.00',
      has_offer: true,
      savings_percentage: 25,
      stock_quantity: 7,
      status: 'active',
      version: 1
    });
    expect(res.body.offer).toMatchObject({
      active: true,
      sale_price: '75.00',
      discount_percentage: null,
      start_time: new Date(NOW - 3600 * 1000).toISOString(),
      end_time: new Date(NOW + 24 * 3600 * 1000).toISOString()
    });
  });

  test('marks zero stock products as out_of_stock', async () => {
    const product = seedProduct(store, { stock_quantity: 0 });
    const res = await request(app).get(`/api/products/${product.id}`);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('out_of_stock');
  });

  test('expired offers are kept as inactive details but not priced as active', async () => {
    const product = seedProduct(store, {
      offer: offerWindow(NOW, {
        start_time: new Date(NOW - 48 * 3600 * 1000).toISOString(),
        end_time: new Date(NOW - 3600 * 1000).toISOString()
      })
    });
    const res = await request(app).get(`/api/products/${product.id}`);

    expect(res.status).toBe(200);
    expect(res.body.has_offer).toBe(false);
    expect(res.body.price).toBe('100.00');
    expect(res.body.sale_price).toBeNull();
    expect(res.body.offer.active).toBe(false);
  });

  test('returns 404 for an unknown product', async () => {
    const res = await request(app).get('/api/products/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: 'Product not found' });
  });

  test('returns the active offer for a product, and 404 when no offer is active', async () => {
    const onSale = seedProduct(store, { offer: offerWindow(NOW) });
    const regular = seedProduct(store);

    const offerRes = await request(app).get(`/api/products/${onSale.id}/offer`);
    expect(offerRes.status).toBe(200);
    expect(offerRes.body).toEqual({
      has_offer: true,
      sale_price: '80.00',
      savings_percentage: 20,
      discount_percentage: null,
      ends_at: new Date(NOW + 24 * 3600 * 1000).toISOString()
    });

    const noOffer = await request(app).get(`/api/products/${regular.id}/offer`);
    expect(noOffer.status).toBe(404);
    expect(noOffer.body).toEqual({ message: 'No active offer' });
  });
});
