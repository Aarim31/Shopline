const { jsonResponse, loadPage } = require('../helpers/dom');

const NOW_MS = Date.now();
const ACTIVE_ENDS = new Date(NOW_MS + 48 * 60 * 60 * 1000).toISOString();

const SALE_SUMMARY = {
  id: 'prod-sale',
  title: 'Sale Headphones',
  category: 'Electronics',
  image: 'https://example.com/headphones.jpg',
  regular_price: '100.00',
  price: '80.00',
  sale_price: '80.00',
  has_offer: true,
  savings_percentage: 20,
  offer_ends_at: ACTIVE_ENDS,
  stock_quantity: 7,
  status: 'active'
};

const REGULAR_SUMMARY = {
  id: 'prod-mug',
  title: 'Plain Mug',
  category: 'Kitchen',
  image: 'https://example.com/mug.jpg',
  regular_price: '25.00',
  price: '25.00',
  sale_price: null,
  has_offer: false,
  savings_percentage: null,
  offer_ends_at: null,
  stock_quantity: 4,
  status: 'active'
};

const OUT_OF_STOCK_SUMMARY = {
  id: 'prod-empty',
  title: 'Empty Pan',
  category: 'Kitchen',
  image: 'https://example.com/pan.jpg',
  regular_price: '40.00',
  price: '40.00',
  sale_price: null,
  has_offer: false,
  savings_percentage: null,
  offer_ends_at: null,
  stock_quantity: 0,
  status: 'out_of_stock'
};

function homeFetch({ allItems = [SALE_SUMMARY, REGULAR_SUMMARY, OUT_OF_STOCK_SUMMARY], offerItems = [SALE_SUMMARY] } = {}) {
  return async (url) => {
    if (url.includes('on_sale=true')) {
      return jsonResponse(200, { items: offerItems, total: offerItems.length, page: 1, page_size: 100 });
    }
    if (url.includes('q=lamp')) {
      return jsonResponse(200, { items: [REGULAR_SUMMARY], total: 1, page: 1, page_size: 100 });
    }
    return jsonResponse(200, { items: allItems, total: allItems.length, page: 1, page_size: 100 });
  };
}

function submit(window, form) {
  form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
}

