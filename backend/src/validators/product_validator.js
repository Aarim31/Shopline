const { parseMoneyToCents, parseInteger, isPresent } = require('../services/money');
const { validateOffer } = require('../services/offer_service');

const MAX_IMAGE_DATA_URL_LENGTH = 2_800_000;

function validateImages(body) {
  const images = body.images;
  if (!Array.isArray(images) || images.length === 0) {
    return { error: 'At least one image is required', images: null };
  }
  const cleaned = [];
  for (const raw of images) {
    if (typeof raw !== 'string' || !raw.trim()) {
      return { error: 'Each image must be a valid image URL or uploaded image', images: null };
    }
    const value = raw.trim();
    if (/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(value)) {
      if (value.length > MAX_IMAGE_DATA_URL_LENGTH) {
        return { error: 'Each image must be 2 MB or smaller', images: null };
      }
      cleaned.push(value);
      continue;
    }
    if (/^https?:\/\/\S+$/i.test(value)) {
      if (value.length > 2048) {
        return { error: 'Each image URL must be 2048 characters or fewer', images: null };
      }
      cleaned.push(value);
      continue;
    }
    return {
      error: 'Each image must be a valid image URL (http/https) or uploaded PNG, JPEG, WebP or GIF',
      images: null
    };
  }
  return { error: null, images: cleaned };
}

function validateProductInput(body = {}) {
  const errors = {};

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) {
    errors.title = 'Title is required';
  } else if (title.length < 2) {
    errors.title = 'Title must be at least 2 characters';
  } else if (title.length > 200) {
    errors.title = 'Title must be 200 characters or fewer';
  }

  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (!description) {
    errors.description = 'Description is required';
  } else if (description.length > 5000) {
    errors.description = 'Description must be 5000 characters or fewer';
  }

  const category = typeof body.category === 'string' ? body.category.trim() : '';
  if (!category) {
    errors.category = 'Category is required';
  } else if (category.length > 100) {
    errors.category = 'Category must be 100 characters or fewer';
  }

  let regularPriceCents = null;
  if (!isPresent(body.price)) {
    errors.price = 'Price is required';
  } else {
    regularPriceCents = parseMoneyToCents(body.price);
    if (regularPriceCents === null) {
      errors.price = 'Enter a valid price with up to 2 decimals';
    } else if (regularPriceCents <= 0) {
      errors.price = 'Price must be greater than 0';
    }
  }

  let stockQuantity = null;
  if (!isPresent(body.stock_quantity)) {
    errors.stock_quantity = 'Stock quantity is required';
  } else {
    stockQuantity = parseInteger(body.stock_quantity);
    if (stockQuantity === null) {
      errors.stock_quantity = 'Stock quantity must be a whole number';
    } else if (stockQuantity < 0) {
      errors.stock_quantity = 'Stock quantity must be 0 or greater';
    }
  }

  const imageResult = validateImages(body);
  if (imageResult.error) errors.images = imageResult.error;

  // Accept offers nested under `offer`, or flat fields for convenience.
  let rawOffer = body.offer;
  if (rawOffer === undefined) {
    const flat = {};
    for (const key of ['sale_price', 'discount_percentage', 'start_time', 'end_time']) {
      if (body[key] !== undefined) flat[key] = body[key];
    }
    if (Object.keys(flat).length > 0) rawOffer = flat;
  }
  const offerResult = validateOffer(rawOffer, regularPriceCents);
  Object.assign(errors, offerResult.errors);

  if (Object.keys(errors).length > 0) {
    return { errors, data: null };
  }

  return {
    errors,
    data: {
      title,
      description,
      category,
      regular_price_cents: regularPriceCents,
      stock_quantity: stockQuantity,
      images: imageResult.images,
      offer: offerResult.offer
    }
  };
}

module.exports = { validateProductInput, validateImages };
