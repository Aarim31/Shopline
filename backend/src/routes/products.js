const express = require('express');
const { verifyToken, verifySeller } = require('../middleware/auth');
const {
  AppError,
  ValidationError,
  ConflictError,
  NotFoundError,
  ForbiddenError
} = require('../errors');

function sendProductError(res, err, next) {
  if (err instanceof ValidationError) {
    return res.status(400).json({ message: err.message, errors: err.errors });
  }
  if (err instanceof ConflictError) {
    const body = { message: err.message };
    if (err.current !== undefined) body.current = err.current;
    return res.status(409).json(body);
  }
  if (err instanceof NotFoundError || err instanceof ForbiddenError || err instanceof AppError) {
    return res.status(err.status).json({ message: err.message });
  }
  return next(err);
}

function createProductRouter({ productService }) {
  const router = express.Router();

  router.get('/', (req, res, next) => {
    try {
      res.json(productService.list(req.query));
    } catch (err) {
      sendProductError(res, err, next);
    }
  });

  router.get('/mine', verifyToken, verifySeller, (req, res, next) => {
    try {
      res.json(productService.listMine(req.user.id));
    } catch (err) {
      sendProductError(res, err, next);
    }
  });

  router.get('/mine/:id', verifyToken, verifySeller, (req, res, next) => {
    try {
      res.json(productService.getOwnedForEdit(req.params.id, req.user.id));
    } catch (err) {
      sendProductError(res, err, next);
    }
  });

  router.get('/:id/offer', (req, res, next) => {
    try {
      const offer = productService.getOffer(req.params.id);
      if (!offer) return res.status(404).json({ message: 'No active offer' });
      res.json(offer);
    } catch (err) {
      sendProductError(res, err, next);
    }
  });

  router.get('/:id', (req, res, next) => {
    try {
      res.json(productService.getById(req.params.id));
    } catch (err) {
      sendProductError(res, err, next);
    }
  });

  router.post('/', verifyToken, verifySeller, (req, res, next) => {
    try {
      res.status(201).json(productService.create(req.user.id, req.body));
    } catch (err) {
      sendProductError(res, err, next);
    }
  });

  router.put('/:id', verifyToken, verifySeller, (req, res, next) => {
    try {
      res.json(productService.update(req.params.id, req.user.id, req.body));
    } catch (err) {
      sendProductError(res, err, next);
    }
  });

  router.delete('/:id', verifyToken, verifySeller, (req, res, next) => {
    try {
      const confirmed = req.body?.confirm === true || req.query.confirm === 'true';
      res.json(productService.remove(req.params.id, req.user.id, confirmed));
    } catch (err) {
      sendProductError(res, err, next);
    }
  });

  router.post('/:id/restore', verifyToken, verifySeller, (req, res, next) => {
    try {
      res.json(productService.restore(req.params.id, req.user.id));
    } catch (err) {
      sendProductError(res, err, next);
    }
  });

  return router;
}

module.exports = { createProductRouter };
