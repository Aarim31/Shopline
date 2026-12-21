const { jsonResponse, flush, loadPage } = require('../helpers/dom');

const SELLER = { id: 'seller-1', name: 'Sally Seller', email: 'sally@example.com', role: 'seller' };
const BUYER = { id: 'buyer-1', name: 'Bob Buyer', email: 'bob@example.com', role: 'buyer' };

function product(overrides = {}) {
  return Object.assign({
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
    status: 'active',
    seller_id: 'seller-1',
    description: 'A sturdy mug',
    images: ['https://example.com/mug.jpg'],
    offer: null,
    version: 1,
    removed_at: null,
    restorable_until: null
  }, overrides);
}

function emptyCart() {
  return { id: 'cart-1', items: [], subtotal: '0.00', total: '0.00', item_count: 0 };
}

async function settle() {
  await flush();
  await flush();
  await flush();
}

describe('Seller dashboard frontend (US4-US6)', () => {
  let openPages = [];

  afterEach(() => {
    openPages.forEach((close) => close());
    openPages = [];
  });

  async function open(file, path, options = {}) {
    const page = await loadPage(file, path, Object.assign({
      fetchImpl: async (url) => {
        if (url === '/api/cart') return jsonResponse(200, emptyCart());
        return jsonResponse(404, { message: 'Not found' });
      }
    }, options));
    openPages.push(page.close);
    return page;
  }

  test('a visitor sees access denied and no seller products request is made', async () => {
    const { document, calls } = await open('seller.html', '/seller');

    expect(document.getElementById('seller-denied').hidden).toBe(false);
    expect(document.getElementById('seller-denied-message').textContent)
      .toContain('log in with a seller account');
    expect(document.getElementById('seller-products-section').hidden).toBe(true);
    expect(calls.some((call) => call.url === '/api/products/mine')).toBe(false);
    expect(document.querySelector('[data-auth="seller"]').hidden).toBe(true);
  });

  test('a signed-in buyer sees access denied for the seller dashboard', async () => {
    const { document, calls } = await open('seller.html', '/seller', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'buyer-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(BUYER));
      }
    });

    expect(document.getElementById('seller-denied').hidden).toBe(false);
    expect(document.getElementById('seller-denied-message').textContent)
      .toContain('registered as a buyer');
    expect(document.getElementById('seller-products-section').hidden).toBe(true);
    expect(calls.some((call) => call.url === '/api/products/mine')).toBe(false);
    expect(document.querySelector('[data-auth="seller"]').hidden).toBe(true);
  });

  test('a signed-in seller sees their products with edit/remove controls and seller nav link', async () => {
    const active = product();
    const removed = product({
      id: 'prod-2',
      title: 'Old Lamp',
      status: 'removed',
      removed_at: '2026-12-01T12:00:00.000Z',
      restorable_until: '2026-12-31T12:00:00.000Z'
    });
    const { document, calls } = await open('seller.html', '/seller', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'seller-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
      },
      fetchImpl: async (url, init) => {
        if (url === '/api/products/mine') {
          return jsonResponse(200, { items: [active, removed] });
        }
        if (url === '/api/cart') return jsonResponse(200, emptyCart());
        return jsonResponse(404, { message: 'Not found' });
      }
    });

    await settle();

    expect(document.getElementById('seller-denied').hidden).toBe(true);
    expect(document.getElementById('seller-products-section').hidden).toBe(false);
    expect(document.querySelector('[data-auth="seller"]').hidden).toBe(false);
    const mineCall = calls.find((call) => call.url === '/api/products/mine');
    expect(mineCall.init.headers.Authorization).toBe('Bearer seller-token');

    const cards = document.querySelectorAll('.seller-product');
    expect(cards).toHaveLength(2);

    const activeCard = cards[0];
    expect(activeCard.querySelector('.product-title, h3').textContent).toBe('Plain Mug');
    expect(activeCard.querySelector('.status-badge').textContent).toBe('Active');
    expect(activeCard.querySelector('[data-edit-product="prod-1"]').getAttribute('href'))
      .toBe('/seller/edit/prod-1');
    expect(activeCard.querySelector('[data-remove-product="prod-1"]')).not.toBeNull();
    expect(activeCard.querySelector('[data-restore-product]')).toBeNull();

    const removedCard = cards[1];
    expect(removedCard.classList.contains('removed')).toBe(true);
    expect(removedCard.querySelector('.status-badge').textContent).toBe('Removed');
    expect(removedCard.querySelector('.restore-note').textContent).toContain('Restorable until');
    expect(removedCard.querySelector('[data-edit-product]')).toBeNull();
    expect(removedCard.querySelector('[data-remove-product]')).toBeNull();
    expect(removedCard.querySelector('[data-restore-product="prod-2"]')).not.toBeNull();
  });

  test('removing a product asks for confirmation and does nothing when cancelled', async () => {
    let confirmCalls = 0;
    const item = product();
    const { document, calls } = await open('seller.html', '/seller', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'seller-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
        win.confirm = () => {
          confirmCalls += 1;
          return false;
        };
      },
      fetchImpl: async (url) => {
        if (url === '/api/products/mine') return jsonResponse(200, { items: [item] });
        if (url === '/api/cart') return jsonResponse(200, emptyCart());
        return jsonResponse(404, { message: 'Not found' });
      }
    });
    await settle();

    document.querySelector('[data-remove-product="prod-1"]').click();
    await settle();

    expect(confirmCalls).toBe(1);
    expect(calls.some((call) => call.init.method === 'DELETE')).toBe(false);
    expect(document.querySelectorAll('.seller-product')).toHaveLength(1);
  });

  test('confirming removal sends DELETE with confirm true and refreshes the list', async () => {
    let removed = false;
    const { document, calls } = await open('seller.html', '/seller', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'seller-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
        win.confirm = () => true;
      },
      fetchImpl: async (url, init) => {
        if (url === '/api/products/mine') {
          return jsonResponse(200, {
            items: [removed
              ? product({ status: 'removed', removed_at: '2026-12-21T12:00:00.000Z' })
              : product()]
          });
        }
        if (url === '/api/products/prod-1' && init.method === 'DELETE') {
          removed = true;
          return jsonResponse(200, product({
            status: 'removed',
            removed_at: '2026-12-21T12:00:00.000Z',
            version: 2
          }));
        }
        if (url === '/api/cart') return jsonResponse(200, emptyCart());
        return jsonResponse(404, { message: 'Not found' });
      }
    });
    await settle();

    document.querySelector('[data-remove-product="prod-1"]').click();
    await settle();

    const deleteCall = calls.find((call) => call.init.method === 'DELETE');
    expect(deleteCall).toBeDefined();
    expect(deleteCall.url).toBe('/api/products/prod-1');
    expect(JSON.parse(deleteCall.init.body)).toEqual({ confirm: true });

    const mineCalls = calls.filter((call) => call.url === '/api/products/mine');
    expect(mineCalls.length).toBeGreaterThanOrEqual(2);
    const card = document.querySelector('.seller-product');
    expect(card.classList.contains('removed')).toBe(true);
    expect(card.querySelector('[data-restore-product="prod-1"]')).not.toBeNull();
    expect(document.querySelector('.toast').textContent).toBe('Product removed.');
  });

  test('restoring a removed product posts to the restore endpoint and refreshes the list', async () => {
    let restored = false;
    const { document, calls } = await open('seller.html', '/seller', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'seller-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
      },
      fetchImpl: async (url, init) => {
        if (url === '/api/products/mine') {
          return jsonResponse(200, {
            items: [restored
              ? product()
              : product({ status: 'removed', removed_at: '2026-12-20T12:00:00.000Z' })]
          });
        }
        if (url === '/api/products/prod-1/restore' && init.method === 'POST') {
          restored = true;
          return jsonResponse(200, product({ version: 3 }));
        }
        if (url === '/api/cart') return jsonResponse(200, emptyCart());
        return jsonResponse(404, { message: 'Not found' });
      }
    });
    await settle();

    const restoreButton = document.querySelector('[data-restore-product="prod-1"]');
    expect(restoreButton).not.toBeNull();
    restoreButton.click();
    await settle();

    const restoreCall = calls.find((call) => call.url === '/api/products/prod-1/restore');
    expect(restoreCall).toBeDefined();
    expect(restoreCall.init.method).toBe('POST');
    expect(restoreCall.init.headers.Authorization).toBe('Bearer seller-token');

    const card = document.querySelector('.seller-product');
    expect(card.classList.contains('removed')).toBe(false);
    expect(card.querySelector('.status-badge').textContent).toBe('Active');
    expect(card.querySelector('[data-remove-product="prod-1"]')).not.toBeNull();
    expect(document.querySelector('.toast').textContent).toBe('Product restored.');
  });
});
