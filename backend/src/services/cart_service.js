const { AppError, ValidationError, NotFoundError } = require('../errors');
const { formatMoney, parseInteger, isPresent } = require('./money');
const { getPricing } = require('./pricing');

function createCartService({ store }) {
  function findProduct(id) {
    return store.products.find((product) => product.id === id) || null;
  }

  function findCart({ userId, sessionId }) {
    if (userId) {
      return store.carts.find((cart) => cart.user_id === userId) || null;
    }
    return store.carts.find((cart) => !cart.user_id && cart.session_id === sessionId) || null;
  }

  function createCart({ userId, sessionId }) {
    const timestamp = store.iso();
    const cart = {
      id: store.newId(),
      user_id: userId || null,
      session_id: userId ? null : (sessionId || null),
      items: [],
      created_at: timestamp,
      updated_at: timestamp
    };
    store.carts.push(cart);
    return cart;
  }

  function addQuantityToItems(items, product, quantity, addedUnitPriceCents) {
    const existing = items.find((item) => item.product_id === product.id);
    const nextQuantity = (existing ? existing.quantity : 0) + quantity;
    if (nextQuantity > product.stock_quantity) {
      throw new ValidationError({
        quantity: 'Only ' + product.stock_quantity + ' available in stock'
      });
    }
    if (existing) {
      existing.quantity = nextQuantity;
    } else {
      items.push({
        product_id: product.id,
        quantity,
        added_unit_price_cents: addedUnitPriceCents,
        added_at: store.iso()
      });
    }
  }

  // Merge a guest cart into a signed-in user's cart on sign-in (FR-021).
  function mergeGuestCart(userId, sessionId) {
    if (!userId || !sessionId) return;
    const guestCart = store.carts.find(
      (cart) => !cart.user_id && cart.session_id === sessionId
    );
    if (!guestCart) return;

    const userCart = store.carts.find((cart) => cart.user_id === userId);
    if (!userCart) {
      guestCart.user_id = userId;
      guestCart.session_id = null;
      guestCart.updated_at = store.iso();
      return;
    }
    for (const guestItem of guestCart.items) {
      const product = findProduct(guestItem.product_id);
      if (!product || product.status === 'removed' || product.stock_quantity <= 0) continue;
      const existing = userCart.items.find((item) => item.product_id === product.id);
      const mergedQuantity = Math.min(
        (existing ? existing.quantity : 0) + guestItem.quantity,
        product.stock_quantity
      );
      if (existing) {
        existing.quantity = mergedQuantity;
      } else {
        userCart.items.push({
          product_id: product.id,
          quantity: mergedQuantity,
          added_unit_price_cents: guestItem.added_unit_price_cents,
          added_at: guestItem.added_at
        });
      }
    }
    userCart.updated_at = store.iso();
    const index = store.carts.indexOf(guestCart);
    if (index >= 0) store.carts.splice(index, 1);
  }

  function resolveCart(userId, sessionId, { create = true } = {}) {
    if (!userId && !sessionId) {
      throw new ValidationError({
        session_id: 'A session identifier is required for guest carts'
      });
    }
    if (userId) mergeGuestCart(userId, sessionId);
    let cart = findCart({ userId, sessionId });
    if (!cart && create) cart = createCart({ userId, sessionId });
    return cart;
  }

  function deriveProductStatus(product) {
    if (product.status === 'removed') return 'removed';
    if (product.stock_quantity <= 0) return 'out_of_stock';
    return 'active';
  }

  function serializeCart(cart) {
    const nowMs = store.now();
    let subtotalCents = 0;
    let totalCents = 0;
    let itemCount = 0;

    const items = cart.items.map((item) => {
      const product = findProduct(item.product_id);
      if (!product || product.status === 'removed') {
        return {
          product_id: item.product_id,
          product_title: product ? product.title : 'Product',
          product_image: product && product.images ? product.images[0] || null : null,
          quantity: item.quantity,
          unit_price: '0.00',
          regular_price: null,
          sale_price: null,
          line_total: '0.00',
          has_offer: false,
          savings_percentage: null,
          stock_quantity: 0,
          available: false,
          status: 'removed',
          price_changed: false,
          previous_unit_price: formatMoney(item.added_unit_price_cents),
          message: 'No longer available'
        };
      }

      const pricing = getPricing(product, nowMs);
      const unitPriceCents = pricing.effectiveCents;
      const lineTotalCents = unitPriceCents * item.quantity;
      subtotalCents += pricing.regularCents * item.quantity;
      totalCents += lineTotalCents;
      itemCount += item.quantity;
      const status = deriveProductStatus(product);
      const active = pricing.active;

      return {
        product_id: product.id,
        product_title: product.title,
        product_image: product.images[0] || null,
        quantity: item.quantity,
        unit_price: formatMoney(unitPriceCents),
        regular_price: formatMoney(pricing.regularCents),
        sale_price: active ? formatMoney(active.saleCents) : null,
        line_total: formatMoney(lineTotalCents),
        has_offer: Boolean(active),
        savings_percentage: active ? active.savingsPercentage : null,
        stock_quantity: product.stock_quantity,
        available: status === 'active',
        status,
        price_changed: item.added_unit_price_cents !== unitPriceCents,
        previous_unit_price: formatMoney(item.added_unit_price_cents),
        message: status === 'out_of_stock' ? 'Out of stock' : null
      };
    });

    return {
      id: cart ? cart.id : null,
      user_id: cart ? cart.user_id : null,
      session_id: cart ? cart.session_id : null,
      items,
      subtotal: formatMoney(subtotalCents),
      total: formatMoney(totalCents),
      item_count: itemCount
    };
  }

  function getCart(userId, sessionId) {
    const cart = resolveCart(userId, sessionId, { create: true });
    return serializeCart(cart);
  }

  function getTotal(userId, sessionId) {
    const cart = resolveCart(userId, sessionId, { create: false });
    const serialized = serializeCart(cart || {
      id: null,
      user_id: userId || null,
      session_id: userId ? null : (sessionId || null),
      items: []
    });
    return {
      subtotal: serialized.subtotal,
      total: serialized.total,
      item_count: serialized.item_count
    };
  }

  function addItem(userId, sessionId, body = {}) {
    const errors = {};
    if (!isPresent(body.product_id)) errors.product_id = 'Product is required';
    let quantity = 1;
    if (body.quantity !== undefined && body.quantity !== null && body.quantity !== '') {
      quantity = parseInteger(body.quantity);
      if (quantity === null || quantity < 1) {
        errors.quantity = 'Quantity must be a whole number 1 or greater';
      }
    }
    if (Object.keys(errors).length > 0) throw new ValidationError(errors);

    const product = findProduct(body.product_id);
    if (!product || product.status === 'removed') throw new NotFoundError('Product not found');
    if (product.stock_quantity <= 0) {
      throw new ValidationError({ quantity: 'This product is out of stock' });
    }

    const cart = resolveCart(userId, sessionId, { create: true });
    const pricing = getPricing(product, store.now());
    addQuantityToItems(cart.items, product, quantity, pricing.effectiveCents);
    cart.updated_at = store.iso();
    return serializeCart(cart);
  }

  function updateQuantity(userId, sessionId, productId, body = {}) {
    const quantity = parseInteger(body.quantity);
    if (quantity === null || quantity < 1) {
      throw new ValidationError({ quantity: 'Quantity must be a whole number 1 or greater' });
    }
    const cart = resolveCart(userId, sessionId, { create: false });
    if (!cart) throw new NotFoundError('Item is not in your cart');
    const item = cart.items.find((entry) => entry.product_id === productId);
    if (!item) throw new NotFoundError('Item is not in your cart');

    const product = findProduct(productId);
    if (!product || product.status === 'removed') {
      throw new ValidationError({ quantity: 'This product is no longer available' });
    }
    if (product.stock_quantity <= 0) {
      throw new ValidationError({ quantity: 'This product is out of stock' });
    }
    if (quantity > product.stock_quantity) {
      throw new ValidationError({
        quantity: 'Only ' + product.stock_quantity + ' available in stock'
      });
    }

    item.quantity = quantity;
    cart.updated_at = store.iso();
    return serializeCart(cart);
  }

  function removeItem(userId, sessionId, productId) {
    const cart = resolveCart(userId, sessionId, { create: false });
    if (!cart) throw new NotFoundError('Item is not in your cart');
    const index = cart.items.findIndex((entry) => entry.product_id === productId);
    if (index < 0) throw new NotFoundError('Item is not in your cart');
    cart.items.splice(index, 1);
    cart.updated_at = store.iso();
    return serializeCart(cart);
  }

  return { getCart, getTotal, addItem, updateQuantity, removeItem };
}

module.exports = { createCartService };
