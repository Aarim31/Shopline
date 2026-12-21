function formatMoney(cents) {
  return (cents / 100).toFixed(2);
}

// Accepts a non-negative amount with at most two decimal places and returns cents.
function parseMoneyToCents(value) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0) return null;
    const cents = Math.round(value * 100);
    if (Math.abs(value * 100 - cents) > 1e-6) return null;
    return cents;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
    return Math.round(Number(trimmed) * 100);
  }
  return null;
}

function parseInteger(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) ? value : null;
  }
  if (typeof value === 'string' && /^-?\d+$/.test(value.trim())) {
    return parseInt(value.trim(), 10);
  }
  return null;
}

function isPresent(value) {
  return value !== undefined && value !== null && String(value).trim() !== '';
}

module.exports = { formatMoney, parseMoneyToCents, parseInteger, isPresent };
