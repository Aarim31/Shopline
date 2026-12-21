const Product = require('../../backend/src/models/product');

describe('Product model', () => {
  test('defines the catalog, stock, status and offer fields', () => {
    const attributes = Product.rawAttributes;

    expect(attributes.id.primaryKey).toBe(true);
    expect(attributes.seller_id.allowNull).toBe(false);
    expect(attributes.title).toBeDefined();
    expect(attributes.description).toBeDefined();
    expect(attributes.category).toBeDefined();
    expect(attributes.images).toBeDefined();
    expect(attributes.regular_price).toBeDefined();
    expect(attributes.regular_price_cents).toBeDefined();
    expect(attributes.stock_quantity).toBeDefined();
    expect(attributes.status.values).toEqual(['active', 'out_of_stock', 'removed']);
    expect(attributes.status.defaultValue).toBe('active');
    expect(attributes.offer).toBeDefined();
    expect(attributes.version.defaultValue).toBe(1);
    expect(attributes.removed_at).toBeDefined();
  });
});
