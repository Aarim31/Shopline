const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');

describe('Storefront pages', () => {
  const { app } = createTestApp();

  test.each([
    ['/', 'data-page="home"'],
    ['/signup', 'id="signup-form"'],
    ['/login', 'id="login-form"'],
    ['/logout', 'id="logout-status"'],
    ['/products/test-id', 'data-page="product"'],
    ['/cart', 'data-page="cart"'],
    ['/seller', 'data-page="seller"'],
    ['/seller/edit/new', 'data-page="seller-edit"'],
    ['/seller/edit/test-id', 'data-page="seller-edit"']
  ])('%s renders a page with header links and loads main.js', async (path, marker) => {
    const res = await request(app).get(path);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain(marker);
    expect(res.text).toContain('href="/"');
    expect(res.text).toContain('href="/cart"');
    expect(res.text).toContain('id="cart-count"');
    expect(res.text).toContain('data-auth="seller"');
    expect(res.text).toContain('href="/signup"');
    expect(res.text).toContain('href="/login"');
    expect(res.text).toContain('href="/logout"');
    expect(res.text).toContain('id="user-display"');
    expect(res.text).toContain('src="/main.js"');
    expect(res.text).toContain('href="/hover_effects.css"');
  });

  test('serves the shared script, stylesheet and hover effects stylesheet', async () => {
    const script = await request(app).get('/main.js');
    const styles = await request(app).get('/style.css');
    const hover = await request(app).get('/hover_effects.css');

    expect(script.status).toBe(200);
    expect(styles.status).toBe(200);
    expect(hover.status).toBe(200);
    expect(hover.headers['content-type']).toMatch(/text\/css/);
    expect(hover.text).toContain('radial-gradient');
  });
});
