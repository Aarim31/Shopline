const {
  AppError,
  ValidationError,
  ConflictError,
  NotFoundError,
  ForbiddenError
} = require('../errors');
const { validateProductInput } = require('../validators/product_validator');
const { formatMoney, parseInteger } = require('./money');
const { getPricing, serializeOffer } = require('./pricing');
const { getActiveOffer } = require('./offer_service');

const RESTORE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

function createProductService({ store }) {
  function deriveStatus(product) {
    if (product.status === 'removed') return 'removed';
    if (product.stock_quantity <= 0) return 'out_of_stock';
    return 'active';
  }

  function serializeSummary(product) {
    const nowMs = store.now();
    const pricing = getPricing(product, nowMs);
    const active = pricing.active;
    return {
      id: product.id,
      title: product.title,
      category: product.category,
      image: product.images[0] || null,
      regular_price: formatMoney(pricing.regularCents),
      price: formatMoney(pricing.effectiveCents),
      sale_price: active ? formatMoney(active.saleCents) : null,
      has_offer: Boolean(active),
      savings_percentage: active ? active.savingsPercentage : null,
      offer_ends_at: active ? active.endsAt : null,
      stock_quantity: product.stock_quantity,
      status: deriveStatus(product)
    };
  }

  function serializeDetail(product) {
    const nowMs = store.now();
    const pricing = getPricing(product, nowMs);
    const active = pricing.active;
    const status = deriveStatus(product);
    let restorableUntil = null;
    if (product.removed_at) {
      restorableUntil = new Date(Date.parse(product.removed_at) + RESTORE_WINDOW_MS).toISOString();
    }
    return Object.assign(serializeSummary(product), {
      seller_id: product.seller_id,
      description: product.description,
      images: product.images.slice(),
      offer: serializeOffer(product.offer, Boolean(active)),
      version: product.version,
      status,
      removed_at: product.removed_at || null,
      restorable_until: restorableUntil,
      created_at: product.created_at,
      updated_at: product.updated_at
    });
  }

  function findProduct(id) {
    return store.products.find((product) => product.id === id) || null;
  }

  function getVisibleProduct(id) {
    const product = findProduct(id);
    if (!product || product.status === 'removed') {
      throw new NotFoundError('Product not found');
    }
    return product;
  }

  function assertOwner(product, sellerId) {
    if (product.seller_id !== sellerId) {
      throw new ForbiddenError('You can only edit or remove your own products');
    }
  }

  function list(filters = {}) {
    const errors = {};
    let page = 1;
    let pageSize = 20;

    if (filters.page !== undefined && filters.page !== '') {
      const parsed = parseInteger(String(filters.page));
      if (parsed === null || parsed < 1) errors.page = 'Page must be a whole number 1 or greater';
      else page = parsed;
    }
    if (filters.page_size !== undefined && filters.page_size !== '') {
      const parsed = parseInteger(String(filters.page_size));
      if (parsed === null || parsed < 1 || parsed > 100) {
        errors.page_size = 'Page size must be a whole number between 1 and 100';
      } else {
        pageSize = parsed;
      }
    }
    let onSaleOnly = false;
    if (filters.on_sale !== undefined && filters.on_sale !== '') {
      if (filters.on_sale === 'true') onSaleOnly = true;
      else if (filters.on_sale === 'false') onSaleOnly = false;
      else errors.on_sale = 'on_sale must be true or false';
    }
    if (Object.keys(errors).length > 0) throw new ValidationError(errors);

    const nowMs = store.now();
    const category = typeof filters.category === 'string' ? filters.category.trim().toLowerCase() : '';
    const q = typeof filters.q === 'string' ? filters.q.trim().toLowerCase() : '';

    let items = store.products.filter((product) => product.status !== 'removed');
    if (category) {
      items = items.filter((product) => product.category.toLowerCase() === category);
    }
    if (q) {
      items = items.filter((product) => (
        product.title.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q)
      ));
    }
    if (onSaleOnly) {
      items = items.filter((product) => Boolean(getActiveOffer(product, nowMs)));
    }

    items = items.slice().sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    const total = items.length;
    const start = (page - 1) * pageSize;
    const pageItems = items.slice(start, start + pageSize).map(serializeSummary);

    return { items: pageItems, total, page, page_size: pageSize };
  }

  function getById(id) {
    return serializeDetail(getVisibleProduct(id));
  }

  function search(keyword, filters = {}) {
    return list(Object.assign({}, filters, { q: keyword }));
  }

  function listByCategory(category, filters = {}) {
    return list(Object.assign({}, filters, { category }));
  }

  function getOffer(id) {
    const product = getVisibleProduct(id);
    const active = getActiveOffer(product, store.now());
    if (!active) return null;
    return {
      has_offer: true,
      sale_price: formatMoney(active.saleCents),
      savings_percentage: active.savingsPercentage,
      discount_percentage: active.discountPercentage,
      ends_at: active.endsAt
    };
  }

  function create(sellerId, body = {}) {
    const { errors, data } = validateProductInput(body);
    if (Object.keys(errors).length > 0) throw new ValidationError(errors);

    const timestamp = store.iso();
    const product = Object.assign({
      id: store.newId(),
      seller_id: sellerId,
      status: 'active',
      version: 1,
      removed_at: null,
      created_at: timestamp,
      updated_at: timestamp
    }, data);
    store.products.push(product);
    return serializeDetail(product);
  }

  function listMine(sellerId) {
    const items = store.products
      .filter((product) => product.seller_id === sellerId)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      .map(serializeDetail);
    return { items };
  }

  function getOwnedForEdit(id, sellerId) {
    const product = findProduct(id);
    if (!product || product.status === 'removed') throw new NotFoundError('Product not found');
    assertOwner(product, sellerId);
    return serializeDetail(product);
  }

  function update(id, sellerId, body = {}) {
    const product = findProduct(id);
    if (!product || product.status === 'removed') throw new NotFoundError('Product not found');
    assertOwner(product, sellerId);

    if (body.version !== undefined && body.version !== null && body.version !== '') {
      const expected = parseInteger(body.version);
      if (expected !== product.version) {
        throw new ConflictError(
          'This product was changed by another edit. Review the latest values before saving.',
          serializeDetail(product)
        );
      }
    }

    const { errors, data } = validateProductInput(body);
    if (Object.keys(errors).length > 0) throw new ValidationError(errors);

    Object.assign(product, data, {
      version: product.version + 1,
      updated_at: store.iso()
    });
    return serializeDetail(product);
  }

  function remove(id, sellerId, confirmed) {
    const product = findProduct(id);
    if (!product || product.status === 'removed') throw new NotFoundError('Product not found');
    assertOwner(product, sellerId);

    if (confirmed !== true) {
      throw new ValidationError({ confirm: 'Please confirm you want to remove this product' });
    }

    product.status = 'removed';
    product.removed_at = store.iso();
    product.version += 1;
    product.updated_at = store.iso();
    return serializeDetail(product);
  }

  function restore(id, sellerId) {
    const product = findProduct(id);
    if (!product) throw new NotFoundError('Product not found');
    assertOwner(product, sellerId);

    if (product.status !== 'removed') {
      throw new ValidationError({ product: 'This product is not removed' });
    }
    const removedAt = Date.parse(product.removed_at);
    if (!Number.isFinite(removedAt) || store.now() - removedAt > RESTORE_WINDOW_MS) {
      throw new AppError('The 30-day restore window has passed', 410);
    }

    product.status = 'active';
    product.removed_at = null;
    product.version += 1;
    product.updated_at = store.iso();
    return serializeDetail(product);
  }

  return {
    list,
    search,
    listByCategory,
    getById,
    getOffer,
    create,
    listMine,
    getOwnedForEdit,
    update,
    remove,
    restore,
    serializeDetail,
    serializeSummary
  };
}

module.exports = { createProductService, RESTORE_WINDOW_MS };
