const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');
const { signupUser, productBody } = require('../helpers/auth');

describe('Seller edits a product journey (US5 integration)', () => {
  const NOW = Date.UTC(2026, 11, 21, 12, 0, 0);

  test('editing price and offer updates the public page and existing carts', async () => {
    const { app } = createTestApp({ now: () => NOW });
    const seller = await signupUser(app, { role: 'seller' });

    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({ title: 'Editable Lamp', price: '100.00', stock_quantity: 4 }));
    expect(created.status).toBe(201);

    const cartBefore = await request(app)
      .post('/api/cart/items')
      .set('X-Session-Id', 'guest-edit')
      .send({ product_id: created.body.id, quantity: 1 });
    expect(cartBefore.body.total).toBe('100.00');

    const updated = await request(app)
      .put(`/api/products/${created.body.id}`)
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({
        title: 'Editable Lamp',
        price: '120.00',
        stock_quantity: 4,
        version: created.body.version,
        offer: {
          sale_price: '90.00',
          start_time: new Date(NOW - 1000).toISOString(),
          end_time: new Date(NOW + 3600 * 1000).toISOString()
        }
      }));
    expect(updated.status).toBe(200);

    const publicDetail = await request(app).get(`/api/products/${created.body.id}`);
    expect(publicDetail.body).toMatchObject({
      regular_price: '120.00',
      sale_price: '90.00',
      has_offer: true,
      savings_percentage: 25,
      version: 2
    });

    const cartAfter = await request(app)
      .get('/api/cart')
      .set('X-Session-Id', 'guest-edit');
    expect(cartAfter.body.total).toBe('90.00');
    expect(cartAfter.body.items[0]).toMatchObject({
      unit_price: '90.00',
      previous_unit_price: '100.00',
      price_changed: true,
      has_offer: true
    });
  });

  test('two sellers editing at once: the second saver is warned and must review before overwriting', async () => {
    const { app } = createTestApp({ now: () => NOW });
    const owner = await signupUser(app, { role: 'seller', email: 'owner@example.com' });

    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${owner.token}`)
      .send(productBody({ title: 'Shared Record', price: '50.00', version: 1 }));
    expect(created.body.version).toBe(1);

    // Both editors loaded version 1
    const versionSeenByFirst = created.body.version;
    const versionSeenBySecond = created.body.version;

    const firstSave = await request(app)
      .put(`/api/products/${created.body.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send(productBody({ title: 'Shared Record A', price: '55.00', version: versionSeenByFirst }));
    expect(firstSave.status).toBe(200);
    expect(firstSave.body.version).toBe(2);

    const secondSave = await request(app)
      .put(`/api/products/${created.body.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send(productBody({ title: 'Shared Record B', price: '60.00', version: versionSeenBySecond }));
    expect(secondSave.status).toBe(409);
    expect(secondSave.body.message).toContain('Review the latest values');
    expect(secondSave.body.current).toMatchObject({
      title: 'Shared Record A',
      regular_price: '55.00',
      version: 2
    });

    // After reviewing, the second saver submits with the new version
    const retry = await request(app)
      .put(`/api/products/${created.body.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send(productBody({
        title: 'Shared Record B',
        price: '60.00',
        version: secondSave.body.current.version
      }));
    expect(retry.status).toBe(200);
    expect(retry.body).toMatchObject({ title: 'Shared Record B', regular_price: '60.00', version: 3 });
  });

  test('a second seller cannot edit another seller product (T050)', async () => {
    const { app } = createTestApp({ now: () => NOW });
    const owner = await signupUser(app, { role: 'seller', email: 'owner@example.com' });
    const other = await signupUser(app, { role: 'seller', email: 'other@example.com' });

    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${owner.token}`)
      .send(productBody({ title: 'Owned Product' }));

    const attempt = await request(app)
      .put(`/api/products/${created.body.id}`)
      .set('Authorization', `Bearer ${other.token}`)
      .send(productBody({ title: 'Hijacked', version: 1 }));

    expect(attempt.status).toBe(403);
    const detail = await request(app).get(`/api/products/${created.body.id}`);
    expect(detail.body.title).toBe('Owned Product');
  });
});
