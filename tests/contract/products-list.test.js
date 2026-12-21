const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');
const { seedProduct, offerWindow } = require('../helpers/seed');

describe('GET /api/products (US2 contract)', () => {
  const NOW = Date.UTC(2026, 11, 21, 12, 0, 0);

  function setup() {
    const context = createTestApp({ now: () => NOW });
    return context;
  }

  test('returns an empty paginated list when there are no products', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/products');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ items: [], total: 0, page: 1, page_size: 20 });
  });

  test('lists products with regular price and active offer pricing fields', async () => {
    const { app, store } = setup();
    const regular = seedProduct(store, { title: 'Plain Mug', category: 'Kitchen' });
    const onSale = seedProduct(store, {
      title: 'Sale Headphones',
      category: 'Electronics',
      regular_price_cents: 10000,
      offer: offerWindow(NOW)
    });
    const expired = seedProduct(store, {
      title: 'Expired Camera',
      category: 'Electronics',
      offer: offerWindow(NOW, {
        start_time: new Date(NOW - 48 * 3600 * 1000).toISOString(),
        end_time: new Date(NOW - 3600 * 1000).toISOString()
      })
    });
    const future = seedProduct(store, {
      title: 'Future Phone',
      category: 'Electronics',
      offer: offerWindow(NOW, {
        start_time: new Date(NOW + 3600 * 1000).toISOString(),
        end_time: new Date(NOW + 48 * 3600 * 1000).toISOString()
      })
    });

    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(4);

    const byId = Object.fromEntries(res.body.items.map((item) => [item.id, item]));

    expect(byId[regular.id]).toMatchObject({
      title: 'Plain Mug',
      category: 'Kitchen',
      regular_price: '100.00',
      price: '100.00',
      sale_price: null,
      has_offer: false,
      savings_percentage: null,
      offer_ends_at: null,
      stock_quantity: 5,
      status: 'active'
    });

    expect(byId[onSale.id]).toMatchObject({
      title: 'Sale Headphones',
      regular_price: '100.00',
      price: '80.00',
      sale_price: '80.00',
      has_offer: true,
      savings_percentage: 20,
      offer_ends_at: new Date(NOW + 24 * 3600 * 1000).toISOString(),
      status: 'active'
    });

    expect(byId[expired.id]).toMatchObject({
      has_offer: false,
      price: '100.00',
      sale_price: null
    });
    expect(byId[future.id]).toMatchObject({
      has_offer: false,
      price: '100.00',
      sale_price: null
    });
  });

  test('supports percentage discount offers', async () => {
    const { app, store } = setup();
    const product = seedProduct(store, {
      regular_price_cents: 2500,
      offer: offerWindow(NOW, {
        sale_price_cents: null,
        discount_percentage: 25
      })
    });

    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.items[0]).toMatchObject({
      id: product.id,
      regular_price: '25.00',
      price: '18.75',
      sale_price: '18.75',
      has_offer: true,
      savings_percentage: 25
    });
  });

  test('filters by category, keyword and active offers, and paginates', async () => {
    const { app, store } = setup();
    seedProduct(store, { title: 'Blue Jacket', description: 'Warm winter coat', category: 'Clothing' });
    seedProduct(store, { title: 'Red Jacket', description: 'Light rain coat', category: 'Clothing', offer: offerWindow(NOW) });
    seedProduct(store, { title: 'Blue Speaker', description: 'Loud portable audio', category: 'Electronics' });

    const byCategory = await request(app).get('/api/products?category=clothing');
    expect(byCategory.status).toBe(200);
    expect(byCategory.body.total).toBe(2);
    expect(byCategory.body.items.map((p) => p.title).sort()).toEqual(['Blue Jacket', 'Red Jacket']);

    const byKeyword = await request(app).get('/api/products?q=portable');
    expect(byKeyword.status).toBe(200);
    expect(byKeyword.body.items.map((p) => p.title)).toEqual(['Blue Speaker']);

    const onSale = await request(app).get('/api/products?on_sale=true');
    expect(onSale.status).toBe(200);
    expect(onSale.body.items.map((p) => p.title)).toEqual(['Red Jacket']);

    const combined = await request(app).get('/api/products?category=Clothing&q=jacket&on_sale=true');
    expect(combined.status).toBe(200);
    expect(combined.body.items.map((p) => p.title)).toEqual(['Red Jacket']);

    const page = await request(app).get('/api/products?page=2&page_size=2');
    expect(page.status).toBe(200);
    expect(page.body.total).toBe(3);
    expect(page.body.page).toBe(2);
    expect(page.body.page_size).toBe(2);
    expect(page.body.items).toHaveLength(1);
  });

  test('rejects invalid query parameters with field-level 400 errors', async () => {
    const { app } = setup();

    const badPage = await request(app).get('/api/products?page=0');
    expect(badPage.status).toBe(400);
    expect(badPage.body.errors.page).toEqual(expect.any(String));

    const badSize = await request(app).get('/api/products?page_size=500');
    expect(badSize.status).toBe(400);
    expect(badSize.body.errors.page_size).toEqual(expect.any(String));

    const badSale = await request(app).get('/api/products?on_sale=maybe');
    expect(badSale.status).toBe(400);
    expect(badSale.body.errors.on_sale).toEqual(expect.any(String));
  });
});
