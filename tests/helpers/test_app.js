const { createApp } = require('../../backend/src/app');
const { createUserService } = require('../../backend/src/services/user_service');
const { createLoginThrottle } = require('../../backend/src/middleware/login_throttle');
const { createMemoryStore } = require('../../backend/src/store/memory_store');

function createFakeUserModel() {
  const users = [];
  let counter = 0;

  return {
    users,
    async findOne({ where }) {
      return users.find((user) => user.email === where.email) || null;
    },
    async create(data) {
      counter += 1;
      const user = Object.assign({ id: `user-${counter}` }, data);
      users.push(user);
      return user;
    }
  };
}

function createTestApp(options = {}) {
  process.env.JWT_SECRET = 'test-secret';
  const User = options.User || createFakeUserModel();
  const userService = createUserService({
    User,
    saltRounds: 4,
    jwtSecret: 'test-secret'
  });
  const now = options.now || (() => Date.now());
  const loginThrottle = createLoginThrottle({ now });
  const store = options.store || createMemoryStore({ now });
  const app = createApp({ store, userService, loginThrottle });
  return { app, User, loginThrottle, store };
}

module.exports = { createFakeUserModel, createTestApp };
