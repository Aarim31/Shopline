const request = require('supertest');
const { createTestApp } = require('../helpers/test_app');
const { signupUser, productBody } = require('../helpers/auth');

describe('POST /api/products (US4 contract)', () => {
  const NOW = Date.UTC(2026, 11, 21, 12, 0, 0);

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret';
  });

  test('a seller can create a product and it appears in the public listing', async () => {
    const { app } = createTestApp({ now: () => NOW });
    const seller = await signupUser(app, { role: 'seller', email: 'seller@example.com', name: 'Seller One' });

    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({
        title: 'Sale Headphones',
        description: 'Noise cancelling headphones',
        category: 'Electronics',
        price: '100.00',
        stock_quantity: 7,
        images: ['https://example.com/front.jpg', 'https://example.com/side.jpg'],
        offer: {
          sale_price: '80.00',
          start_time: new Date(NOW - 3600 * 1000).toISOString(),
          end_time: new Date(NOW + 24 * 3600 * 1000).toISOString()
        }
      }));

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      seller_id: seller.user.id,
      title: 'Sale Headphones',
      description: 'Noise cancelling headphones',
      category: 'Electronics',
      images: ['https://example.com/front.jpg', 'https://example.com/side.jpg'],
      regular_price: '100.00',
      price: '80.00',
      sale_price: '80.00',
      has_offer: true,
      savings_percentage: 20,
      stock_quantity: 7,
      status: 'active',
      version: 1
    });
    expect(created.body.offer).toMatchObject({
      active: true,
      sale_price: '80.00',
      discount_percentage: null
    });

    const listing = await request(app).get('/api/products');
    expect(listing.status).toBe(200);
    expect(listing.body.items.map((item) => item.id)).toContain(created.body.id);

    const detail = await request(app).get(`/api/products/${created.body.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.title).toBe('Sale Headphones');
  });

  test('creates products without an offer and with percentage discounts', async () => {
    const { app } = createTestApp({ now: () => NOW });
    const seller = await signupUser(app, { role: 'seller' });

    const noOffer = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody());
    expect(noOffer.status).toBe(201);
    expect(noOffer.body).toMatchObject({ offer: null, has_offer: false, price: '25.00' });

    const discount = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({
        title: 'Discount Lamp',
        price: '40.00',
        offer: {
          discount_percentage: 25,
          start_time: new Date(NOW - 3600 * 1000).toISOString(),
          end_time: new Date(NOW + 3600 * 1000).toISOString()
        }
      }));
    expect(discount.status).toBe(201);
    expect(discount.body).toMatchObject({
      regular_price: '40.00',
      price: '30.00',
      sale_price: '30.00',
      has_offer: true,
      savings_percentage: 25
    });
    expect(discount.body.offer).toMatchObject({ discount_percentage: '25', sale_price: null });
  });

  test('only sellers can create products (FR-005)', async () => {
    const { app } = createTestApp();
    const buyer = await signupUser(app, { role: 'buyer', email: 'buyer@example.com' });

    const noToken = await request(app).post('/api/products').send(productBody());
    expect(noToken.status).toBe(401);

    const asBuyer = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${buyer.token}`)
      .send(productBody());
    expect(asBuyer.status).toBe(403);

    const badToken = await request(app)
      .post('/api/products')
      .set('Authorization', 'Bearer invalid')
      .send(productBody());
    expect(badToken.status).toBe(401);
  });

  test('validates required fields with field-level 400 errors (FR-010)', async () => {
    const { app } = createTestApp();
    const seller = await signupUser(app, { role: 'seller' });

    const empty = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send({});
    expect(empty.status).toBe(400);
    expect(empty.body.message).toBe('Validation failed');
    expect(empty.body.errors).toEqual({
      title: 'Title is required',
      description: 'Description is required',
      category: 'Category is required',
      price: 'Price is required',
      stock_quantity: 'Stock quantity is required',
      images: 'At least one image is required'
    });

    const invalid = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({
        title: 'A',
        price: '-5',
        stock_quantity: 'many',
        images: ['ftp://example.com/file.jpg']
      }));
    expect(invalid.status).toBe(400);
    expect(invalid.body.errors.title).toContain('at least 2');
    expect(invalid.body.errors.price).toEqual(expect.stringContaining('valid price'));
    expect(invalid.body.errors.stock_quantity).toContain('whole number');
    expect(invalid.body.errors.images).toContain('valid image');

    const zeroPrice = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({ price: '0' }));
    expect(zeroPrice.status).toBe(400);
    expect(zeroPrice.body.errors.price).toBe('Price must be greater than 0');

    const negativeStock = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({ stock_quantity: -1 }));
    expect(negativeStock.status).toBe(400);
    expect(negativeStock.body.errors.stock_quantity).toContain('0 or greater');

    const tooPrecise = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({ price: '12.345' }));
    expect(tooPrecise.status).toBe(400);
    expect(tooPrecise.body.errors.price).toEqual(expect.any(String));
  });

  test('rejects invalid offers (FR-017)', async () => {
    const { app } = createTestApp({ now: () => NOW });
    const seller = await signupUser(app, { role: 'seller' });
    const window = {
      start_time: new Date(NOW - 3600 * 1000).toISOString(),
      end_time: new Date(NOW + 3600 * 1000).toISOString()
    };

    const notLower = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({ price: '50.00', offer: { sale_price: '50.00', ...window } }));
    expect(notLower.status).toBe(400);
    expect(notLower.body.errors['offer.sale_price']).toBe('Sale price must be lower than the regular price');

    const negativeSale = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({ price: '50.00', offer: { sale_price: '-1.00', ...window } }));
    expect(negativeSale.status).toBe(400);
    expect(negativeSale.body.errors['offer.sale_price']).toEqual(expect.stringContaining('valid sale price'));

    const badDiscount = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({ price: '50.00', offer: { discount_percentage: 100, ...window } }));
    expect(badDiscount.status).toBe(400);
    expect(badDiscount.body.errors['offer.discount_percentage']).toEqual(expect.any(String));

    const both = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({ price: '50.00', offer: { sale_price: '40.00', discount_percentage: 20, ...window } }));
    expect(both.status).toBe(400);
    expect(both.body.errors['offer.sale_price']).toContain('either');

    const badWindow = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({
        price: '50.00',
        offer: {
          sale_price: '40.00',
          start_time: new Date(NOW + 3600 * 1000).toISOString(),
          end_time: new Date(NOW).toISOString()
        }
      }));
    expect(badWindow.status).toBe(400);
    expect(badWindow.body.errors['offer.end_time']).toBe('Offer end time must be after the start time');

    const missingWindow = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({ price: '50.00', offer: { sale_price: '40.00' } }));
    expect(missingWindow.status).toBe(400);
    expect(missingWindow.body.errors['offer.start_time']).toEqual(expect.any(String));
    expect(missingWindow.body.errors['offer.end_time']).toEqual(expect.any(String));
  });

  test('accepts flat offer fields as well as a nested offer object', async () => {
    const { app } = createTestApp({ now: () => NOW });
    const seller = await signupUser(app, { role: 'seller' });
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${seller.token}`)
      .send(productBody({
        price: '100.00',
        sale_price: '70.00',
        start_time: new Date(NOW - 1000).toISOString(),
        end_time: new Date(NOW + 3600 * 1000).toISOString()
      }));

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ has_offer: true, sale_price: '70.00', savings_percentage: 30 });
  });
});
