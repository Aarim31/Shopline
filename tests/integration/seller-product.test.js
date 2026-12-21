const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');
const { signupUser, productBody } = require('../helpers/auth');

describe('Seller adds a product journey (US4 integration)', () => {
  const NOW = Date.UTC(2026, 11, 21, 12, 0, 0);

  test('seller creates a product with an offer and it is visible to shoppers with sale pricing', async () => {
    const { app } = createTestApp({ now: () => NOW });
    const seller = await signupUser(app, { role: 'seller', email: 'seller@example.com', name: 'Seller One' });

    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({
        title: 'Seller Headphones',
        description: 'Great sound',
        category: 'Audio',
        price: '100.00',
        stock_quantity: 3,
        images: ['https://example.com/headphones.jpg'],
        offer: {
          sale_price: '80.00',
          start_time: new Date(NOW - 1000).toISOString(),
          end_time: new Date(NOW + 3600 * 1000).toISOString()
        }
      }));
    expect(created.status).toBe(201);

    // A shopper can find it in the offers section and general listing
    const offers = await request(app).get('/api/products?on_sale=true');
    expect(offers.status).toBe(200);
    expect(offers.body.items).toHaveLength(1);
    expect(offers.body.items[0]).toMatchObject({
      id: created.body.id,
      title: 'Seller Headphones',
      regular_price: '100.00',
      sale_price: '80.00',
      savings_percentage: 20,
      has_offer: true
    });

    const detail = await request(app).get(`/api/products/${created.body.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.images).toEqual(['https://example.com/headphones.jpg']);

    // The product can be added to a cart at the active offer price
    const cart = await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-buyer')
      .send({ product_id: created.body.id, quantity: 1 });
    expect(cart.status).toBe(200);
    expect(cart.body.total).toBe('80.00');
    expect(cart.body.items[0].product_title).toBe('Seller Headphones');
  });

  test('a buyer and a visitor cannot use seller creation (T050 / FR-005)', async () => {
    const { app } = createTestApp({ now: () => NOW });
    const buyer = await signupUser(app, { role: 'buyer', email: 'buyer@example.com' });

    const buyerAttempt = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${buyer.token}`)
      .send(productBody());
    expect(buyerAttempt.status).toBe(403);
    expect(buyerAttempt.body.message).toBe('Access denied. Seller role required.');

    const visitorAttempt = await request(app).post('/api/products').send(productBody());
    expect(visitorAttempt.status).toBe(401);

    const listing = await request(app).get('/api/products');
    expect(listing.body.items).toEqual([]);
  });
});
