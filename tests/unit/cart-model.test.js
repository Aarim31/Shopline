const Cart = require('../../backend/src/models/cart');

describe('Cart model', () => {
  test('supports user carts, guest session carts and an items array', () => {
    const attributes = Cart.rawAttributes;

    expect(attributes.id.primaryKey).toBe(true);
    expect(attributes.user_id.allowNull).toBe(true);
    expect(attributes.session_id.allowNull).toBe(true);
    expect(attributes.session_id.type).toBeDefined();
    expect(attributes.items).toBeDefined();
    expect(attributes.items.defaultValue).toEqual([]);
    expect(attributes.created_at).toBeDefined();
    expect(attributes.updated_at).toBeDefined();
  });
});
