const express = require('express');
const { verifyToken } = require('../middleware/auth');
const { ValidationError, ConflictError, InvalidCredentialsError } = require('../errors');

function sendAuthError(res, err, next) {
  if (err instanceof ValidationError) {
    return res.status(400).json({ message: err.message, errors: err.errors });
  }
  if (err instanceof ConflictError || err instanceof InvalidCredentialsError) {
    return res.status(err.status).json({ message: err.message });
  }
  return next(err);
}

function createAuthRouter({ userService, loginThrottle }) {
  const router = express.Router();

  router.post('/signup', async (req, res, next) => {
    try {
      const result = await userService.register(req.body);
      res.status(201).json({
        message: 'Account created and user signed in',
        token: result.token,
        user: result.user
      });
    } catch (err) {
      sendAuthError(res, err, next);
    }
  });

  router.post('/login', loginThrottle, async (req, res, next) => {
    try {
      const result = await userService.login(req.body);
      loginThrottle.reset(req.loginThrottleKey);
      res.json({ token: result.token, user: result.user });
    } catch (err) {
      if (err instanceof InvalidCredentialsError) {
        loginThrottle.recordFailure(req.loginThrottleKey);
      }
      sendAuthError(res, err, next);
    }
  });

  router.post('/logout', verifyToken, (req, res) => {
    res.json(userService.logout());
  });

  router.post('/password-reset-request', async (req, res, next) => {
    try {
      res.json(await userService.passwordResetRequest(req.body));
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createAuthRouter };
