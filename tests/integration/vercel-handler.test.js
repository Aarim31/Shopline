const request = require('supertest');
const handler = require('../../api/index');

// The deployed site runs on Vercel, where only this serverless entry point is
// reachable: every request is rewritten to /api. These tests exercise that
// exact handler so a regression in it would break the live site, not just
// `npm start`.
describe('Vercel serverless entry point (api/index.js)', () => {
  test('serves the home page with the Shopline branding', async () => {
    const res = await request(handler).get('/');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('data-page="home"');
    expect(res.text).toContain('Welcome to Shopline');
  });

  test.each([
    ['/signup', 'id="signup-form"'],
    ['/login', 'id="login-form"'],
    ['/logout', 'id="logout-status"'],
    ['/cart', 'data-page="cart"'],
    ['/seller', 'data-page="seller"'],
    ['/products/any-id', 'data-page="product"'],
    ['/seller/edit/any-id', 'data-page="seller-edit"']
  ])('serves the page route %s (404s when only static hosting is deployed)', async (path, marker) => {
    const res = await request(handler).get(path);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain(marker);
  });

  test('serves the seeded demo catalog over the API', async () => {
    const res = await request(handler).get('/api/products');

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(50);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.items[0]).toHaveProperty('id');
    expect(res.body.items[0]).toHaveProperty('price');
  });

  test('serves shared static assets', async () => {
    const script = await request(handler).get('/main.js');
    const styles = await request(handler).get('/style.css');
    const hover = await request(handler).get('/hover_effects.css');

    expect(script.status).toBe(200);
    expect(styles.status).toBe(200);
    expect(hover.status).toBe(200);
    expect(hover.headers['content-type']).toMatch(/text\/css/);
  });

  test('answers the health check used by the deployment', async () => {
    const res = await request(handler).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
