require('dotenv').config();

const { createApp } = require('./app');
const { createMemoryStore } = require('./store/memory_store');
const { seedStore, DEMO_SELLER } = require('./store/seed_products');

async function main() {
  const store = createMemoryStore();
  const seeded = await seedStore(store);
  const app = createApp({ store });
  const PORT = process.env.PORT || 4000;

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`Seeded ${seeded.total} products (seller: ${DEMO_SELLER.email})`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
