const { jsonResponse, flush, loadPage } = require('../helpers/dom');

const SUMMARY = {
  id: 'prod-1',
  title: 'Plain Mug',
  category: 'Kitchen',
  image: 'https://example.com/mug.jpg',
  regular_price: '20.00',
  price: '20.00',
  sale_price: null,
  has_offer: false,
  savings_percentage: null,
  offer_ends_at: null,
  stock_quantity: 5,
  status: 'active'
};

function cartItem(overrides = {}) {
  return Object.assign({
    product_id: 'prod-1',
    product_title: 'Plain Mug',
    product_image: 'https://example.com/mug.jpg',
    quantity: 1,
    unit_price: '20.00',
    regular_price: '20.00',
    sale_price: null,
    line_total: '20.00',
    has_offer: false,
    savings_percentage: null,
    stock_quantity: 5,
    available: true,
    status: 'active',
    price_changed: false,
    previous_unit_price: '20.00',
    message: null
  }, overrides);
}

function emptyCart() {
  return {
    id: 'cart-1',
    user_id: null,
    session_id: 'guest-1',
    items: [],
    subtotal: '0.00',
    total: '0.00',
    item_count: 0
  };
}

async function clickAndFlush(element) {
  element.click();
  await flush();
  await flush();
}

describe('Cart frontend behaviour (US3 frontend)', () => {
  let openPages = [];

  afterEach(() => {
    openPages.forEach((close) => close());
    openPages = [];
  });

  async function open(fileName, pathName, options) {
    const page = await loadPage(fileName, pathName, options);
    openPages.push(page.close);
    return page;
  }

  test('Add to Cart posts to the API, updates the header count immediately and shows confirmation', async () => {
    let currentCart = emptyCart();
    const { document, calls } = await open('index.html', '/', {
      waitFor: (doc) => Boolean(doc.querySelector('[data-add-to-cart]')),
      fetchImpl: async (url, init) => {
        if (url.startsWith('/api/products?on_sale=true')) {
          return jsonResponse(200, { items: [], total: 0, page: 1, page_size: 100 });
        }
        if (url.startsWith('/api/products')) {
          return jsonResponse(200, { items: [SUMMARY], total: 1, page: 1, page_size: 100 });
        }
        if (url === '/api/cart' && (!init || !init.method || init.method === 'GET')) {
          return jsonResponse(200, currentCart);
        }
        if (url === '/api/cart/items' && init.method === 'POST') {
          currentCart = {
            id: 'cart-1', user_id: null, session_id: 'guest-1',
            items: [cartItem()],
            subtotal: '20.00', total: '20.00', item_count: 1
          };
          return jsonResponse(200, currentCart);
        }
        return jsonResponse(404, { message: 'Not found' });
      }
    });

    const button = document.querySelector('[data-add-to-cart="prod-1"]');
    expect(button.disabled).toBe(false);
    expect(document.getElementById('cart-count').textContent).toBe('0');

    await clickAndFlush(button);

    const postCall = calls.find((call) => call.url === '/api/cart/items' && call.init.method === 'POST');
    expect(postCall).toBeDefined();
    expect(JSON.parse(postCall.init.body)).toEqual({ product_id: 'prod-1', quantity: 1 });
    expect(postCall.init.headers['X-Session-Id']).toEqual(expect.any(String));

    expect(document.getElementById('cart-count').textContent).toBe('1');
    expect(document.querySelector('.toast').textContent).toBe('Added to cart.');
    expect(document.querySelector('.toast').hidden).toBe(false);
    expect(button.disabled).toBe(false);
  });

  test('Add to Cart from the product detail page works and shows API errors', async () => {
    const detail = Object.assign({}, SUMMARY, {
      seller_id: 'seller-1',
      description: 'A sturdy mug',
      images: ['https://example.com/mug.jpg'],
      offer: null,
      version: 1
    });
    const { document, calls } = await open('product.html', '/products/prod-1', {
      waitFor: (doc) => Boolean(doc.querySelector('[data-add-to-cart]')),
      fetchImpl: async (url, init) => {
        if (url === '/api/products/prod-1') return jsonResponse(200, detail);
        if (url === '/api/cart') return jsonResponse(200, emptyCart());
        if (url === '/api/cart/items' && init.method === 'POST') {
          return jsonResponse(400, {
            message: 'Validation failed',
            errors: { quantity: 'This product is out of stock' }
          });
        }
        return jsonResponse(404, { message: 'Not found' });
      }
    });

    await clickAndFlush(document.querySelector('[data-add-to-cart="prod-1"]'));

    expect(calls.some((call) => call.url === '/api/cart/items')).toBe(true);
    expect(document.querySelector('.toast').textContent).toBe('This product is out of stock');
    expect(document.querySelector('.toast').className).toContain('error');
    expect(document.getElementById('cart-count').textContent).toBe('0');
  });

  test('signing in sends the token and guest session id so the guest cart is merged and the count updates', async () => {
    const { window, document, calls } = await open('login.html', '/login', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_session_id', 'guest-abc');
      },
      fetchImpl: async (url, init) => {
        if (url === '/api/auth/login') {
          return jsonResponse(200, {
            token: 'token-1',
            user: { id: 'user-1', name: 'Ada Lovelace', email: 'ada@example.com', role: 'buyer' }
          });
        }
        if (url === '/api/cart') {
          const hasToken = init.headers.Authorization === 'Bearer token-1';
          return jsonResponse(200, {
            id: 'cart-1', user_id: hasToken ? 'user-1' : null, session_id: null,
            items: hasToken ? [cartItem(), cartItem({ product_id: 'prod-2' })] : [],
            subtotal: hasToken ? '40.00' : '0.00',
            total: hasToken ? '40.00' : '0.00',
            item_count: hasToken ? 2 : 0
          });
        }
        return jsonResponse(404, { message: 'Not found' });
      }
    });

    document.querySelector('[name="email"]').value = 'ada@example.com';
    document.querySelector('[name="password"]').value = 'secret123';
    document.getElementById('login-form').dispatchEvent(
      new window.Event('submit', { bubbles: true, cancelable: true })
    );
    await flush();
    await flush();

    const mergedCall = calls.filter((call) => call.url === '/api/cart').pop();
    expect(mergedCall.init.headers.Authorization).toBe('Bearer token-1');
    expect(mergedCall.init.headers['X-Session-Id']).toBe('guest-abc');
    expect(document.getElementById('cart-count').textContent).toBe('2');
  });

  test('cart page renders line totals, current prices, price change notes and unavailable items', async () => {
    const cart = {
      id: 'cart-1', user_id: null, session_id: 'guest-1',
      items: [
        cartItem({
          product_id: 'prod-1',
          product_title: 'Price Changed Lamp',
          quantity: 2,
          unit_price: '100.00',
          regular_price: '100.00',
          line_total: '200.00',
          price_changed: true,
          previous_unit_price: '80.00',
          stock_quantity: 4
        }),
        cartItem({
          product_id: 'prod-old',
          product_title: 'Old Camera',
          quantity: 1,
          unit_price: '0.00',
          regular_price: null,
          line_total: '0.00',
          available: false,
          status: 'removed',
          stock_quantity: 0,
          price_changed: false,
          previous_unit_price: '50.00',
          message: 'No longer available'
        })
      ],
      subtotal: '200.00',
      total: '200.00',
      item_count: 3
    };
    const { document } = await open('cart.html', '/cart', {
      fetchImpl: async () => jsonResponse(200, cart)
    });

    const items = document.querySelectorAll('.cart-item');
    expect(items).toHaveLength(2);
    expect(document.getElementById('cart-count').textContent).toBe('3');
    expect(document.getElementById('cart-content').hidden).toBe(false);
    expect(document.getElementById('cart-empty').hidden).toBe(true);
    expect(document.getElementById('cart-subtotal').textContent).toBe('$200.00');
    expect(document.getElementById('cart-total').textContent).toBe('$200.00');

    const active = document.querySelector('.cart-item[data-product-id="prod-1"]');
    expect(active.querySelector('.price-change').textContent)
      .toBe('Price changed from $80.00 to $100.00');
    expect(active.querySelector('.line-total').textContent).toBe('Line total: $200.00');
    expect(active.querySelector('[data-quantity-input="prod-1"]').value).toBe('2');
    expect(active.querySelector('[data-quantity-input="prod-1"]').max).toBe('4');

    const removed = document.querySelector('.cart-item[data-product-id="prod-old"]');
    expect(removed.classList.contains('unavailable')).toBe(true);
    expect(removed.querySelector('.unavailable-message').textContent).toBe('No longer available');
    expect(removed.querySelector('[data-quantity-input]')).toBeNull();
  });

  test('updating quantity calls PUT and re-renders totals and header count', async () => {
    let cart = {
      id: 'cart-1', user_id: null, session_id: 'guest-1',
      items: [cartItem()],
      subtotal: '20.00', total: '20.00', item_count: 1
    };
    const { document, calls } = await open('cart.html', '/cart', {
      fetchImpl: async (url, init) => {
        if (url === '/api/cart' && (!init.method || init.method === 'GET')) return jsonResponse(200, cart);
        if (url === '/api/cart/items/prod-1' && init.method === 'PUT') {
          cart = {
            id: 'cart-1', user_id: null, session_id: 'guest-1',
            items: [cartItem({ quantity: 3, line_total: '60.00' })],
            subtotal: '60.00', total: '60.00', item_count: 3
          };
          return jsonResponse(200, cart);
        }
        return jsonResponse(404, { message: 'Not found' });
      }
    });

    const input = document.querySelector('[data-quantity-input="prod-1"]');
    input.value = '3';
    await clickAndFlush(document.querySelector('[data-update-cart="prod-1"]'));

    const putCall = calls.find((call) => call.init.method === 'PUT');
    expect(putCall.url).toBe('/api/cart/items/prod-1');
    expect(JSON.parse(putCall.init.body)).toEqual({ quantity: '3' });
    expect(document.querySelector('[data-quantity-input="prod-1"]').value).toBe('3');
    expect(document.querySelector('.line-total').textContent).toBe('Line total: $60.00');
    expect(document.getElementById('cart-total').textContent).toBe('$60.00');
    expect(document.getElementById('cart-count').textContent).toBe('3');
    expect(document.querySelector('.toast').textContent).toBe('Cart updated.');
  });

  test('update errors from the server are shown to the user', async () => {
    const cart = {
      id: 'cart-1', user_id: null, session_id: 'guest-1',
      items: [cartItem({ stock_quantity: 2 })],
      subtotal: '20.00', total: '20.00', item_count: 1
    };
    const { document } = await open('cart.html', '/cart', {
      fetchImpl: async (url, init) => {
        if (url === '/api/cart' && (!init.method || init.method === 'GET')) return jsonResponse(200, cart);
        if (url === '/api/cart/items/prod-1' && init.method === 'PUT') {
          return jsonResponse(400, {
            message: 'Validation failed',
            errors: { quantity: 'Only 2 available in stock' }
          });
        }
        return jsonResponse(404, { message: 'Not found' });
      }
    });

    document.querySelector('[data-quantity-input="prod-1"]').value = '5';
    await clickAndFlush(document.querySelector('[data-update-cart="prod-1"]'));

    const status = document.getElementById('cart-status');
    expect(status.textContent).toBe('Only 2 available in stock');
    expect(status.className).toContain('error');
    expect(document.getElementById('cart-total').textContent).toBe('$20.00');
  });

  test('removing an item calls DELETE and shows the empty state when the cart becomes empty', async () => {
    const { document, calls } = await open('cart.html', '/cart', {
      fetchImpl: async (url, init) => {
        if (url === '/api/cart' && (!init.method || init.method === 'GET')) {
          return jsonResponse(200, {
            id: 'cart-1', user_id: null, session_id: 'guest-1',
            items: [cartItem()],
            subtotal: '20.00', total: '20.00', item_count: 1
          });
        }
        if (url === '/api/cart/items/prod-1' && init.method === 'DELETE') {
          return jsonResponse(200, emptyCart());
        }
        return jsonResponse(404, { message: 'Not found' });
      }
    });

    await clickAndFlush(document.querySelector('[data-remove-cart="prod-1"]'));

    expect(calls.some((call) => call.init.method === 'DELETE' && call.url === '/api/cart/items/prod-1')).toBe(true);
    expect(document.getElementById('cart-empty').hidden).toBe(false);
    expect(document.getElementById('cart-content').hidden).toBe(true);
    expect(document.getElementById('cart-count').textContent).toBe('0');
  });

  test('empty cart shows a link back to products', async () => {
    const { document } = await open('cart.html', '/cart', {
      fetchImpl: async () => jsonResponse(200, emptyCart())
    });

    expect(document.getElementById('cart-empty').hidden).toBe(false);
    expect(document.getElementById('cart-content').hidden).toBe(true);
    expect(document.getElementById('cart-empty').textContent).toContain('Your cart is empty');
  });

  test('header cart count loads from the API on non-cart pages', async () => {
    const { document } = await open('signup.html', '/signup', {
      fetchImpl: async (url) => {
        if (url === '/api/cart') {
          return jsonResponse(200, {
            id: 'cart-1', user_id: null, session_id: 'guest-1',
            items: [cartItem()], subtotal: '20.00', total: '20.00', item_count: 1
          });
        }
        return jsonResponse(404, { message: 'Not found' });
      }
    });

    expect(document.getElementById('cart-count').textContent).toBe('1');
    expect(document.getElementById('cart-count').getAttribute('aria-label')).toBe('1 items in cart');
  });
});
