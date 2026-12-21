function createLoginThrottle({
  maxFailedAttempts = 5,
  windowMs = 15 * 60 * 1000,
  now = Date.now
} = {}) {
  const failures = new Map();

  function keyFor(req) {
    const email = typeof req.body?.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    return `${ip}|${email}`;
  }

  function activeEntry(key) {
    const entry = failures.get(key);
    if (!entry) return null;
    if (now() - entry.firstFailure >= windowMs) {
      failures.delete(key);
      return null;
    }
    return entry;
  }

  function check(req, res, next) {
    const key = keyFor(req);
    req.loginThrottleKey = key;
    const entry = activeEntry(key);

    if (entry && entry.count >= maxFailedAttempts) {
      const retryAfterMs = entry.firstFailure + windowMs - now();
      res.set('Retry-After', String(Math.max(1, Math.ceil(retryAfterMs / 1000))));
      return res.status(429).json({
        message: 'Too many failed login attempts. Please try again later.'
      });
    }

    next();
  }

  function recordFailure(key) {
    const entry = activeEntry(key);
    if (!entry) {
      failures.set(key, { count: 1, firstFailure: now() });
    } else {
      entry.count += 1;
    }
  }

  function reset(key) {
    failures.delete(key);
  }

  function resetAll() {
    failures.clear();
  }

  check.recordFailure = recordFailure;
  check.reset = reset;
  check.resetAll = resetAll;
  return check;
}

module.exports = { createLoginThrottle };
