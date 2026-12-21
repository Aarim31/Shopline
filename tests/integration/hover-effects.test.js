const { jsonResponse, flush, loadPage, waitFor } = require('../helpers/dom');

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

const EMPTY_CART = {
  id: 'cart-1',
  user_id: null,
  session_id: 'guest-1',
  items: [],
  subtotal: '0.00',
  total: '0.00',
  item_count: 0
};

function pointerEvent(window, type, props = {}) {
  const event = new window.MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: props.clientX || 0,
    clientY: props.clientY || 0
  });
  Object.defineProperty(event, 'pointerType', { value: props.pointerType || 'mouse' });
  return event;
}

describe('Hover spotlight behaviour (US7)', () => {
  let openPages = [];

  afterEach(() => {
    openPages.forEach((close) => close());
    openPages = [];
  });

  async function openHome(options = {}) {
    const page = await loadPage('index.html', '/', Object.assign({
      waitFor: (doc) => Boolean(doc.querySelector('[data-add-to-cart]')),
      fetchImpl: async (url) => {
        if (url.startsWith('/api/products?on_sale=true')) {
          return jsonResponse(200, { items: [], total: 0, page: 1, page_size: 100 });
        }
        if (url.startsWith('/api/products')) {
          return jsonResponse(200, { items: [SUMMARY], total: 1, page: 1, page_size: 100 });
        }
        if (url === '/api/cart') return jsonResponse(200, EMPTY_CART);
        return jsonResponse(404, { message: 'Not found' });
      }
    }, options));
    openPages.push(page.close);
    return page;
  }

  function mockRect(element, left, top, width, height) {
    element.getBoundingClientRect = () => ({
      left, top, width, height, right: left + width, bottom: top + height
    });
  }

  test('pointer movement updates the spotlight coordinates relative to the control under the pointer', async () => {
    const { window, document } = await openHome();
    const addButton = document.querySelector('[data-add-to-cart="prod-1"]');
    mockRect(addButton, 100, 200, 120, 40);

    addButton.dispatchEvent(pointerEvent(window, 'pointermove', { clientX: 130, clientY: 215 }));

    expect(addButton.style.getPropertyValue('--spot-x')).toBe('30px');
    expect(addButton.style.getPropertyValue('--spot-y')).toBe('15px');

    // Coordinates clamp to the element bounds instead of leaking outside the control.
    addButton.dispatchEvent(pointerEvent(window, 'pointermove', { clientX: 500, clientY: 100 }));
    expect(addButton.style.getPropertyValue('--spot-x')).toBe('120px');
    expect(addButton.style.getPropertyValue('--spot-y')).toBe('0px');
  });

  test('moving over a nested child still targets the closest interactive control', async () => {
    const { window, document } = await openHome();
    const card = document.querySelector('.product-card');
    const cardLink = card.querySelector('.product-link');
    mockRect(card, 10, 20, 200, 300);
    mockRect(cardLink, 20, 30, 180, 150);

    const title = cardLink.querySelector('.product-title');
    title.dispatchEvent(pointerEvent(window, 'pointermove', { clientX: 50, clientY: 70 }));

    // Closest interactive element is the link inside the card.
    expect(cardLink.style.getPropertyValue('--spot-x')).toBe('30px');
    expect(cardLink.style.getPropertyValue('--spot-y')).toBe('40px');
    expect(card.style.getPropertyValue('--spot-x')).toBe('');

    card.dispatchEvent(pointerEvent(window, 'pointermove', { clientX: 60, clientY: 200 }));
    expect(card.style.getPropertyValue('--spot-x')).toBe('50px');
    expect(card.style.getPropertyValue('--spot-y')).toBe('180px');
  });

  test('links, secondary buttons and offer banners all receive spotlight coordinates', async () => {
    const { window, document } = await openHome();
    const brand = document.querySelector('.brand');
    mockRect(brand, 0, 0, 100, 30);
    brand.dispatchEvent(pointerEvent(window, 'pointermove', { clientX: 25, clientY: 12 }));
    expect(brand.style.getPropertyValue('--spot-x')).toBe('25px');
    expect(brand.style.getPropertyValue('--spot-y')).toBe('12px');

    const offers = document.getElementById('offers-section');
    offers.hidden = false;
    mockRect(offers, 5, 5, 400, 200);
    offers.dispatchEvent(pointerEvent(window, 'pointermove', { clientX: 105, clientY: 55 }));
    expect(offers.style.getPropertyValue('--spot-x')).toBe('100px');
    expect(offers.style.getPropertyValue('--spot-y')).toBe('50px');

    const cartLink = document.querySelector('.cart-link');
    mockRect(cartLink, 80, 10, 90, 30);
    const count = document.getElementById('cart-count');
    count.dispatchEvent(pointerEvent(window, 'pointermove', { clientX: 100, clientY: 20 }));
    expect(cartLink.style.getPropertyValue('--spot-x')).toBe('20px');
    expect(cartLink.style.getPropertyValue('--spot-y')).toBe('10px');
  });

  test('disabled controls ignore pointer movement and presses (T070)', async () => {
    const soldOut = Object.assign({}, SUMMARY, {
      id: 'prod-2',
      title: 'Sold Out Pan',
      stock_quantity: 0,
      status: 'out_of_stock'
    });
    const { window, document } = await openHome({
      waitFor: (doc) => doc.querySelectorAll('[data-add-to-cart]').length === 2,
      fetchImpl: async (url) => {
        if (url.startsWith('/api/products?on_sale=true')) {
          return jsonResponse(200, { items: [], total: 0, page: 1, page_size: 100 });
        }
        if (url.startsWith('/api/products')) {
          return jsonResponse(200, { items: [SUMMARY, soldOut], total: 2, page: 1, page_size: 100 });
        }
        if (url === '/api/cart') return jsonResponse(200, EMPTY_CART);
        return jsonResponse(404, { message: 'Not found' });
      }
    });

    const disabledButton = document.querySelector('[data-add-to-cart="prod-2"]');
    expect(disabledButton.disabled).toBe(true);
    mockRect(disabledButton, 0, 0, 100, 30);

    disabledButton.dispatchEvent(pointerEvent(window, 'pointermove', { clientX: 30, clientY: 10 }));
    expect(disabledButton.style.getPropertyValue('--spot-x')).toBe('');
    expect(disabledButton.style.getPropertyValue('--spot-y')).toBe('');

    disabledButton.dispatchEvent(pointerEvent(window, 'pointerdown', {
      clientX: 30, clientY: 10, pointerType: 'touch'
    }));
    expect(disabledButton.classList.contains('is-pressed')).toBe(false);
  });

  test('touch press adds a brief press highlight and releases it on pointerup or pointercancel (T065)', async () => {
    const { window, document } = await openHome();
    const button = document.querySelector('[data-add-to-cart="prod-1"]');
    mockRect(button, 0, 0, 120, 40);

    button.dispatchEvent(pointerEvent(window, 'pointerdown', {
      clientX: 20, clientY: 10, pointerType: 'touch'
    }));
    expect(button.classList.contains('is-pressed')).toBe(true);
    expect(button.style.getPropertyValue('--spot-x')).toBe('20px');

    button.dispatchEvent(pointerEvent(window, 'pointerup', {
      clientX: 20, clientY: 10, pointerType: 'touch'
    }));
    expect(button.classList.contains('is-pressed')).toBe(false);

    button.dispatchEvent(pointerEvent(window, 'pointerdown', {
      clientX: 20, clientY: 10, pointerType: 'touch'
    }));
    expect(button.classList.contains('is-pressed')).toBe(true);
    button.dispatchEvent(pointerEvent(window, 'pointercancel', { pointerType: 'touch' }));
    expect(button.classList.contains('is-pressed')).toBe(false);

    // Mouse presses get the hover spotlight but not the touch press class.
    button.dispatchEvent(pointerEvent(window, 'pointerdown', {
      clientX: 15, clientY: 5, pointerType: 'mouse'
    }));
    expect(button.classList.contains('is-pressed')).toBe(false);
  });

  test('reduced motion leaves the spotlight static and does not follow pointer movement (T064 / T069)', async () => {
    const { window, document } = await openHome({
      beforeEval(win) {
        win.matchMedia = (query) => ({
          matches: query.indexOf('prefers-reduced-motion: reduce') !== -1,
          media: query,
          addListener() {},
          removeListener() {},
          addEventListener() {},
          removeEventListener() {}
        });
      }
    });
    const button = document.querySelector('[data-add-to-cart="prod-1"]');
    mockRect(button, 0, 0, 120, 40);

    button.dispatchEvent(pointerEvent(window, 'pointermove', { clientX: 40, clientY: 20 }));
    expect(button.style.getPropertyValue('--spot-x')).toBe('');
    expect(button.style.getPropertyValue('--spot-y')).toBe('');

    // Press feedback still appears (the stylesheet turns it into a static highlight) without pointer variables.
    button.dispatchEvent(pointerEvent(window, 'pointerdown', {
      clientX: 40, clientY: 20, pointerType: 'touch'
    }));
    expect(button.classList.contains('is-pressed')).toBe(true);
    expect(button.style.getPropertyValue('--spot-x')).toBe('');
  });

  test('keyboard focus reaches every interactive control and shows a focus indicator (T063)', async () => {
    const { window, document } = await openHome();

    const button = document.querySelector('[data-add-to-cart="prod-1"]');
    button.focus();
    expect(document.activeElement).toBe(button);

    const link = document.querySelector('.product-link');
    link.focus();
    expect(document.activeElement).toBe(link);

    const search = document.getElementById('search-input');
    search.focus();
    expect(document.activeElement).toBe(search);

    // Form controls and buttons are natively keyboard-focusable (no tabindex="-1").
    const interactive = document.querySelectorAll('button, a[href], input, select, textarea');
    expect(interactive.length).toBeGreaterThan(0);
    for (const el of interactive) {
      expect(el.getAttribute('tabindex')).not.toBe('-1');
    }

    // The stylesheet adds a visible focus-visible ring and static spotlight.
    const css = require('fs').readFileSync(require('path').join(__dirname, '../../public/hover_effects.css'), 'utf8');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('outline: 3px solid #7dd3fc');
    expect(css).toMatch(/button:focus-visible::before[\s\S]*opacity:\s*1/);
  });
});
