const { createMemoryStore } = require('../../backend/src/store/memory_store');
const { seedStore, CATALOG, DEMO_SELLER } = require('../../backend/src/store/seed_products');
const { createProductService } = require('../../backend/src/services/product_service');
const { createUserService } = require('../../backend/src/services/user_service');

const FIXED_NOW = Date.parse('2026-12-21T12:00:00.000Z');

describe('Seeded demo catalog', () => {
  let store;

  beforeEach(async () => {
    store = createMemoryStore({ now: () => FIXED_NOW });
    await seedStore(store);
  });

  test('seeds exactly 50 valid, unique products', () => {
    expect(CATALOG).toHaveLength(50);
    expect(store.products).toHaveLength(50);

    const ids = new Set(store.products.map((product) => product.id));
    const titles = new Set(store.products.map((product) => product.title));
    expect(ids.size).toBe(50);
    expect(titles.size).toBe(50);

    for (const product of store.products) {
      expect(product.seller_id).toBe(DEMO_SELLER.id);
      expect(product.regular_price_cents).toBeGreaterThan(0);
      expect(product.images).toHaveLength(1);
      expect(product.images[0]).toMatch(/^https:\/\//);
      expect(product.description.length).toBeGreaterThan(10);
    }
  });

  test('spans seven categories with active, upcoming, expired offers and out-of-stock items', () => {
    const productService = createProductService({ store });
    const catalogService = productService.list({ page_size: 100 });

    expect(catalogService.total).toBe(50);
    expect(catalogService.items).toHaveLength(50);

    const categories = new Set(catalogService.items.map((item) => item.category));
    expect(categories.size).toBe(7);
    expect(categories.has('Electronics')).toBe(true);
    expect(categories.has('Home & Kitchen')).toBe(true);
    expect(categories.has('Fashion')).toBe(true);
    expect(categories.has('Sports & Outdoors')).toBe(true);
    expect(categories.has('Books')).toBe(true);
    expect(categories.has('Beauty')).toBe(true);
    expect(categories.has('Toys')).toBe(true);

    const activeOffers = catalogService.items.filter((item) => item.has_offer);
    expect(activeOffers.length).toBe(12);
    for (const item of activeOffers) {
      expect(Number(item.sale_price)).toBeLessThan(Number(item.regular_price));
      expect(Date.parse(item.offer_ends_at)).toBeGreaterThan(FIXED_NOW);
    }

    const onSale = productService.list({ on_sale: 'true', page_size: 100 });
    expect(onSale.total).toBe(12);

    const outOfStock = catalogService.items.filter((item) => item.status === 'out_of_stock');
    expect(outOfStock.length).toBe(4);

    const smartHub = catalogService.items.find((item) => item.title === 'Smart Home Hub');
    expect(smartHub.has_offer).toBe(false);
    const powerBank = catalogService.items.find((item) => item.title === 'Fast-Charging Power Bank');
    expect(powerBank.has_offer).toBe(false);
    expect(powerBank.stock_quantity).toBeGreaterThan(0);
  });

  test('demo seller owns all 50 products and can sign in', async () => {
    const productService = createProductService({ store });
    const mine = productService.listMine(DEMO_SELLER.id);
    expect(mine.items).toHaveLength(50);

    const userService = createUserService({
      User: store.User,
      saltRounds: 4,
      jwtSecret: 'test-secret'
    });
    const result = await userService.login({
      email: DEMO_SELLER.email,
      password: DEMO_SELLER.password
    });
    expect(result.user.role).toBe('seller');
    expect(result.user.name).toBe(DEMO_SELLER.name);
    expect(result.token).toBeTruthy();
  });

  test('is idempotent when called twice on the same store', async () => {
    const second = await seedStore(store);
    expect(second.added).toBe(0);
    expect(store.products).toHaveLength(50);
    expect(store.users.filter((user) => user.email === DEMO_SELLER.email)).toHaveLength(1);
  });
});
