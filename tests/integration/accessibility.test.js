const { jsonResponse, flush, loadPage, waitFor } = require('../helpers/dom');
const { runAxe, summarizeViolations } = require('../helpers/axe');

const EMPTY_CART = { id: 'cart-1', user_id: null, session_id: 'guest-1', items: [], subtotal: '0.00', total: '0.00', item_count: 0 };
const SELLER = { id: 'seller-1', name: 'Sally Seller', email: 'sally@example.com', role: 'seller' };

const PRODUCT_SUMMARY = {
  id: 'prod-1',
  title: 'Sale Headphones',
  category: 'Electronics',
  image: 'https://example.com/headphones.jpg',
  regular_price: '100.00',
  price: '80.00',
  sale_price: '80.00',
  has_offer: true,
  savings_percentage: 20,
  offer_ends_at: new Date(Date.now() + 3600 * 1000).toISOString(),
  stock_quantity: 4,
  status: 'active'
};

const PRODUCT_DETAIL = Object.assign({}, PRODUCT_SUMMARY, {
  seller_id: 'seller-1',
  description: 'Noise cancelling headphones for testing',
  images: ['https://example.com/headphones.jpg'],
  offer: {
    active: true,
    sale_price: '80.00',
    discount_percentage: null,
    start_time: new Date(Date.now() - 3600 * 1000).toISOString(),
    end_time: PRODUCT_SUMMARY.offer_ends_at
  },
  version: 1,
  removed_at: null,
  restorable_until: null
});

const CART_ITEM = {
  product_id: 'prod-1',
  product_title: 'Sale Headphones',
  product_image: 'https://example.com/headphones.jpg',
  quantity: 2,
  unit_price: '80.00',
  regular_price: '100.00',
  sale_price: '80.00',
  line_total: '160.00',
  has_offer: true,
  savings_percentage: 20,
  stock_quantity: 4,
  available: true,
  status: 'active',
  price_changed: false,
  previous_unit_price: '80.00',
  message: null
};

async function auditPage(file, path, options = {}) {
  const page = await loadPage(file, path, Object.assign({
    fetchImpl: async (url) => {
      if (url === '/api/cart') return jsonResponse(200, EMPTY_CART);
      if (url === '/api/products?on_sale=true&page_size=100') {
        return jsonResponse(200, { items: [PRODUCT_SUMMARY], total: 1, page: 1, page_size: 100 });
      }
      if (url.startsWith('/api/products?')) {
        return jsonResponse(200, { items: [PRODUCT_SUMMARY], total: 1, page: 1, page_size: 100 });
      }
      return jsonResponse(404, { message: 'Not found' });
    }
  }, options));

  try {
    const results = await runAxe(page.window);
    expect({ page: path, violations: summarizeViolations(results) }).toEqual({ page: path, violations: [] });
    expect(results.violations).toHaveLength(0);
    expect(results.passes.length).toBeGreaterThan(0);
  } finally {
    page.close();
  }
}

describe('WCAG 2.1 AA accessibility audit with axe-core (T079)', () => {
  test.each([
    ['signup.html', '/signup'],
    ['login.html', '/login'],
    ['logout.html', '/logout'],
    ['seller.html', '/seller']
  ])('%s has no axe violations', async (file, path) => {
    await auditPage(file, path);
  });

  test('home page with product cards and offers has no axe violations', async () => {
    await auditPage('index.html', '/', {
      waitFor: (doc) => Boolean(doc.querySelector('[data-add-to-cart]'))
    });
  });

  test('product detail page has no axe violations', async () => {
    await auditPage('product.html', '/products/prod-1', {
      waitFor: (doc) => Boolean(doc.querySelector('[data-add-to-cart]')),
      fetchImpl: async (url) => {
        if (url === '/api/products/prod-1') return jsonResponse(200, PRODUCT_DETAIL);
        if (url === '/api/cart') return jsonResponse(200, EMPTY_CART);
        return jsonResponse(404, { message: 'Not found' });
      }
    });
  });

  test('populated cart page has no axe violations', async () => {
    await auditPage('cart.html', '/cart', {
      waitFor: (doc) => doc.querySelectorAll('.cart-item').length === 1,
      fetchImpl: async (url) => {
        if (url === '/api/cart') {
          return jsonResponse(200, {
            id: 'cart-1', user_id: null, session_id: 'guest-1',
            items: [CART_ITEM], subtotal: '200.00', total: '160.00', item_count: 2
          });
        }
        return jsonResponse(404, { message: 'Not found' });
      }
    });
  });

  test('seller dashboard with products has no axe violations', async () => {
    await auditPage('seller.html', '/seller', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'seller-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
      },
      waitFor: (doc) => doc.querySelectorAll('.seller-product').length === 1,
      fetchImpl: async (url) => {
        if (url === '/api/products/mine') return jsonResponse(200, { items: [PRODUCT_DETAIL] });
        if (url === '/api/cart') return jsonResponse(200, EMPTY_CART);
        return jsonResponse(404, { message: 'Not found' });
      }
    });
  });

  test('add product form has no axe violations', async () => {
    await auditPage('seller_edit.html', '/seller/edit/new', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'seller-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
      },
      waitFor: (doc) => doc.getElementById('seller-edit-section').hidden === false
    });
  });

  test('edit product form pre-filled has no axe violations', async () => {
    await auditPage('seller_edit.html', '/seller/edit/prod-1', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'seller-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
      },
      waitFor: (doc) => doc.getElementById('product-title').value === 'Sale Headphones',
      fetchImpl: async (url) => {
        if (url === '/api/products/mine/prod-1') return jsonResponse(200, PRODUCT_DETAIL);
        if (url === '/api/cart') return jsonResponse(200, EMPTY_CART);
        return jsonResponse(404, { message: 'Not found' });
      }
    });
  });
});