describe('Storefront product browsing pages (US2 frontend)', () => {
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

  test('home page shows the Sales & Special Offers section with sale badge, struck original price, discounted price and savings', async () => {
    const { document } = await open('index.html', '/', { fetchImpl: homeFetch() });

    const offersSection = document.getElementById('offers-section');
    expect(offersSection.hidden).toBe(false);
    expect(offersSection.querySelector('h2').textContent).toBe('Sales & Special Offers');

    const offerCard = document.querySelector('#offers-list .product-card');
    expect(offerCard.querySelector('.sale-badge').textContent).toBe('Sale');
    expect(offerCard.querySelector('.savings-badge').textContent).toBe('Save 20%');
    expect(offerCard.querySelector('.original-price s').textContent).toBe('$100.00');
    expect(offerCard.querySelector('.sale-price').textContent).toBe('$80.00');

    const time = offerCard.querySelector('.offer-ends time');
    expect(time.getAttribute('datetime')).toBe(ACTIVE_ENDS);
    expect(offerCard.querySelector('.countdown').textContent).toMatch(/\d+d|\d+h/);

    const productLink = offerCard.querySelector('.product-link');
    expect(productLink.getAttribute('href')).toBe('/products/prod-sale');
    expect(offerCard.querySelector('img').getAttribute('alt')).toBe('');
  });

  test('general product list shows regular prices, out-of-stock status and disables Add to Cart when out of stock', async () => {
    const { document } = await open('index.html', '/', { fetchImpl: homeFetch() });

    const cards = Array.from(document.querySelectorAll('#products-list .product-card'));
    expect(cards).toHaveLength(3);

    const regularCard = cards.find((card) => card.dataset.productId === 'prod-mug');
    expect(regularCard.querySelector('.current-price').textContent).toBe('$25.00');
    expect(regularCard.querySelector('.sale-badge')).toBeNull();
    expect(regularCard.querySelector('.add-to-cart').disabled).toBe(false);

    const emptyCard = cards.find((card) => card.dataset.productId === 'prod-empty');
    expect(emptyCard.querySelector('.stock-status').textContent).toBe('Out of stock');
    expect(emptyCard.querySelector('.add-to-cart').disabled).toBe(true);
  });

  test('offers section is hidden when there are no active offers', async () => {
    const { document } = await open('index.html', '/', {
      fetchImpl: homeFetch({ allItems: [REGULAR_SUMMARY], offerItems: [] })
    });

    expect(document.getElementById('offers-section').hidden).toBe(true);
    expect(document.querySelectorAll('#products-list .product-card')).toHaveLength(1);
    expect(document.getElementById('products-status').textContent).toBe('');
  });

  test('empty catalog shows a designed empty state', async () => {
    const { document } = await open('index.html', '/', {
      fetchImpl: homeFetch({ allItems: [], offerItems: [] })
    });

    expect(document.getElementById('products-status').textContent).toBe('No products found.');
  });

  test('search form queries the API with keyword and repopulates categories from the catalog', async () => {
    const { window, document, calls } = await open('index.html', '/', { fetchImpl: homeFetch() });

    const categoryOptions = Array.from(document.querySelectorAll('#category-select option')).map((o) => o.value);
    expect(categoryOptions).toEqual(['', 'Electronics', 'Kitchen']);

    const searchInput = document.getElementById('search-input');
    searchInput.value = 'lamp';
    submit(window, document.getElementById('product-filters'));
    await new Promise((resolve) => setTimeout(resolve, 0));

    const listCall = calls.filter((call) => !call.url.includes('on_sale=true')).pop();
    expect(listCall.url).toContain('q=lamp');
    expect(document.querySelectorAll('#products-list .product-card')).toHaveLength(1);
    expect(document.querySelector('#products-list .product-title').textContent).toBe('Plain Mug');
  });

  test('home page shows an error state when products cannot be loaded', async () => {
    const { document } = await open('index.html', '/', {
      fetchImpl: async () => jsonResponse(500, { message: 'boom' })
    });

    expect(document.getElementById('products-status').textContent)
      .toBe('Could not load products. Please try again.');
  });

  test('product detail page shows images, description, offer pricing and Add to Cart', async () => {
    const detail = {
      id: 'prod-sale',
      seller_id: 'seller-1',
      title: 'Sale Headphones',
      description: 'Noise cancelling headphones for travel.',
      category: 'Electronics',
      images: ['https://example.com/front.jpg', 'https://example.com/side.jpg'],
      regular_price: '100.00',
      price: '80.00',
      sale_price: '80.00',
      has_offer: true,
      savings_percentage: 20,
      offer_ends_at: ACTIVE_ENDS,
      offer: {
        active: true,
        sale_price: '80.00',
        discount_percentage: null,
        start_time: new Date(NOW_MS - 3600 * 1000).toISOString(),
        end_time: ACTIVE_ENDS
      },
      stock_quantity: 7,
      status: 'active',
      version: 1
    };
    const { document } = await open('product.html', '/products/prod-sale', {
      fetchImpl: async () => jsonResponse(200, detail)
    });

    expect(document.getElementById('product-status').textContent).toBe('');
    expect(document.querySelector('#product-detail h1').textContent).toBe('Sale Headphones');
    expect(document.querySelector('.product-description').textContent)
      .toBe('Noise cancelling headphones for travel.');
    expect(document.querySelector('.product-category').textContent).toBe('Electronics');

    const images = Array.from(document.querySelectorAll('.product-gallery img'));
    expect(images).toHaveLength(2);
    expect(images[0].getAttribute('alt')).toBe('Sale Headphones');
    expect(images[1].getAttribute('alt')).toBe('Sale Headphones image 2');

    expect(document.querySelector('.sale-badge').textContent).toBe('Sale');
    expect(document.querySelector('.original-price s').textContent).toBe('$100.00');
    expect(document.querySelector('.sale-price').textContent).toBe('$80.00');
    expect(document.querySelector('.offer-ends time').getAttribute('datetime')).toBe(ACTIVE_ENDS);
    expect(document.querySelector('.countdown').textContent).toMatch(/\d+d|\d+h/);
    expect(document.querySelector('.stock-status').textContent).toBe('In stock: 7 available');
    expect(document.querySelector('.add-to-cart').disabled).toBe(false);
  });

  test('product detail page shows Out of stock and disables Add to Cart when stock is zero', async () => {
    const detail = {
      id: 'prod-empty',
      title: 'Empty Pan',
      description: 'Currently unavailable.',
      category: 'Kitchen',
      images: ['https://example.com/pan.jpg'],
      regular_price: '40.00',
      price: '40.00',
      sale_price: null,
      has_offer: false,
      savings_percentage: null,
      offer_ends_at: null,
      offer: null,
      stock_quantity: 0,
      status: 'out_of_stock',
      version: 1
    };
    const { document } = await open('product.html', '/products/prod-empty', {
      fetchImpl: async () => jsonResponse(200, detail)
    });

    expect(document.querySelector('.stock-status').textContent).toBe('Out of stock');
    expect(document.querySelector('.add-to-cart').disabled).toBe(true);
    expect(document.querySelector('.sale-badge')).toBeNull();
  });

  test('product detail page shows a not-found state', async () => {
    const { document } = await open('product.html', '/products/missing', {
      fetchImpl: async () => jsonResponse(404, { message: 'Product not found' })
    });

    expect(document.getElementById('product-status').textContent).toBe('Product not found.');
    expect(document.getElementById('product-detail').children).toHaveLength(0);
  });
});
