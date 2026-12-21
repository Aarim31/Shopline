const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');
const { signupUser, productBody } = require('../helpers/auth');

describe('DELETE /api/products/:id and restore (US6 contract)', () => {
  const NOW = Date.UTC(2026, 11, 21, 12, 0, 0);
  const DAY_MS = 24 * 60 * 60 * 1000;
  let currentTime;
  let app;
  let store;
  let owner;
  let otherSeller;

  beforeEach(async () => {
    currentTime = NOW;
    ({ app, store } = createTestApp({ now: () => currentTime }));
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

  test('removal requires confirmation', async () => {
    const product = await createProduct();

    const noConfirm = await request(app)
      .delete(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(noConfirm.status).toBe(400);
    expect(noConfirm.body.errors.confirm).toEqual(expect.any(String));

    const falseConfirm = await request(app)
      .delete(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ confirm: false });
    expect(falseConfirm.status).toBe(400);

    const stillThere = await request(app).get(`/api/products/${product.id}`);
    expect(stillThere.status).toBe(200);
  });

  test('owner can remove a product with confirmation; it disappears from listings, search and detail', async () => {
    const product = await createProduct({ title: 'Removable Lamp', category: 'Lighting' });
    const other = await createProduct({ title: 'Stays Visible Pan', category: 'Kitchen' });

    const removed = await request(app)
      .delete(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ confirm: true });
    expect(removed.status).toBe(200);
    expect(removed.body).toMatchObject({
      id: product.id,
      status: 'removed',
      version: 2
    });
    expect(removed.body.removed_at).toBe(new Date(NOW).toISOString());
    expect(removed.body.restorable_until).toBe(new Date(NOW + 30 * DAY_MS).toISOString());

    const listing = await request(app).get('/api/products');
    expect(listing.body.items.map((item) => item.id)).toEqual([other.id]);

    const category = await request(app).get('/api/products?category=Lighting');
    expect(category.body.items).toEqual([]);

    const search = await request(app).get('/api/products?q=removable');
    expect(search.body.items).toEqual([]);

    const detail = await request(app).get(`/api/products/${product.id}`);
    expect(detail.status).toBe(404);

    const offer = await request(app).get(`/api/products/${product.id}/offer`);
    expect(offer.status).toBe(404);

    // Soft removal: the record still exists for the owner's dashboard.
    const mine = await request(app)
      .get('/api/products/mine')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(mine.status).toBe(200);
    const mineItem = mine.body.items.find((item) => item.id === product.id);
    expect(mineItem).toMatchObject({ status: 'removed', removed_at: new Date(NOW).toISOString() });
    expect(store.products.find((p) => p.id === product.id)).toBeDefined();
  });

  test('only the owning seller can remove or restore a product (FR-008)', async () => {
    const product = await createProduct();
    const buyer = await signupUser(app, { role: 'buyer', email: 'buyer@example.com' });

    const otherRemove = await request(app)
      .delete(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${otherSeller.token}`)
      .send({ confirm: true });
    expect(otherRemove.status).toBe(403);

    const buyerRemove = await request(app)
      .delete(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${buyer.token}`)
      .send({ confirm: true });
    expect(buyerRemove.status).toBe(403);

    const noAuth = await request(app).delete(`/api/products/${product.id}`).send({ confirm: true });
    expect(noAuth.status).toBe(401);

    await request(app)
      .delete(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ confirm: true });

    const otherRestore = await request(app)
      .post(`/api/products/${product.id}/restore`)
      .set('Authorization', `Bearer ${otherSeller.token}`);
    expect(otherRestore.status).toBe(403);
  });

  test('a removed product can be restored within 30 days and reappears publicly', async () => {
    const product = await createProduct({ title: 'Restorable Camera' });
    await request(app)
      .delete(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ confirm: true });

    currentTime += 10 * DAY_MS;
    const restored = await request(app)
      .post(`/api/products/${product.id}/restore`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(restored.status).toBe(200);
    expect(restored.body).toMatchObject({
      id: product.id,
      status: 'active',
      removed_at: null,
      version: 3
    });

    const detail = await request(app).get(`/api/products/${product.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.title).toBe('Restorable Camera');

    const listing = await request(app).get('/api/products');
    expect(listing.body.items.map((item) => item.id)).toContain(product.id);
  });

  test('restore is refused after the 30-day window and for products that are not removed', async () => {
    const removedProduct = await createProduct({ title: 'Old Camera' });
    await request(app)
      .delete(`/api/products/${removedProduct.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ confirm: true });

    currentTime += 30 * DAY_MS + 1;
    const expired = await request(app)
      .post(`/api/products/${removedProduct.id}/restore`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(expired.status).toBe(410);
    expect(expired.body.message).toContain('30-day restore window');

    const activeProduct = await createProduct({ title: 'Active Camera' });
    const notRemoved = await request(app)
      .post(`/api/products/${activeProduct.id}/restore`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(notRemoved.status).toBe(400);
  });
});
