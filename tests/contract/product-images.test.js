const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');
const { signupUser, productBody } = require('../helpers/auth');

describe('Product image upload validation (US4 contract)', () => {
  let app;
  let seller;

  beforeEach(async () => {
    ({ app } = createTestApp());
    seller = await signupUser(app, { role: 'seller' });
  });

  function createWithImages(images) {
    return request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({ images }));
  }

  test('accepts http/https URLs and uploaded PNG/JPEG/WebP/GIF data URLs', async () => {
    const tinyPng = 'data:image/png;base64,iVBORw0KGgo=';
    const res = await createWithImages([
      'https://example.com/photo.jpg',
      'http://example.com/photo.png',
      tinyPng,
      'data:image/jpeg;base64,/9j/4AAQ',
      'data:image/webp;base64,UklGRg==',
      'data:image/gif;base64,R0lGODlh'
    ]);

    expect(res.status).toBe(201);
    expect(res.body.images).toHaveLength(6);
  });

  test('rejects non-image data URLs and unsupported types', async () => {
    const svg = await createWithImages(['data:image/svg+xml;base64,PHN2Zz4=']);
    expect(svg.status).toBe(400);
    expect(svg.body.errors.images).toContain('valid image');

    const pdf = await createWithImages(['data:application/pdf;base64,JVBERi0=']);
    expect(pdf.status).toBe(400);
    expect(pdf.body.errors.images).toEqual(expect.any(String));

    const badUrl = await createWithImages(['not-a-url']);
    expect(badUrl.status).toBe(400);
    expect(badUrl.body.errors.images).toEqual(expect.any(String));
  });

  test('rejects images larger than 2 MB', async () => {
    const oversize = 'data:image/png;base64,' + 'A'.repeat(2_900_000);
    const res = await createWithImages([oversize]);
    expect(res.status).toBe(400);
    expect(res.body.errors.images).toBe('Each image must be 2 MB or smaller');
  });

  test('requires at least one image', async () => {
    const empty = await createWithImages([]);
    expect(empty.status).toBe(400);
    expect(empty.body.errors.images).toBe('At least one image is required');
  });
});
