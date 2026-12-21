const { createMemoryStore } = require('../../backend/src/store/memory_store');
const { createCartService } = require('../../backend/src/services/cart_service');
const { seedProduct, offerWindow } = require('../helpers/seed');

describe('CartService totals', () => {
  const NOW = Date.UTC(2026, 11, 21, 12, 0, 0);

  test('getTotal() calculates discounted totals from current active offers', () => {
    const store = createMemoryStore({ now: () => NOW });
    const product = seedProduct(store, {
      regular_price_cents: 10000,
      stock_quantity: 5,
      offer: offerWindow(NOW)
    });
    const service = createCartService({ store });

    service.addItem(null, 'guest-1', { product_id: product.id, quantity: 2 });
    expect(service.getTotal(null, 'guest-1')).toEqual({
      subtotal: '200.00',
      total: '160.00',
      item_count: 2
    });

    expect(service.getTotal(null, 'unknown-guest')).toEqual({
      subtotal: '0.00',
      total: '0.00',
      item_count: 0
    });
  });
});
