const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const publicDir = path.join(__dirname, '../../public');
const mainScript = fs.readFileSync(path.join(publicDir, 'main.js'), 'utf8');

function jsonResponse(status, body) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function loadPage(fileName, pathName, options = {}) {
  const html = fs.readFileSync(path.join(publicDir, fileName), 'utf8');
  const dom = new JSDOM(html, {
    url: `http://localhost${pathName}`,
    runScripts: 'outside-only'
  });
  const calls = [];
  const fetchImpl = options.fetchImpl || (async () => jsonResponse(200, {}));

  dom.window.fetch = async (url, init) => {
    calls.push({ url, init });
    return fetchImpl(url, init);
  };

  if (options.beforeEval) options.beforeEval(dom.window);
  dom.window.eval(mainScript);

  if (dom.window.document.readyState !== 'complete') {
    await new Promise((resolve) => {
      dom.window.document.addEventListener('DOMContentLoaded', resolve, { once: true });
    });
  }
  await flush();

  return { window: dom.window, document: dom.window.document, calls };
}

function submitForm(window, form) {
  form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
}

describe('Frontend auth pages call the API', () => {
  test('sign up form posts to /api/auth/signup, stores the session and updates the header', async () => {
    const { window, document, calls } = await loadPage('signup.html', '/signup', {
      fetchImpl: async (url) => {
        if (url === '/api/cart') return jsonResponse(200, { items: [], item_count: 0, total: '0.00' });
        return jsonResponse(201, {
          token: 'token-123',
          user: { id: 'user-1', name: 'Ada Lovelace', email: 'ada@example.com', role: 'buyer' }
        });
      }
    });

    document.querySelector('[name="name"]').value = 'Ada Lovelace';
    document.querySelector('[name="email"]').value = 'ada@example.com';
    document.querySelector('[name="password"]').value = 'secret123';
    submitForm(window, document.getElementById('signup-form'));
    await flush();

    const signupCalls = calls.filter((call) => call.url === '/api/auth/signup');
    expect(signupCalls).toHaveLength(1);
    expect(signupCalls[0].init.method).toBe('POST');
    expect(signupCalls[0].init.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(signupCalls[0].init.body)).toEqual({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'secret123'
    });

    const mergedCartCall = calls.filter((call) => call.url === '/api/cart').pop();
    expect(mergedCartCall.init.headers.Authorization).toBe('Bearer token-123');
    expect(mergedCartCall.init.headers['X-Session-Id']).toEqual(expect.any(String));

    expect(window.localStorage.getItem('storefront_token')).toBe('token-123');
    expect(JSON.parse(window.localStorage.getItem('storefront_user')).name).toBe('Ada Lovelace');
    expect(document.getElementById('user-display').textContent).toBe('Signed in as Ada Lovelace');
    expect(document.getElementById('user-display').hidden).toBe(false);
    expect(document.querySelector('[data-auth="logout"]').hidden).toBe(false);
    expect(document.querySelector('[data-auth="signup"]').hidden).toBe(true);
    expect(document.querySelector('.form-success').textContent).toContain('Account created');
  });

  test('sign up form shows field-level errors returned by the API', async () => {
    const { window, document } = await loadPage('signup.html', '/signup', {
      fetchImpl: async () => jsonResponse(400, {
        message: 'Validation failed',
        errors: {
          name: 'Name must be at least 2 characters',
          email: 'Enter a valid email address',
          password: 'Password must be at least 6 characters'
        }
      })
    });

    document.querySelector('[name="name"]').value = 'A';
    document.querySelector('[name="email"]').value = 'bad';
    document.querySelector('[name="password"]').value = '123';
    submitForm(window, document.getElementById('signup-form'));
    await flush();

    const nameError = document.querySelector('.field-error[data-error-for="name"]');
    const emailError = document.querySelector('.field-error[data-error-for="email"]');
    const passwordError = document.querySelector('.field-error[data-error-for="password"]');

    expect(nameError.hidden).toBe(false);
    expect(nameError.textContent).toBe('Name must be at least 2 characters');
    expect(emailError.textContent).toBe('Enter a valid email address');
    expect(passwordError.textContent).toBe('Password must be at least 6 characters');
    expect(document.querySelector('[name="email"]').getAttribute('aria-invalid')).toBe('true');
    expect(window.localStorage.getItem('storefront_token')).toBeNull();
  });

  test('login form posts to /api/auth/login and updates the header on success', async () => {
    const { window, document, calls } = await loadPage('login.html', '/login', {
      fetchImpl: async (url) => {
        if (url === '/api/cart') return jsonResponse(200, { items: [], item_count: 0, total: '0.00' });
        return jsonResponse(200, {
          token: 'token-456',
          user: { id: 'user-1', name: 'Ada Lovelace', email: 'ada@example.com', role: 'buyer' }
        });
      }
    });

    document.querySelector('[name="email"]').value = 'ada@example.com';
    document.querySelector('[name="password"]').value = 'secret123';
    submitForm(window, document.getElementById('login-form'));
    await flush();

    const loginCalls = calls.filter((call) => call.url === '/api/auth/login');
    expect(loginCalls).toHaveLength(1);
    expect(loginCalls[0].init.method).toBe('POST');
    const mergedCartCall = calls.filter((call) => call.url === '/api/cart').pop();
    expect(mergedCartCall.init.headers.Authorization).toBe('Bearer token-456');
    expect(window.localStorage.getItem('storefront_token')).toBe('token-456');
    expect(document.getElementById('user-display').textContent).toBe('Signed in as Ada Lovelace');
    expect(document.querySelector('.form-success').textContent).toContain('Signed in as Ada Lovelace');
  });

  test('login failure shows the generic server error and stores no token', async () => {
    const { window, document } = await loadPage('login.html', '/login', {
      fetchImpl: async () => jsonResponse(401, { message: 'Invalid email or password' })
    });

    document.querySelector('[name="email"]').value = 'ada@example.com';
    document.querySelector('[name="password"]').value = 'wrong';
    submitForm(window, document.getElementById('login-form'));
    await flush();

    const formError = document.querySelector('.form-error');
    expect(formError.hidden).toBe(false);
    expect(formError.textContent).toBe('Invalid email or password');
    expect(window.localStorage.getItem('storefront_token')).toBeNull();
  });

  test('login throttling response (429) is shown to the user', async () => {
    const { window, document } = await loadPage('login.html', '/login', {
      fetchImpl: async () => jsonResponse(429, {
        message: 'Too many failed login attempts. Please try again later.'
      })
    });

    document.querySelector('[name="email"]').value = 'ada@example.com';
    document.querySelector('[name="password"]').value = 'secret123';
    submitForm(window, document.getElementById('login-form'));
    await flush();

    expect(document.querySelector('.form-error').textContent)
      .toBe('Too many failed login attempts. Please try again later.');
    expect(window.localStorage.getItem('storefront_token')).toBeNull();
  });

  test('logout page calls POST /api/auth/logout with the token then clears the session', async () => {
    const { window, document, calls } = await loadPage('logout.html', '/logout', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'token-789');
        win.localStorage.setItem('storefront_user', JSON.stringify({
          id: 'user-1', name: 'Ada Lovelace', email: 'ada@example.com', role: 'buyer'
        }));
      },
      fetchImpl: async () => jsonResponse(200, { message: 'Session ended' })
    });
    await flush();

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('/api/auth/logout');
    expect(calls[0].init.method).toBe('POST');
    expect(calls[0].init.headers.Authorization).toBe('Bearer token-789');

    expect(window.localStorage.getItem('storefront_token')).toBeNull();
    expect(window.localStorage.getItem('storefront_user')).toBeNull();
    expect(document.getElementById('logout-status').textContent).toBe('You have been logged out.');
    expect(document.querySelector('[data-auth="signup"]').hidden).toBe(false);
    expect(document.querySelector('[data-auth="login"]').hidden).toBe(false);
    expect(document.querySelector('[data-auth="logout"]').hidden).toBe(true);
    expect(document.getElementById('user-display').hidden).toBe(true);
  });

  test('header shows signed-in state from stored session on any page', async () => {
    const { window, document } = await loadPage('index.html', '/', {
      beforeEval(win) {
        win.localStorage.setItem('storefront_token', 'token-789');
        win.localStorage.setItem('storefront_user', JSON.stringify({
          id: 'user-1', name: 'Ada Lovelace', email: 'ada@example.com', role: 'buyer'
        }));
      }
    });

    expect(document.getElementById('user-display').textContent).toBe('Signed in as Ada Lovelace');
    expect(document.querySelector('[data-auth="logout"]').hidden).toBe(false);
    expect(document.querySelector('[data-auth="signup"]').hidden).toBe(true);
    expect(window.localStorage.getItem('storefront_token')).toBe('token-789');
  });
});
