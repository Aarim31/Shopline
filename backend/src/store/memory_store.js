const crypto = require('crypto');

function createMemoryStore({ now = Date.now } = {}) {
  const users = [];
  const products = [];
  const carts = [];

  const store = {
    now,
    iso: () => new Date(now()).toISOString(),
    newId: () => crypto.randomUUID(),
    users,
    products,
    carts,
    User: {
      async findOne({ where }) {
        return users.find((user) => user.email === where.email) || null;
      },
      async create(data) {
        const user = Object.assign({
          id: store.newId(),
          role: 'buyer',
          email_verified: false,
          created_at: store.iso(),
          updated_at: store.iso()
        }, data);
        users.push(user);
        return user;
      }
    }
  };

  return store;
}

module.exports = { createMemoryStore };
