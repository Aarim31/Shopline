function seedProduct(store, overrides = {}) {
  const timestamp = store.iso();
  const product = Object.assign({
    id: store.newId(),
    seller_id: 'seller-1',
    title: 'Test Product',
    description: 'A helpful product description',
    category: 'Electronics',
    images: ['https://example.com/product.jpg'],
    regular_price_cents: 10000,
    stock_quantity: 5,
    status: 'active',
    offer: null,
    version: 1,
    removed_at: null,
    created_at: timestamp,
    updated_at: timestamp
  }, overrides);
  store.products.push(product);
  return product;
}

function offerWindow(nowMs, overrides = {}) {
  return Object.assign({
    sale_price_cents: 8000,
    discount_percentage: null,
    start_time: new Date(nowMs - 60 * 60 * 1000).toISOString(),
    end_time: new Date(nowMs + 24 * 60 * 60 * 1000).toISOString()
  }, overrides);
}

module.exports = { seedProduct, offerWindow };
