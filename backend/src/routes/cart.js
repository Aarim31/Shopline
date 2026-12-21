const express = require('express');
const { attachOptionalUser } = require('../middleware/optional_auth');
const {
  AppError,
  ValidationError,
  ConflictError,
  NotFoundError,
  ForbiddenError
} = require('../errors');

function sendCartError(res, err, next) {
  if (err instanceof ValidationError) {
    return res.status(400).json({ message: err.message, errors: err.errors });
  }
  if (err instanceof ConflictError) {
    return res.status(409).json({ message: err.message });
  }
  if (err instanceof NotFoundError || err instanceof ForbiddenError || err instanceof AppError) {
    return res.status(err.status).json({ message: err.message });
  }
  return next(err);
}

function createCartRouter({ cartService }) {
  const router = express.Router();
  router.use(attachOptionalUser);

  function identity(req) {
    const headerSession = req.get('X-Session-Id');
    const rawSession = headerSession || req.query.session_id || (req.body && req.body.session_id);
    return {
      userId: req.user ? req.user.id : null,
      sessionId: typeof rawSession === 'string' && rawSession.trim() ? rawSession.trim() : null
    };
  }

  router.get('/', (req, res, next) => {
    try {
      const { userId, sessionId } = identity(req);
      res.json(cartService.getCart(userId, sessionId));
    } catch (err) {
      sendCartError(res, err, next);
    }
  });

  router.post('/items', (req, res, next) => {
    try {
      const { userId, sessionId } = identity(req);
      res.json(cartService.addItem(userId, sessionId, req.body));
    } catch (err) {
      sendCartError(res, err, next);
    }
  });

  router.put('/items/:product_id', (req, res, next) => {
    try {
      const { userId, sessionId } = identity(req);
      res.json(cartService.updateQuantity(userId, sessionId, req.params.product_id, req.body));
    } catch (err) {
      sendCartError(res, err, next);
    }
  });

  router.delete('/items/:product_id', (req, res, next) => {
    try {
      const { userId, sessionId } = identity(req);
      res.json(cartService.removeItem(userId, sessionId, req.params.product_id));
    } catch (err) {
      sendCartError(res, err, next);
    }
  });

  return router;
}

module.exports = { createCartRouter };
