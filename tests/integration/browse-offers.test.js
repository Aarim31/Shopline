const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');
const { seedProduct, offerWindow } = require('../helpers/seed');

describe('Browsing products with offers over time (US2 integration)', () => {
  test('offers appear only during their window and expire automatically as the clock advances', async () => {
    let currentTime = Date.UTC(2026, 11, 21, 12, 0, 0);
    const { app, store } = createTestApp({ now: () => currentTime });
    const active = seedProduct(store, { title: 'Flash Sale Mug', offer: offerWindow(currentTime) });
    const regular = seedProduct(store, { title: 'Regular Plate' });

    const firstOffers = await request(app).get('/api/products?on_sale=true');
    expect(firstOffers.status).toBe(200);
    expect(firstOffers.body.items.map((p) => p.id)).toEqual([active.id]);
    expect(firstOffers.body.items[0].has_offer).toBe(true);

    const all = await request(app).get('/api/products');
    expect(all.body.total).toBe(2);
    const saleCard = all.body.items.find((p) => p.id === active.id);
    expect(saleCard).toMatchObject({ regular_price: '100.00', sale_price: '80.00', savings_percentage: 20 });

    // Advance clock past the offer end time; no manual action required (FR-015).
    currentTime += 25 * 60 * 60 * 1000;

    const expiredOffers = await request(app).get('/api/products?on_sale=true');
    expect(expiredOffers.status).toBe(200);
    expect(expiredOffers.body.items).toEqual([]);

    const afterExpiry = await request(app).get(`/api/products/${active.id}`);
    expect(afterExpiry.status).toBe(200);
    expect(afterExpiry.body).toMatchObject({
      has_offer: false,
      regular_price: '100.00',
      price: '100.00',
      sale_price: null,
      savings_percentage: null
    });

    const offerEndpoint = await request(app).get(`/api/products/${active.id}/offer`);
    expect(offerEndpoint.status).toBe(404);

    const regularDetail = await request(app).get(`/api/products/${regular.id}`);
    expect(regularDetail.body.has_offer).toBe(false);
  });

  test('an offer starts automatically when its start time arrives', async () => {
    let currentTime = Date.UTC(2026, 11, 21, 12, 0, 0);
    const { app, store } = createTestApp({ now: () => currentTime });
    const scheduled = seedProduct(store, {
      title: 'Midnight Deal',
      offer: offerWindow(currentTime, {
        start_time: new Date(currentTime + 3600 * 1000).toISOString(),
        end_time: new Date(currentTime + 2 * 3600 * 1000).toISOString()
      })
    });

    const before = await request(app).get(`/api/products/${scheduled.id}`);
    expect(before.body.has_offer).toBe(false);

    currentTime += 3600 * 1000 + 1000;
    const started = await request(app).get(`/api/products/${scheduled.id}`);
    expect(started.body.has_offer).toBe(true);
    expect(started.body.price).toBe('80.00');
  });
});
