const { formatMoney } = require('./money');
const { getActiveOffer } = require('./offer_service');

function getPricing(product, nowMs) {
  const active = getActiveOffer(product, nowMs);
  return {
    regularCents: product.regular_price_cents,
    effectiveCents: active ? active.saleCents : product.regular_price_cents,
    active
  };
}

function serializeOffer(offer, active) {
  if (!offer) return null;
  return {
    active: Boolean(active),
    sale_price: offer.sale_price_cents !== null && offer.sale_price_cents !== undefined
      ? formatMoney(offer.sale_price_cents)
      : null,
    discount_percentage: offer.discount_percentage !== null && offer.discount_percentage !== undefined
      ? String(offer.discount_percentage)
      : null,
    start_time: offer.start_time,
    end_time: offer.end_time
  };
}

module.exports = { getPricing, serializeOffer, formatMoney };
