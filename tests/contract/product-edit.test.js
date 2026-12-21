const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');
const { signupUser, productBody } = require('../helpers/auth');

describe('PUT /api/products/:id (US5 contract)', () => {
  const NOW = Date.UTC(2026, 11, 21, 12, 0, 0);
  let app;
  let store;
  let owner;
  let otherSeller;

  beforeEach(async () => {
    ({ app, store } = createTestApp({ now: () => NOW }));
    owner = await signupUser(app, { role: 'seller', email: 'owner@example.com', name: 'Owner Seller' });
    otherSeller = await signupUser(app, { role: 'seller', email: 'other@example.com', name: 'Other Seller' });
  });

  async function createProduct(overrides = {}) {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${owner.token}`)
      .send(productBody(overrides));
    expect(res.status).toBe(201);
    return res.body;
  }

  test('owner can update price, stock, details and offer; version increments', async () => {
    const product = await createProduct();

    const res = await request(app)
      .put(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send(productBody({
        title: 'Updated Widget',
        description: 'Now with more features',
        category: 'Gadgets',
        price: '30.00',
        stock_quantity: 9,
        images: ['https://example.com/updated.jpg'],
        version: 1,
        offer: {
          sale_price: '24.00',
          start_time: new Date(NOW - 1000).toISOString(),
          end_time: new Date(NOW + 3600 * 1000).toISOString()
        }
      }));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: product.id,
      title: 'Updated Widget',
      description: 'Now with more features',
      regular_price: '30.00',
      price: '24.00',
      sale_price: '24.00',
      has_offer: true,
      savings_percentage: 20,
      stock_quantity: 9,
      status: 'active',
      version: 2
    });

    const publicDetail = await request(app).get(`/api/products/${product.id}`);
    expect(publicDetail.body).toMatchObject({
      title: 'Updated Widget',
      price: '24.00',
      stock_quantity: 9,
      version: 2
    });
  });

  test('only the owning seller can edit a product (FR-008)', async () => {
    const product = await createProduct();
    const buyer = await signupUser(app, { role: 'buyer', email: 'buyer@example.com' });

    const byOtherSeller = await request(app)
      .put(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${otherSeller.token}`)
      .send(productBody({ price: '1.00', version: 1 }));
    expect(byOtherSeller.status).toBe(403);

    const byBuyer = await request(app)
      .put(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${buyer.token}`)
      .send(productBody({ price: '1.00', version: 1 }));
    expect(byBuyer.status).toBe(403);

    const noAuth = await request(app)
      .put(`/api/products/${product.id}`)
      .send(productBody({ price: '1.00', version: 1 }));
    expect(noAuth.status).toBe(401);

    const detail = await request(app).get(`/api/products/${product.id}`);
    expect(detail.body.price).toBe('25.00');
    expect(detail.body.version).toBe(1);
  });

  test('rejects stale edits with 409 and returns the current product for review (FR-008)', async () => {
    const product = await createProduct();

    const first = await request(app)
      .put(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send(productBody({ title: 'First Save', price: '30.00', version: 1 }));
    expect(first.status).toBe(200);
    expect(first.body.version).toBe(2);

    const stale = await request(app)
      .put(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send(productBody({ title: 'Second Save', price: '35.00', version: 1 }));
    expect(stale.status).toBe(409);
    expect(stale.body.message).toContain('changed by another edit');
    expect(stale.body.current).toMatchObject({
      id: product.id,
      title: 'First Save',
      regular_price: '30.00',
      version: 2
    });

    const retried = await request(app)
      .put(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send(productBody({ title: 'Second Save', price: '35.00', version: 2 }));
    expect(retried.status).toBe(200);
    expect(retried.body.version).toBe(3);
  });

  test('setting stock to zero marks product out of stock and blocks adding to cart (FR-011, T056)', async () => {
    const product = await createProduct();

    const updated = await request(app)
      .put(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send(productBody({ stock_quantity: 0, version: 1 }));
    expect(updated.status).toBe(200);
    expect(updated.body.status).toBe('out_of_stock');

    const detail = await request(app).get(`/api/products/${product.id}`);
    expect(detail.body.status).toBe('out_of_stock');

    const add = await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-1')
      .send({ product_id: product.id, quantity: 1 });
    expect(add.status).toBe(400);
    expect(add.body.errors.quantity).toBe('This product is out of stock');
  });

  test('validates updated fields and offers with 400 field errors', async () => {
    const product = await createProduct();

    const bad = await request(app)
      .put(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send(productBody({
        price: '50.00',
        stock_quantity: 'many',
        offer: {
          sale_price: '100.00',
          start_time: new Date(NOW).toISOString(),
          end_time: new Date(NOW + 1000).toISOString()
        },
        version: 1
      }));
    expect(bad.status).toBe(400);
    expect(bad.body.errors.price).toBeUndefined();
    expect(bad.body.errors.stock_quantity).toContain('whole number');
    expect(bad.body.errors['offer.sale_price']).toBe('Sale price must be lower than the regular price');
  });

  test('returns 404 for unknown or removed products', async () => {
    const unknown = await request(app)
      .put('/api/products/not-real')
      .set('Authorization', `Bearer ${owner.token}`)
      .send(productBody({ version: 1 }));
    expect(unknown.status).toBe(404);

    const product = await createProduct();
    store.products.find((item) => item.id === product.id).status = 'removed';
    const removed = await request(app)
      .put(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send(productBody({ version: 1 }));
    expect(removed.status).toBe(404);
  });
});
