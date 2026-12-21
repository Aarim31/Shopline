const User = require('../../backend/src/models/user');

describe('User model', () => {
  test('defines the account fields required for sign-up and login', () => {
    const attributes = User.rawAttributes;

    expect(attributes.name).toBeDefined();
    expect(attributes.email).toBeDefined();
    expect(attributes.email.unique).toBe(true);
    expect(attributes.password_hash).toBeDefined();
    expect(attributes.role).toBeDefined();
    expect(attributes.role.defaultValue).toBe('buyer');
    expect(attributes.role.values).toEqual(['buyer', 'seller']);
  });
});
