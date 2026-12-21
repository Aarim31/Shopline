const { createMemoryStore } = require('../../backend/src/store/memory_store');
const { createProductService } = require('../../backend/src/services/product_service');
const { seedProduct, offerWindow } = require('../helpers/seed');

describe('ProductService browsing helpers', () => {
  const NOW = Date.UTC(2026, 11, 21, 12, 0, 0);

  test('search() finds products by title or description and listByCategory() filters by category', () => {
    const store = createMemoryStore({ now: () => NOW });
    seedProduct(store, { title: 'Blue Jacket', description: 'Warm winter coat', category: 'Clothing' });
    seedProduct(store, { title: 'Blue Speaker', description: 'Portable audio', category: 'Electronics' });
    seedProduct(store, {
      title: 'Red Jacket',
      description: 'Light rain coat',
      category: 'Clothing',
      offer: offerWindow(NOW)
    });
    const service = createProductService({ store });

    const byDescription = service.search('portable');
    expect(byDescription.items.map((p) => p.title)).toEqual(['Blue Speaker']);

    const byTitle = service.search('jacket', { on_sale: 'true' });
    expect(byTitle.items.map((p) => p.title)).toEqual(['Red Jacket']);

    const clothing = service.listByCategory('clothing');
    expect(clothing.total).toBe(2);
    expect(clothing.items.map((p) => p.title).sort()).toEqual(['Blue Jacket', 'Red Jacket']);
  });

  test('rejects an offer that sets both a sale price and a discount percentage', () => {
    const store = createMemoryStore({ now: () => NOW });
    const service = createProductService({ store });

    expect(() => service.create('seller-1', {
      title: 'Bad Offer',
      description: 'Invalid offer combination',
      category: 'Misc',
      price: '20.00',
      stock_quantity: 3,
      images: ['https://example.com/a.jpg'],
      offer: {
        sale_price: '15.00',
        discount_percentage: 25,
        start_time: new Date(NOW).toISOString(),
        end_time: new Date(NOW + 3600 * 1000).toISOString()
      }
    })).toThrow('Validation failed');
  });
});
