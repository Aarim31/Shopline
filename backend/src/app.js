const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const { createAuthRouter } = require('./routes/auth');
const { createProductRouter } = require('./routes/products');
const { createCartRouter } = require('./routes/cart');
const { createLoginThrottle } = require('./middleware/login_throttle');
const { createMemoryStore } = require('./store/memory_store');
const { createUserService } = require('./services/user_service');
const { createProductService } = require('./services/product_service');
const { createCartService } = require('./services/cart_service');

function createApp({
  store,
  userService,
  loginThrottle,
  productService,
  cartService
} = {}) {
  store = store || createMemoryStore();
  if (!userService) {
    userService = createUserService({ User: store.User });
  }
  if (!loginThrottle) {
    loginThrottle = createLoginThrottle();
  }
  if (!productService) {
    productService = createProductService({ store });
  }
  if (!cartService) {
    cartService = createCartService({ store });
  }

  const app = express();
  const publicDir = path.join(__dirname, '../../public');

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:', 'http:'],
        connectSrc: ["'self'"]
      }
    }
  }));
  app.use(cors());
  app.use(express.json({ limit: '4mb' }));
  app.use(express.static(publicDir));

  app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter({ userService, loginThrottle }));
  app.use('/api/products', createProductRouter({ productService }));
  app.use('/api/cart', createCartRouter({ cartService }));

  const pages = {
    '/': 'index.html',
    '/signup': 'signup.html',
    '/login': 'login.html',
    '/logout': 'logout.html',
    '/cart': 'cart.html',
    '/seller': 'seller.html'
  };
  for (const [route, file] of Object.entries(pages)) {
    app.get(route, (req, res) => {
      res.sendFile(path.join(publicDir, file));
    });
  }
  app.get('/products/:id', (req, res) => {
    res.sendFile(path.join(publicDir, 'product.html'));
  });
  app.get('/seller/edit/:id', (req, res) => {
    res.sendFile(path.join(publicDir, 'seller_edit.html'));
  });

  app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ message: 'Not found' });
    }
    return res.status(404).send('Not found');
  });

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };
