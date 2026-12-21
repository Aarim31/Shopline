const { jsonResponse, flush, waitFor, loadPage } = require('../helpers/dom');

const SELLER = { id: 'seller-1', name: 'Sally Seller', email: 'sally@example.com', role: 'seller' };
const BUYER = { id: 'buyer-1', name: 'Bob Buyer', email: 'bob@example.com', role: 'buyer' };

const EXISTING_PRODUCT = {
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
};

function emptyCart() {
  return { id: 'cart-1', items: [], subtotal: '0.00', total: '0.00', item_count: 0 };
}

async function settle() {
  await flush();
  await flush();
  await flush();
}

function submit(window, form) {
  form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
}

describe('Seller add/edit product frontend (US4-US5)', () => {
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

  test('a visitor to the add product page sees access denied', async () => {
    const { document, calls } = await open('seller_edit.html', '/seller/edit/new');

    expect(document.getElementById('seller-denied').hidden).toBe(false);
    expect(document.getElementById('seller-edit-section').hidden).toBe(true);
    expect(calls.some((call) => call.url === '/api/products/mine')).toBe(false);
  });

  test('a signed-in buyer sees access denied on the edit page and the form is hidden', async () => {
    const { document } = await open('seller_edit.html', '/seller/edit/prod-1', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'buyer-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(BUYER));
      }
    });

    expect(document.getElementById('seller-denied').hidden).toBe(false);
    expect(document.getElementById('seller-denied-message').textContent)
      .toContain('Seller access is required');
    expect(document.getElementById('seller-edit-section').hidden).toBe(true);
  });

  test('seller adds a product with an offer and an image URL', async () => {
    const start = new Date(Date.now() - 3600 * 1000);
    const end = new Date(Date.now() + 24 * 3600 * 1000);
    function localValue(date) {
      const pad = (n) => String(n).padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
        `T${pad(date.getHours())}:${pad(date.getMinutes())}`;
    }

    const { window, document, calls } = await open('seller_edit.html', '/seller/edit/new', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'seller-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
      },
      fetchImpl: async (url, init) => {
        if (url === '/api/products' && init.method === 'POST') {
          return jsonResponse(201, Object.assign({}, EXISTING_PRODUCT, {
            id: 'prod-new',
            title: 'Sale Headphones',
            version: 1
          }));
        }
        if (url === '/api/cart') return jsonResponse(200, emptyCart());
        return jsonResponse(404, { message: 'Not found' });
      }
    });
    await settle();

    expect(document.getElementById('seller-denied').hidden).toBe(true);
    expect(document.getElementById('seller-edit-section').hidden).toBe(false);
    expect(document.getElementById('product-form-heading').textContent).toBe('Add Product');

    document.getElementById('product-title').value = 'Sale Headphones';
    document.getElementById('product-description').value = 'Noise cancelling headphones';
    document.getElementById('product-category').value = 'Electronics';
    document.getElementById('product-price').value = '100.00';
    document.getElementById('product-stock').value = '7';
    document.getElementById('image-url').value = 'https://example.com/front.jpg';
    document.getElementById('offer-sale-price').value = '80.00';
    document.getElementById('offer-start').value = localValue(start);
    document.getElementById('offer-end').value = localValue(end);

    submit(window, document.getElementById('product-form'));
    await settle();

    const postCall = calls.find((call) => call.url === '/api/products' && call.init.method === 'POST');
    expect(postCall).toBeDefined();
    expect(postCall.init.headers.Authorization).toBe('Bearer seller-token');
    expect(postCall.init.headers['Content-Type']).toBe('application/json');
    const payload = JSON.parse(postCall.init.body);
    expect(payload).toMatchObject({
      title: 'Sale Headphones',
      description: 'Noise cancelling headphones',
      category: 'Electronics',
      price: '100.00',
      stock_quantity: '7',
      images: ['https://example.com/front.jpg']
    });
    expect(payload.offer.sale_price).toBe('80.00');
    expect(payload.offer.start_time).toBe(new Date(localValue(start)).toISOString());
    expect(payload.offer.end_time).toBe(new Date(localValue(end)).toISOString());
    expect(payload.version).toBeUndefined();

    expect(document.querySelector('#product-form .form-success').textContent).toBe('Product added.');
    expect(document.querySelector('#product-form .form-success').hidden).toBe(false);
    expect(document.querySelector('.toast').textContent).toBe('Product added.');
    expect(document.getElementById('product-title').value).toBe('');
  });

  test('seller can use a percentage discount offer without a sale price', async () => {
    const start = new Date(Date.now() - 1000);
    const end = new Date(Date.now() + 3600 * 1000);
    function localValue(date) {
      const pad = (n) => String(n).padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
        `T${pad(date.getHours())}:${pad(date.getMinutes())}`;
    }
    const { window, document, calls } = await open('seller_edit.html', '/seller/edit/new', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'seller-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
      },
      fetchImpl: async (url, init) => {
        if (url === '/api/products' && init.method === 'POST') {
          return jsonResponse(201, Object.assign({}, EXISTING_PRODUCT, { id: 'prod-new' }));
        }
        if (url === '/api/cart') return jsonResponse(200, emptyCart());
        return jsonResponse(404, { message: 'Not found' });
      }
    });
    await settle();

    document.getElementById('product-title').value = 'Discount Lamp';
    document.getElementById('product-description').value = 'Warm light';
    document.getElementById('product-category').value = 'Lighting';
    document.getElementById('product-price').value = '40.00';
    document.getElementById('product-stock').value = '3';
    document.getElementById('image-url').value = 'https://example.com/lamp.jpg';
    document.getElementById('offer-discount').value = '25';
    document.getElementById('offer-start').value = localValue(start);
    document.getElementById('offer-end').value = localValue(end);

    submit(window, document.getElementById('product-form'));
    await settle();

    const postCall = calls.find((call) => call.url === '/api/products' && call.init.method === 'POST');
    const payload = JSON.parse(postCall.init.body);
    expect(payload.offer).toMatchObject({ discount_percentage: '25' });
    expect(payload.offer.sale_price).toBeUndefined();
  });

  test('validation errors from the API are shown next to the matching fields', async () => {
    const { window, document, calls } = await open('seller_edit.html', '/seller/edit/new', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'seller-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
      },
      fetchImpl: async (url, init) => {
        if (url === '/api/products' && init.method === 'POST') {
          return jsonResponse(400, {
            message: 'Validation failed',
            errors: {
              title: 'Title must be at least 2 characters',
              price: 'Enter a valid price with up to 2 decimals',
              stock_quantity: 'Stock quantity must be a whole number',
              images: 'At least one image is required',
              'offer.sale_price': 'Sale price must be lower than the regular price'
            }
          });
        }
        if (url === '/api/cart') return jsonResponse(200, emptyCart());
        return jsonResponse(404, { message: 'Not found' });
      }
    });
    await settle();

    document.getElementById('product-title').value = 'A';
    document.getElementById('product-price').value = '-5';
    document.getElementById('product-stock').value = 'many';
    document.getElementById('offer-sale-price').value = '100.00';
    submit(window, document.getElementById('product-form'));
    await settle();

    expect(calls.some((call) => call.url === '/api/products' && call.init.method === 'POST')).toBe(true);
    expect(document.querySelector('[data-error-for="title"]').textContent)
      .toBe('Title must be at least 2 characters');
    expect(document.querySelector('[data-error-for="title"]').hidden).toBe(false);
    expect(document.querySelector('[data-error-for="title"]').closest('.form-group')
      .querySelector('input').getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('[data-error-for="price"]').textContent)
      .toBe('Enter a valid price with up to 2 decimals');
    expect(document.querySelector('[data-error-for="stock_quantity"]').textContent)
      .toBe('Stock quantity must be a whole number');
    expect(document.querySelector('[data-error-for="images"]').textContent)
      .toBe('At least one image is required');
    expect(document.querySelector('[data-error-for="offer.sale_price"]').textContent)
      .toBe('Sale price must be lower than the regular price');
    expect(document.querySelector('#product-form .form-success').hidden).toBe(true);
  });

  test('valid image upload is converted to a data URL and included in the product payload', async () => {
    const { window, document, calls } = await open(
      'seller_edit.html',
      '/seller/edit/new',
      {
        beforeEval(win) {
          win.localStorage.setItem('storefront_token', 'seller-token');
          win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
        },
        fetchImpl: async (url, init) => {
          if (url === '/api/products' && init.method === 'POST') {
            return jsonResponse(201, Object.assign({}, EXISTING_PRODUCT, { id: 'prod-new' }));
          }
          if (url === '/api/cart') return jsonResponse(200, emptyCart());
          return jsonResponse(404, { message: 'Not found' });
        }
      }
    );
    await settle();

    const fileInput = document.getElementById('image-file');
    const file = new window.File([new Uint8Array([137, 80, 78, 71])], 'photo.png', { type: 'image/png' });
    Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
    fileInput.dispatchEvent(new window.Event('change', { bubbles: true }));

    await waitFor(() => document.getElementById('image-preview').hidden === false);
    expect(document.getElementById('image-file-status').textContent).toContain('photo.png');

    document.getElementById('product-title').value = 'Uploaded Photo Mug';
    document.getElementById('product-description').value = 'Has an uploaded image';
    document.getElementById('product-category').value = 'Kitchen';
    document.getElementById('product-price').value = '15.00';
    document.getElementById('product-stock').value = '2';
    submit(window, document.getElementById('product-form'));
    await settle();

    const postCall = calls.find((call) => call.url === '/api/products' && call.init.method === 'POST');
    const payload = JSON.parse(postCall.init.body);
    expect(payload.images).toHaveLength(1);
    expect(payload.images[0]).toMatch(/^data:image\/png;base64,/);
  });

  test('invalid file types and oversized images are rejected in the browser with a clear message', async () => {
    const { window, document, calls } = await open('seller_edit.html', '/seller/edit/new', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'seller-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
      }
    });
    await settle();

    const fileInput = document.getElementById('image-file');
    const textFile = new window.File(['hello'], 'notes.txt', { type: 'text/plain' });
    Object.defineProperty(fileInput, 'files', { value: [textFile], configurable: true });
    fileInput.dispatchEvent(new window.Event('change', { bubbles: true }));
    expect(document.getElementById('image-file-status').textContent)
      .toBe('Please choose a PNG, JPEG, WebP or GIF image.');
    expect(document.getElementById('image-file-status').className).toContain('error');
    expect(document.getElementById('image-preview').hidden).toBe(true);

    const bigFile = new window.File([new Uint8Array(2 * 1024 * 1024 + 1)], 'huge.png', { type: 'image/png' });
    Object.defineProperty(fileInput, 'files', { value: [bigFile], configurable: true });
    fileInput.dispatchEvent(new window.Event('change', { bubbles: true }));
    expect(document.getElementById('image-file-status').textContent)
      .toBe('Each image must be 2 MB or smaller');
    expect(calls.some((call) => call.url === '/api/products')).toBe(false);
  });

  test('edit page pre-fills the form from the owned product endpoint and PUT includes the version', async () => {
    const product = Object.assign({}, EXISTING_PRODUCT, {
      offer: {
        active: true,
        sale_price: '16.00',
        discount_percentage: null,
        start_time: '2026-12-20T10:00:00.000Z',
        end_time: '2026-12-25T10:00:00.000Z'
      },
      version: 4,
      has_offer: true,
      sale_price: '16.00',
      price: '16.00',
      savings_percentage: 20
    });
    const { window, document, calls } = await open('seller_edit.html', '/seller/edit/prod-1', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'seller-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
      },
      fetchImpl: async (url, init) => {
        if (url === '/api/products/mine/prod-1' && (!init || !init.method || init.method === 'GET')) {
          return jsonResponse(200, product);
        }
        if (url === '/api/products/prod-1' && init.method === 'PUT') {
          return jsonResponse(200, Object.assign({}, product, {
            title: 'Updated Mug',
            regular_price: '25.00',
            price: '20.00',
            version: 5
          }));
        }
        if (url === '/api/cart') return jsonResponse(200, emptyCart());
        return jsonResponse(404, { message: 'Not found' });
      }
    });
    await waitFor(() => document.getElementById('product-title').value === 'Plain Mug');
    await settle();

    expect(document.getElementById('product-form-heading').textContent).toBe('Edit Product');
    expect(document.getElementById('product-title').value).toBe('Plain Mug');
    expect(document.getElementById('product-description').value).toBe('A sturdy mug');
    expect(document.getElementById('product-category').value).toBe('Kitchen');
    expect(document.getElementById('product-price').value).toBe('20.00');
    expect(document.getElementById('product-stock').value).toBe('5');
    expect(document.getElementById('image-url').value).toBe('https://example.com/mug.jpg');
    expect(document.getElementById('image-preview').hidden).toBe(false);
    expect(document.getElementById('offer-sale-price').value).toBe('16.00');
    expect(document.getElementById('offer-start').value).not.toBe('');

    document.getElementById('product-title').value = 'Updated Mug';
    document.getElementById('product-price').value = '25.00';
    document.getElementById('offer-sale-price').value = '20.00';
    submit(window, document.getElementById('product-form'));
    await settle();

    const putCall = calls.find((call) => call.url === '/api/products/prod-1' && call.init.method === 'PUT');
    expect(putCall).toBeDefined();
    const payload = JSON.parse(putCall.init.body);
    expect(payload).toMatchObject({
      title: 'Updated Mug',
      price: '25.00',
      version: 4,
      images: ['https://example.com/mug.jpg']
    });
    expect(payload.offer).toMatchObject({ sale_price: '20.00' });
    expect(document.querySelector('#product-form .form-success').textContent).toBe('Product saved.');
  });

  test('clearing all offer fields on edit sends offer null to remove the offer', async () => {
    const product = Object.assign({}, EXISTING_PRODUCT, {
      offer: {
        active: true,
        sale_price: '16.00',
        discount_percentage: null,
        start_time: '2026-12-20T10:00:00.000Z',
        end_time: '2026-12-25T10:00:00.000Z'
      },
      version: 2
    });
    const { window, document, calls } = await open('seller_edit.html', '/seller/edit/prod-1', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'seller-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
      },
      fetchImpl: async (url, init) => {
        if (url === '/api/products/mine/prod-1' && (!init || !init.method)) return jsonResponse(200, product);
        if (url === '/api/products/prod-1' && init.method === 'PUT') {
          return jsonResponse(200, Object.assign({}, product, { offer: null, version: 3 }));
        }
        if (url === '/api/cart') return jsonResponse(200, emptyCart());
        return jsonResponse(404, { message: 'Not found' });
      }
    });
    await waitFor(() => document.getElementById('product-title').value === 'Plain Mug');
    await settle();

    document.getElementById('offer-sale-price').value = '';
    document.getElementById('offer-start').value = '';
    document.getElementById('offer-end').value = '';
    submit(window, document.getElementById('product-form'));
    await settle();

    const putCall = calls.find((call) => call.url === '/api/products/prod-1' && call.init.method === 'PUT');
    expect(JSON.parse(putCall.init.body).offer).toBeNull();
  });

  test('409 conflict warns the seller and loads the latest values for review before they retry', async () => {
    const product = Object.assign({}, EXISTING_PRODUCT, { version: 2 });
    const latest = Object.assign({}, EXISTING_PRODUCT, {
      title: 'Changed By Other Edit',
      regular_price: '30.00',
      price: '30.00',
      version: 3
    });
    const { window, document, calls } = await open('seller_edit.html', '/seller/edit/prod-1', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'seller-token');
        win.localStorage.setItem('storefront_user', JSON.stringify(SELLER));
      },
      fetchImpl: async (url, init) => {
        if (url === '/api/products/mine/prod-1' && (!init || !init.method)) return jsonResponse(200, product);
        if (url === '/api/products/prod-1' && init.method === 'PUT') {
          const payload = JSON.parse(init.body);
          if (payload.version === 2) {
            return jsonResponse(409, {
              message: 'This product was changed by another edit. Review the latest values before saving.',
              current: latest
            });
          }
          return jsonResponse(200, Object.assign({}, latest, {
            title: payload.title,
            regular_price: payload.price,
            version: payload.version + 1
          }));
        }
        if (url === '/api/cart') return jsonResponse(200, emptyCart());
        return jsonResponse(404, { message: 'Not found' });
      }
    });
    await waitFor(() => document.getElementById('product-title').value === 'Plain Mug');
    await settle();

    document.getElementById('product-title').value = 'My New Title';
    document.getElementById('product-price').value = '35.00';
    submit(window, document.getElementById('product-form'));
    await settle();

    const errorMessage = document.querySelector('#product-form .form-error');
    expect(errorMessage.hidden).toBe(false);
    expect(errorMessage.textContent).toContain('changed by another edit');
    expect(errorMessage.textContent).toContain('latest values have been loaded for review');
    expect(document.getElementById('product-title').value).toBe('Changed By Other Edit');
    expect(document.getElementById('product-price').value).toBe('30.00');
    expect(document.querySelector('#product-form .form-success').hidden).toBe(true);

    // Retrying after review submits the refreshed version and the seller's new values.
    document.getElementById('product-title').value = 'My New Title';
    document.getElementById('product-price').value = '35.00';
    submit(window, document.getElementById('product-form'));
    await settle();

    const putCalls = calls.filter((call) => call.url === '/api/products/prod-1' && call.init.method === 'PUT');
    expect(putCalls).toHaveLength(2);
    const retryPayload = JSON.parse(putCalls[1].init.body);
    expect(retryPayload.version).toBe(3);
    expect(retryPayload.title).toBe('My New Title');
    expect(document.querySelector('#product-form .form-success').textContent).toBe('Product saved.');
  });

  test('signing up with seller mode enabled sends role seller', async () => {
    const { window, document, calls } = await open('signup.html', '/signup', {
      fetchImpl: async (url) => {
        if (url === '/api/auth/signup') {
          return jsonResponse(201, {
            token: 'seller-token',
            user: { id: 'seller-2', name: 'Sally', email: 'sally@example.com', role: 'seller' }
          });
        }
        if (url === '/api/cart') return jsonResponse(200, emptyCart());
        return jsonResponse(404, { message: 'Not found' });
      }
    });

    expect(document.getElementById('signup-seller')).not.toBeNull();
    document.querySelector('[name="name"]').value = 'Sally';
    document.querySelector('[name="email"]').value = 'sally@example.com';
    document.querySelector('[name="password"]').value = 'secret123';
    document.getElementById('signup-seller').checked = true;
    submit(window, document.getElementById('signup-form'));
    await settle();

    const signupCall = calls.find((call) => call.url === '/api/auth/signup');
    expect(JSON.parse(signupCall.init.body)).toEqual({
      name: 'Sally',
      email: 'sally@example.com',
      password: 'secret123',
      role: 'seller'
    });
    expect(document.querySelector('[data-auth="seller"]').hidden).toBe(false);
  });
});
