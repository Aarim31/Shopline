const { parseMoneyToCents, isPresent } = require('./money');

function parseDate(value) {
  if (!isPresent(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function validateOffer(rawOffer, regularPriceCents) {
  const errors = {};
  if (rawOffer === undefined || rawOffer === null) {
    return { errors, offer: null };
  }
  if (typeof rawOffer !== 'object' || Array.isArray(rawOffer)) {
    return { errors: { offer: 'Offer must be an object' }, offer: null };
  }

  const hasSalePrice = isPresent(rawOffer.sale_price);
  const hasDiscount = isPresent(rawOffer.discount_percentage);
  const hasStart = isPresent(rawOffer.start_time);
  const hasEnd = isPresent(rawOffer.end_time);

  // An offer object with every field blank is treated as "no offer".
  if (!hasSalePrice && !hasDiscount && !hasStart && !hasEnd) {
    return { errors, offer: null };
  }

  let salePriceCents = null;
  if (hasSalePrice) {
    if (hasDiscount) {
      errors['offer.sale_price'] = 'Choose either a sale price or a discount percentage, not both';
    }
    salePriceCents = parseMoneyToCents(rawOffer.sale_price);
    if (salePriceCents === null) {
      errors['offer.sale_price'] = 'Enter a valid sale price with up to 2 decimals';
    } else if (salePriceCents <= 0) {
      errors['offer.sale_price'] = 'Sale price must be greater than 0';
    } else if (regularPriceCents !== null && salePriceCents >= regularPriceCents) {
      errors['offer.sale_price'] = 'Sale price must be lower than the regular price';
    }
  }

  let discountPercentage = null;
  if (hasDiscount) {
    const parsed = Number(rawOffer.discount_percentage);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed >= 100) {
      errors['offer.discount_percentage'] = 'Discount percentage must be between 0 and 100';
    } else {
      discountPercentage = parsed;
    }
  }

  if (!hasSalePrice && !hasDiscount) {
    errors['offer.sale_price'] = 'Provide a sale price or a discount percentage';
  }

  const start = parseDate(rawOffer.start_time);
  if (!hasStart) {
    errors['offer.start_time'] = 'Offer start time is required';
  } else if (!start) {
    errors['offer.start_time'] = 'Enter a valid offer start time';
  }

  const end = parseDate(rawOffer.end_time);
  if (!hasEnd) {
    errors['offer.end_time'] = 'Offer end time is required';
  } else if (!end) {
    errors['offer.end_time'] = 'Enter a valid offer end time';
  }

  if (start && end && end.getTime() <= start.getTime()) {
    errors['offer.end_time'] = 'Offer end time must be after the start time';
  }

  if (Object.keys(errors).length > 0) {
    return { errors, offer: null };
  }

  return {
    errors,
    offer: {
      sale_price_cents: salePriceCents,
      discount_percentage: discountPercentage,
      start_time: start.toISOString(),
      end_time: end.toISOString()
    }
  };
}

// Active offers start and end automatically from the clock (FR-015).
function getActiveOffer(product, nowMs) {
  const offer = product.offer;
  if (!offer) return null;

  const start = Date.parse(offer.start_time);
  const end = Date.parse(offer.end_time);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  if (nowMs < start || nowMs >= end) return null;

  let saleCents = null;
  if (offer.sale_price_cents !== null && offer.sale_price_cents !== undefined) {
    saleCents = offer.sale_price_cents;
  } else if (offer.discount_percentage !== null && offer.discount_percentage !== undefined) {
    saleCents = Math.round(
      product.regular_price_cents * (100 - Number(offer.discount_percentage)) / 100
    );
  }
  if (saleCents === null) return null;
  if (saleCents <= 0 || saleCents >= product.regular_price_cents) return null;

  const savingsPercentage = Math.round(
    (1 - saleCents / product.regular_price_cents) * 100
  );

  return {
    saleCents,
    savingsPercentage,
    discountPercentage: offer.discount_percentage !== null && offer.discount_percentage !== undefined
      ? String(offer.discount_percentage)
      : null,
    startsAt: offer.start_time,
    endsAt: offer.end_time
  };
}

module.exports = { validateOffer, getActiveOffer };
