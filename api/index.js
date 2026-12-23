// Vercel serverless entry point. Runs the same Express app as backend/src/index.js
// so page routes (/login, /cart, /seller, /products/:id) and the /api/* endpoints
// work on the deployed site instead of being served as plain static files.
const { createApp } = require('../backend/src/app');
const { createMemoryStore } = require('../backend/src/store/memory_store');
const { seedStore } = require('../backend/src/store/seed_products');

const store = createMemoryStore();
const app = createApp({ store });

// Seed the demo catalog once per function instance; requests wait until it settles.
const ready = seedStore(store).catch((err) => {
  console.error('Failed to seed demo catalog:', err);
});

function handler(req, res) {
  return ready.then(() => app(req, res));
}

module.exports = handler;
