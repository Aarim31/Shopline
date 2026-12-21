(function () {
  'use strict';

  var TOKEN_KEY = 'storefront_token';
  var USER_KEY = 'storefront_user';
  var SESSION_KEY = 'storefront_session_id';
  var CART_COUNT_KEY = 'storefront_cart_count';

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function getToken() {
    try { return window.localStorage.getItem(TOKEN_KEY); } catch (e) { return null; }
  }

  function getUser() {
    try { return JSON.parse(window.localStorage.getItem(USER_KEY) || 'null'); } catch (e) { return null; }
  }

  function saveSession(token, user) {
    window.localStorage.setItem(TOKEN_KEY, token);
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  }

  function getSessionId() {
    try {
      var existing = window.localStorage.getItem(SESSION_KEY);
      if (existing) return existing;
      var generated = 'guest-' + Date.now().toString(36) + '-' +
        Math.random().toString(36).slice(2, 10);
      window.localStorage.setItem(SESSION_KEY, generated);
      return generated;
    } catch (e) {
      return 'guest-fallback';
    }
  }

  function renderCartCount() {
    var count = 0;
    try {
      count = parseInt(window.localStorage.getItem(CART_COUNT_KEY) || '0', 10) || 0;
    } catch (e) {
      count = 0;
    }
    var nodes = document.querySelectorAll('#cart-count');
    for (var i = 0; i < nodes.length; i += 1) {
      nodes[i].textContent = String(count);
      nodes[i].setAttribute('aria-label', count + ' items in cart');
    }
  }

  function setCartCount(count) {
    var safe = Math.max(0, parseInt(count, 10) || 0);
    try { window.localStorage.setItem(CART_COUNT_KEY, String(safe)); } catch (e) { /* ignore */ }
    renderCartCount();
  }

  async function refreshCartCount() {
    try {
      var result = await apiRequest('/api/cart');
      if (result.ok) {
        setCartCount(result.data.item_count || 0);
        return result.data;
      }
    } catch (e) {
      // Header count stays at its last known value if the cart cannot be loaded.
    }
    return null;
  }

  function showToast(message, isError) {
    var toast = document.getElementById('app-toast');
    if (!toast) {
      toast = make('div', 'toast');
      toast.id = 'app-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = 'toast' + (isError ? ' error' : '');
    toast.hidden = false;
    if (toast._hideTimer) window.clearTimeout(toast._hideTimer);
    toast._hideTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, 2500);
  }

  function firstError(data) {
    if (data && data.errors) {
      var keys = Object.keys(data.errors);
      if (keys.length > 0) return data.errors[keys[0]];
    }
    return (data && data.message) || 'Something went wrong. Please try again.';
  }

  function renderHeader() {
    var signupLink = document.querySelector('[data-auth="signup"]');
    var loginLink = document.querySelector('[data-auth="login"]');
    var logoutLink = document.querySelector('[data-auth="logout"]');
    var sellerLink = document.querySelector('[data-auth="seller"]');
    var userDisplay = document.getElementById('user-display');
    if (!signupLink || !loginLink || !logoutLink || !userDisplay) return;

    var user = getUser();
    var signedIn = Boolean(user && getToken());
    signupLink.hidden = signedIn;
    loginLink.hidden = signedIn;
    logoutLink.hidden = !signedIn;
    if (sellerLink) sellerLink.hidden = !(signedIn && user.role === 'seller');
    userDisplay.hidden = !signedIn;
    userDisplay.textContent = signedIn ? 'Signed in as ' + user.name : '';
    renderCartCount();
  }

  async function apiRequest(path, options) {
    var opts = options || {};
    var headers = Object.assign({}, opts.headers || {});
    if (opts.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    var token = getToken();
    if (token) {
      headers.Authorization = 'Bearer ' + token;
    }
    headers['X-Session-Id'] = getSessionId();
    var response = await window.fetch(path, Object.assign({}, opts, { headers: headers }));
    var data = {};
    try { data = await response.json(); } catch (e) { data = {}; }
    return { ok: Boolean(response.ok), status: response.status, data: data };
  }

  function readForm(form) {
    var data = {};
    var inputs = form.querySelectorAll('input[name]');
    for (var i = 0; i < inputs.length; i += 1) {
      data[inputs[i].name] = inputs[i].value;
    }
    return data;
  }

  function clearMessages(form) {
    var fieldErrors = form.querySelectorAll('.field-error');
    for (var i = 0; i < fieldErrors.length; i += 1) {
      fieldErrors[i].textContent = '';
      fieldErrors[i].hidden = true;
    }
    var inputs = form.querySelectorAll('input[aria-invalid]');
    for (var j = 0; j < inputs.length; j += 1) {
      inputs[j].removeAttribute('aria-invalid');
    }
    var formError = form.querySelector('.form-error');
    if (formError) { formError.textContent = ''; formError.hidden = true; }
    var formSuccess = form.querySelector('.form-success');
    if (formSuccess) { formSuccess.textContent = ''; formSuccess.hidden = true; }
  }

  function showFieldErrors(form, errors) {
    var firstInvalid = null;
    Object.keys(errors).forEach(function (field) {
      var errorEl = form.querySelector('.field-error[data-error-for="' + field + '"]');
      var input = form.querySelector(
        'input[name="' + field + '"], select[name="' + field + '"], textarea[name="' + field + '"], [data-field="' + field + '"]'
      );
      if (errorEl) {
        errorEl.textContent = errors[field];
        errorEl.hidden = false;
      }
      if (input) {
        input.setAttribute('aria-invalid', 'true');
        if (!firstInvalid) firstInvalid = input;
      }
    });
    if (firstInvalid) firstInvalid.focus();
  }

  function showFormMessage(form, selector, message) {
    var el = form.querySelector(selector);
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
  }

  function wireSignup() {
    var form = document.getElementById('signup-form');
    if (!form) return;

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      clearMessages(form);

      var payload = readForm(form);
      var sellerMode = document.getElementById('signup-seller');
      if (sellerMode && sellerMode.checked) payload.role = 'seller';

      var result = await apiRequest('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (result.status === 201) {
        saveSession(result.data.token, result.data.user);
        renderHeader();
        await refreshCartCount();
        showFormMessage(form, '.form-success', 'Account created. You are signed in as ' + result.data.user.name + '.');
        form.reset();
      } else if (result.status === 400 && result.data.errors) {
        showFieldErrors(form, result.data.errors);
      } else {
        showFormMessage(form, '.form-error', result.data.message || 'Could not create account.');
      }
    });
  }

  function wireLogin() {
    var form = document.getElementById('login-form');
    if (!form) return;

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      clearMessages(form);

      var result = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(readForm(form))
      });

      if (result.ok) {
        saveSession(result.data.token, result.data.user);
        renderHeader();
        await refreshCartCount();
        showFormMessage(form, '.form-success', 'Signed in as ' + result.data.user.name + '.');
        form.reset();
      } else if (result.status === 400 && result.data.errors) {
        showFieldErrors(form, result.data.errors);
      } else {
        showFormMessage(form, '.form-error', result.data.message || 'Invalid email or password.');
      }
    });
  }

  async function handleLogoutPage() {
    var status = document.getElementById('logout-status');
    try {
      if (getToken()) {
        await apiRequest('/api/auth/logout', { method: 'POST' });
      }
    } catch (e) {
      // Always clear the local session, even if the server call fails.
    }
    clearSession();
    setCartCount(0);
    renderHeader();
    if (status) status.textContent = 'You have been logged out.';
  }

  // ---- Shared product display helpers (Slice 2) ----

  function formatDateTime(iso) {
    var date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  }

  function formatRemaining(ms) {
    if (ms <= 0) return 'Offer ended';
    var totalSeconds = Math.floor(ms / 1000);
    var days = Math.floor(totalSeconds / 86400);
    var hours = Math.floor((totalSeconds % 86400) / 3600);
    var minutes = Math.floor((totalSeconds % 3600) / 60);
    var seconds = totalSeconds % 60;
    if (days > 0) return days + 'd ' + hours + 'h ' + minutes + 'm';
    if (hours > 0) return hours + 'h ' + minutes + 'm ' + seconds + 's';
    return minutes + 'm ' + seconds + 's';
  }

  function appendPrice(parent, product) {
    var price = make('p', 'price');
    if (product.has_offer) {
      var original = make('span', 'original-price');
      var strike = make('s', null, '$' + product.regular_price);
      original.appendChild(strike);
      price.appendChild(original);
      price.appendChild(document.createTextNode(' '));
      price.appendChild(make('span', 'sale-price', '$' + product.sale_price));
    } else {
      price.appendChild(make('span', 'current-price', '$' + product.price));
    }
    parent.appendChild(price);
  }

  function appendOfferMeta(parent, product) {
    if (!product.has_offer) return;
    var badges = make('div', 'badges');
    badges.appendChild(make('span', 'sale-badge', 'Sale'));
    if (product.savings_percentage) {
      badges.appendChild(make('span', 'savings-badge', 'Save ' + product.savings_percentage + '%'));
    }
    parent.appendChild(badges);

    if (product.offer_ends_at) {
      var ends = make('p', 'offer-ends');
      ends.appendChild(document.createTextNode('Offer ends '));
      var time = document.createElement('time');
      time.dateTime = product.offer_ends_at;
      time.textContent = formatDateTime(product.offer_ends_at);
      ends.appendChild(time);
      ends.appendChild(document.createTextNode(' '));
      var countdown = make('span', 'countdown');
      countdown.dataset.endsAt = product.offer_ends_at;
      countdown.textContent = formatRemaining(Date.parse(product.offer_ends_at) - Date.now());
      ends.appendChild(countdown);
      parent.appendChild(ends);
    }
  }

  function makeProductCard(product) {
    var card = make('article', 'product-card');
    card.dataset.productId = product.id;

    var link = make('a', 'product-link');
    link.href = '/products/' + encodeURIComponent(product.id);
    if (product.image) {
      var img = document.createElement('img');
      img.src = product.image;
      // The following product title is the link's accessible name, so the image is decorative.
      img.alt = '';
      img.loading = 'lazy';
      link.appendChild(img);
    }
    link.appendChild(make('h3', 'product-title', product.title));
    card.appendChild(link);

    appendOfferMeta(card, product);
    appendPrice(card, product);

    if (product.status === 'out_of_stock') {
      card.appendChild(make('p', 'stock-status', 'Out of stock'));
    }

    var button = make('button', 'btn-primary add-to-cart', 'Add to Cart');
    button.type = 'button';
    button.dataset.addToCart = product.id;
    if (product.status !== 'active') button.disabled = true;
    card.appendChild(button);

    return card;
  }

  function replaceChildren(container, nodes) {
    while (container.firstChild) container.removeChild(container.firstChild);
    nodes.forEach(function (node) { container.appendChild(node); });
  }

  var countdownTimer = null;
  var reloadingForExpiry = false;

  function updateCountdowns() {
    var nodes = document.querySelectorAll('[data-ends-at]');
    var expired = false;
    for (var i = 0; i < nodes.length; i += 1) {
      var endsAt = Date.parse(nodes[i].dataset.endsAt);
      var remaining = endsAt - Date.now();
      nodes[i].textContent = formatRemaining(remaining);
      if (remaining <= 0) expired = true;
    }
    if (expired && !reloadingForExpiry) {
      reloadingForExpiry = true;
      if (document.body && document.body.dataset.page === 'home') loadHomePage();
      if (document.body && document.body.dataset.page === 'product') loadProductPage();
    }
  }

  function startCountdowns() {
    if (countdownTimer) {
      window.clearInterval(countdownTimer);
      countdownTimer = null;
    }
    if (document.querySelector('[data-ends-at]')) {
      countdownTimer = window.setInterval(updateCountdowns, 1000);
    }
  }

  var knownCategories = null;

  function populateCategories(items) {
    if (knownCategories !== null) return;
    var select = document.getElementById('category-select');
    if (!select) return;
    var seen = {};
    sortedCategories(items).forEach(function (category) {
      if (seen[category]) return;
      seen[category] = true;
      var option = document.createElement('option');
      option.value = category;
      option.textContent = category;
      select.appendChild(option);
    });
    knownCategories = true;
  }

  function sortedCategories(items) {
    var set = {};
    items.forEach(function (item) {
      if (item.category) set[item.category] = true;
    });
    return Object.keys(set).sort(function (a, b) { return a.localeCompare(b); });
  }

  async function loadHomePage() {
    var offersSection = document.getElementById('offers-section');
    var offersList = document.getElementById('offers-list');
    var productsList = document.getElementById('products-list');
    var status = document.getElementById('products-status');
    var form = document.getElementById('product-filters');
    if (!offersSection || !offersList || !productsList || !status) return;

    var qInput = document.getElementById('search-input');
    var categorySelect = document.getElementById('category-select');
    var query = new URLSearchParams();
    if (qInput && qInput.value.trim()) query.set('q', qInput.value.trim());
    if (categorySelect && categorySelect.value) query.set('category', categorySelect.value);
    query.set('page_size', '100');

    status.textContent = 'Loading products...';

    var listResult;
    var offersResult;
    try {
      var both = await Promise.all([
        apiRequest('/api/products?' + query.toString()),
        apiRequest('/api/products?on_sale=true&page_size=100')
      ]);
      listResult = both[0];
      offersResult = both[1];
    } catch (e) {
      status.textContent = 'Could not load products. Please try again.';
      return;
    }

    if (!listResult.ok) {
      status.textContent = 'Could not load products. Please try again.';
      return;
    }

    if (knownCategories === null && form && qInput && categorySelect && !qInput.value.trim() && !categorySelect.value) {
      populateCategories(listResult.data.items || []);
    }

    var offerItems = offersResult.ok && offersResult.data.items ? offersResult.data.items : [];
    if (offerItems.length > 0) {
      offersSection.hidden = false;
      replaceChildren(offersList, offerItems.map(makeProductCard));
    } else {
      offersSection.hidden = true;
      replaceChildren(offersList, []);
    }

    var items = listResult.data.items || [];
    replaceChildren(productsList, items.map(makeProductCard));
    if (items.length === 0) {
      status.textContent = 'No products found.';
    } else {
      status.textContent = '';
    }

    reloadingForExpiry = false;
    startCountdowns();
  }

  function wireHomePage() {
    var form = document.getElementById('product-filters');
    if (!form) return;
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      loadHomePage();
    });
  }

  function renderProductDetail(product) {
    var container = document.getElementById('product-detail');
    if (!container) return;
    document.title = product.title + ' - Shopline';

    var gallery = make('div', 'product-gallery');
    (product.images || []).forEach(function (src, index) {
      var img = document.createElement('img');
      img.src = src;
      img.alt = index === 0 ? product.title : product.title + ' image ' + (index + 1);
      gallery.appendChild(img);
    });

    var info = make('div', 'product-info');
    info.appendChild(make('h1', 'product-title', product.title));
    info.appendChild(make('p', 'product-category', product.category));
    info.appendChild(make('p', 'product-description', product.description));

    appendOfferMeta(info, product);
    appendPrice(info, product);

    if (product.status === 'out_of_stock') {
      info.appendChild(make('p', 'stock-status', 'Out of stock'));
    } else {
      info.appendChild(make('p', 'stock-status', 'In stock: ' + product.stock_quantity + ' available'));
    }

    var button = make('button', 'btn-primary add-to-cart', 'Add to Cart');
    button.type = 'button';
    button.dataset.addToCart = product.id;
    if (product.status !== 'active') button.disabled = true;
    info.appendChild(button);

    replaceChildren(container, [gallery, info]);
  }

  async function loadProductPage() {
    var status = document.getElementById('product-status');
    var container = document.getElementById('product-detail');
    if (!status || !container) return;

    var match = (window.location.pathname || '').match(/^\/products\/([^/]+)$/);
    if (!match) {
      status.textContent = 'Product not found.';
      return;
    }
    var id = decodeURIComponent(match[1]);
    status.textContent = 'Loading product...';

    var result;
    try {
      result = await apiRequest('/api/products/' + encodeURIComponent(id));
    } catch (e) {
      status.textContent = 'Could not load product. Please try again.';
      return;
    }

    if (!result.ok) {
      status.textContent = result.status === 404 ? 'Product not found.' : 'Could not load product. Please try again.';
      replaceChildren(container, []);
      return;
    }

    status.textContent = '';
    renderProductDetail(result.data);
    reloadingForExpiry = false;
    startCountdowns();
  }

  // ---- Cart and Add to Cart (Slice 3) ----

  async function addToCart(productId, button) {
    if (button) button.disabled = true;
    try {
      var result = await apiRequest('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify({ product_id: productId, quantity: 1 })
      });
      if (result.ok) {
        setCartCount(result.data.item_count || 0);
        showToast('Added to cart.');
      } else {
        showToast(firstError(result.data), true);
      }
    } catch (e) {
      showToast('Network error. Please try again.', true);
    } finally {
      if (button) button.disabled = false;
    }
  }

  function setCartStatus(message, isError) {
    var status = document.getElementById('cart-status');
    if (!status) return;
    status.textContent = message || '';
    status.className = 'status-message' + (isError ? ' error' : '');
  }

  function makeCartItem(item) {
    var article = make('article', 'cart-item');
    article.dataset.productId = item.product_id;
    if (item.status === 'removed') article.className += ' unavailable';
    if (item.product_image) {
      article.className += ' has-image';
      var img = document.createElement('img');
      img.src = item.product_image;
      img.alt = item.product_title;
      article.appendChild(img);
    }

    var info = make('div', 'cart-item-info');
    if (item.status === 'removed') {
      info.appendChild(make('h2', 'cart-item-title', item.product_title));
      info.appendChild(make('p', 'unavailable-message', item.message || 'No longer available'));
    } else {
      var link = make('a', 'cart-item-link');
      link.href = '/products/' + encodeURIComponent(item.product_id);
      link.appendChild(make('h2', 'cart-item-title', item.product_title));
      info.appendChild(link);

      if (item.price_changed) {
        info.appendChild(make(
          'p',
          'price-change',
          'Price changed from $' + item.previous_unit_price + ' to $' + item.unit_price
        ));
      }
      if (item.status === 'out_of_stock') {
        info.appendChild(make('p', 'stock-status', 'Out of stock'));
      }

      var unit = make('p', 'cart-unit-price', 'Unit price: $' + item.unit_price);
      if (item.has_offer) {
        unit.appendChild(document.createTextNode(' '));
        unit.appendChild(make('span', 'sale-badge', 'Sale'));
        unit.appendChild(document.createTextNode(' '));
        unit.appendChild(make('span', 'savings-badge', 'Save ' + (item.savings_percentage || 0) + '%'));
      }
      info.appendChild(unit);
      info.appendChild(make('p', 'line-total', 'Line total: $' + item.line_total));

      var qtyWrap = make('div', 'form-group cart-quantity');
      var inputId = 'qty-' + item.product_id;
      var label = document.createElement('label');
      label.htmlFor = inputId;
      label.textContent = 'Quantity';
      var input = document.createElement('input');
      input.type = 'number';
      input.id = inputId;
      input.min = '1';
      input.max = String(item.stock_quantity);
      input.value = String(item.quantity);
      input.dataset.quantityInput = item.product_id;
      input.setAttribute('aria-label', 'Quantity for ' + item.product_title);
      if (item.status === 'out_of_stock') input.disabled = true;
      qtyWrap.appendChild(label);
      qtyWrap.appendChild(input);
      info.appendChild(qtyWrap);

      var updateBtn = make('button', 'btn-secondary update-cart', 'Update quantity');
      updateBtn.type = 'button';
      updateBtn.dataset.updateCart = item.product_id;
      if (item.status === 'out_of_stock') updateBtn.disabled = true;
      info.appendChild(updateBtn);
    }

    var removeBtn = make('button', 'btn-secondary remove-btn', 'Remove');
    removeBtn.type = 'button';
    removeBtn.dataset.removeCart = item.product_id;
    removeBtn.setAttribute('aria-label', 'Remove ' + item.product_title + ' from cart');
    article.appendChild(info);
    article.appendChild(removeBtn);
    return article;
  }

  function renderCart(cart) {
    setCartCount(cart.item_count || 0);
    var empty = document.getElementById('cart-empty');
    var content = document.getElementById('cart-content');
    var list = document.getElementById('cart-items');
    if (!empty || !content || !list) return;

    var items = cart.items || [];
    if (items.length === 0) {
      empty.hidden = false;
      content.hidden = true;
      replaceChildren(list, []);
      return;
    }

    empty.hidden = true;
    content.hidden = false;
    replaceChildren(list, items.map(makeCartItem));
    document.getElementById('cart-subtotal').textContent = '$' + cart.subtotal;
    document.getElementById('cart-total').textContent = '$' + cart.total;

    var savedCents = Math.round((Number(cart.subtotal) - Number(cart.total)) * 100);
    var savings = document.getElementById('cart-savings');
    if (savedCents > 0) {
      savings.hidden = false;
      savings.textContent = 'You save $' + (savedCents / 100).toFixed(2) + ' with active offers.';
    } else {
      savings.hidden = true;
      savings.textContent = '';
    }
  }

  async function loadCartPage() {
    setCartStatus('Loading cart...', false);
    var result;
    try {
      result = await apiRequest('/api/cart');
    } catch (e) {
      setCartStatus('Could not load your cart. Please try again.', true);
      return;
    }
    if (!result.ok) {
      setCartStatus(result.data.message || 'Could not load your cart. Please try again.', true);
      return;
    }
    setCartStatus('', false);
    renderCart(result.data);
  }

  async function updateCartItem(productId, rawQuantity) {
    var result;
    try {
      result = await apiRequest('/api/cart/items/' + encodeURIComponent(productId), {
        method: 'PUT',
        body: JSON.stringify({ quantity: rawQuantity })
      });
    } catch (e) {
      setCartStatus('Network error. Please try again.', true);
      return;
    }
    if (result.ok) {
      setCartStatus('', false);
      renderCart(result.data);
      showToast('Cart updated.');
    } else {
      setCartStatus(firstError(result.data), true);
    }
  }

  async function removeCartItem(productId) {
    var result;
    try {
      result = await apiRequest('/api/cart/items/' + encodeURIComponent(productId), {
        method: 'DELETE'
      });
    } catch (e) {
      setCartStatus('Network error. Please try again.', true);
      return;
    }
    if (result.ok) {
      setCartStatus('', false);
      renderCart(result.data);
      showToast('Item removed.');
    } else {
      setCartStatus(firstError(result.data), true);
    }
  }

  // ---- Seller pages (Slice 4) ----

  var uploadedImageDataUrl = null;
  var editingProductId = null;
  var editingVersion = null;
  var existingImageUrl = null;

  function isSellerUser() {
    var user = getUser();
    return Boolean(user && user.role === 'seller' && getToken());
  }

  function showSellerDenied(message) {
    var denied = document.getElementById('seller-denied');
    var deniedMessage = document.getElementById('seller-denied-message');
    if (deniedMessage && message) deniedMessage.textContent = message;
    if (denied) denied.hidden = false;
  }

  function hideSellerDenied() {
    var denied = document.getElementById('seller-denied');
    if (denied) denied.hidden = true;
  }

  function setSellerStatus(elementId, message, isError) {
    var el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = message || '';
    el.className = 'status-message' + (isError ? ' error' : '');
  }

  function productStatusLabel(status) {
    if (status === 'out_of_stock') return 'Out of stock';
    if (status === 'removed') return 'Removed';
    return 'Active';
  }

  function makeSellerProduct(product) {
    var article = make(
      'article',
      'seller-product' + (product.status === 'removed' ? ' removed' : '')
    );
    article.dataset.productId = product.id;

    var info = make('div', 'seller-product-info');
    var heading = make('h3');
    if (product.status === 'removed') {
      heading.textContent = product.title;
    } else {
      var link = document.createElement('a');
      link.href = '/products/' + encodeURIComponent(product.id);
      link.textContent = product.title;
      heading.appendChild(link);
    }
    info.appendChild(heading);
    info.appendChild(make('p', 'product-category', product.category));

    var meta = make('p', 'seller-product-meta', 'Stock: ' + product.stock_quantity + ' ');
    meta.appendChild(make(
      'span',
      'status-badge ' + product.status,
      productStatusLabel(product.status)
    ));
    info.appendChild(meta);

    appendPrice(info, product);

    if (product.offer) {
      var offerLabel = product.offer.sale_price
        ? '$' + product.offer.sale_price
        : product.offer.discount_percentage + '% off';
      var offerState = product.offer.active ? 'active' : 'not active';
      info.appendChild(make(
        'p',
        'offer-summary',
        'Offer: ' + offerLabel + ' (' + offerState + ') from ' +
          formatDateTime(product.offer.start_time) + ' to ' +
          formatDateTime(product.offer.end_time)
      ));
    }

    if (product.status === 'removed') {
      var removedOn = product.removed_at ? 'Removed ' + formatDateTime(product.removed_at) + '. ' : '';
      var restoreBy = product.restorable_until
        ? 'Restorable until ' + formatDateTime(product.restorable_until)
        : '';
      info.appendChild(make('p', 'restore-note', (removedOn + restoreBy).trim() || 'Removed'));
    }

    var actions = make('div', 'seller-product-actions');
    if (product.status === 'removed') {
      var restoreButton = make('button', 'btn-primary restore-product', 'Restore');
      restoreButton.type = 'button';
      restoreButton.dataset.restoreProduct = product.id;
      restoreButton.setAttribute('aria-label', 'Restore ' + product.title);
      actions.appendChild(restoreButton);
    } else {
      var editLink = make('a', 'btn-secondary edit-product', 'Edit');
      editLink.href = '/seller/edit/' + encodeURIComponent(product.id);
      editLink.dataset.editProduct = product.id;
      editLink.setAttribute('aria-label', 'Edit ' + product.title);
      actions.appendChild(editLink);

      var removeButton = make('button', 'btn-secondary remove-product', 'Remove');
      removeButton.type = 'button';
      removeButton.dataset.removeProduct = product.id;
      removeButton.setAttribute('aria-label', 'Remove ' + product.title);
      actions.appendChild(removeButton);
    }

    article.appendChild(info);
    article.appendChild(actions);
    return article;
  }

  async function loadSellerPage() {
    var status = document.getElementById('seller-status');
    var section = document.getElementById('seller-products-section');
    if (!status || !section) return;

    if (!isSellerUser()) {
      var user = getUser();
      showSellerDenied(
        user && getToken()
          ? 'Seller access is required. Your account is registered as a buyer.'
          : 'Please log in with a seller account to manage products.'
      );
      section.hidden = true;
      status.textContent = '';
      return;
    }

    status.textContent = 'Loading your products...';
    var result;
    try {
      result = await apiRequest('/api/products/mine');
    } catch (e) {
      status.textContent = 'Could not load your products. Please try again.';
      return;
    }

    if (result.status === 401 || result.status === 403) {
      showSellerDenied(result.data.message || 'Seller access is required.');
      section.hidden = true;
      status.textContent = '';
      return;
    }
    if (!result.ok) {
      status.textContent = result.data.message || 'Could not load your products. Please try again.';
      return;
    }

    hideSellerDenied();
    status.textContent = '';
    section.hidden = false;
    var items = result.data.items || [];
    var list = document.getElementById('seller-products');
    var empty = document.getElementById('seller-empty');
    if (empty) empty.hidden = items.length > 0;
    if (list) replaceChildren(list, items.map(makeSellerProduct));
  }

  async function removeSellerProduct(productId, button) {
    var confirmed = window.confirm(
      'Remove this product? It will be hidden from shoppers and can be restored within 30 days.'
    );
    if (!confirmed) return;
    if (button) button.disabled = true;
    try {
      var result = await apiRequest('/api/products/' + encodeURIComponent(productId), {
        method: 'DELETE',
        body: JSON.stringify({ confirm: true })
      });
      if (result.ok) {
        showToast('Product removed.');
        await loadSellerPage();
      } else {
        showToast(firstError(result.data), true);
      }
    } catch (e) {
      showToast('Network error. Please try again.', true);
    } finally {
      if (button) button.disabled = false;
    }
  }

  async function restoreSellerProduct(productId, button) {
    if (button) button.disabled = true;
    try {
      var result = await apiRequest(
        '/api/products/' + encodeURIComponent(productId) + '/restore',
        { method: 'POST' }
      );
      if (result.ok) {
        showToast('Product restored.');
        await loadSellerPage();
      } else {
        showToast(firstError(result.data), true);
      }
    } catch (e) {
      showToast('Network error. Please try again.', true);
    } finally {
      if (button) button.disabled = false;
    }
  }

  function productFormField(form, selector) {
    var el = form.querySelector(selector);
    return el ? el.value : '';
  }

  function setProductFormField(id, value) {
    var el = document.getElementById(id);
    if (el) el.value = value === undefined || value === null ? '' : String(value);
  }

  function padTwo(value) {
    return String(value).padStart(2, '0');
  }

  function toDateTimeLocalValue(iso) {
    if (!iso) return '';
    var date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.getFullYear() + '-' + padTwo(date.getMonth() + 1) + '-' + padTwo(date.getDate()) +
      'T' + padTwo(date.getHours()) + ':' + padTwo(date.getMinutes());
  }

  function toIsoOrRaw(value) {
    if (!value) return '';
    var date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toISOString();
  }

  function updateImagePreview(src) {
    var preview = document.getElementById('image-preview');
    if (!preview) return;
    if (src) {
      preview.src = src;
      preview.hidden = false;
    } else {
      preview.removeAttribute('src');
      preview.hidden = true;
    }
  }

  function setImageFileStatus(message, isError) {
    var el = document.getElementById('image-file-status');
    if (!el) return;
    el.textContent = message || '';
    el.className = 'status-message' + (isError ? ' error' : '');
  }

  function fillProductForm(product) {
    var form = document.getElementById('product-form');
    if (form) {
      var formError = form.querySelector('.form-error');
      if (formError) { formError.textContent = ''; formError.hidden = true; }
    }
    if (!product) {
      editingVersion = null;
      existingImageUrl = null;
      uploadedImageDataUrl = null;
      setProductFormField('product-title', '');
      setProductFormField('product-description', '');
      setProductFormField('product-category', '');
      setProductFormField('product-price', '');
      setProductFormField('product-stock', '');
      setProductFormField('image-url', '');
      setProductFormField('offer-sale-price', '');
      setProductFormField('offer-discount', '');
      setProductFormField('offer-start', '');
      setProductFormField('offer-end', '');
      var fileInput = document.getElementById('image-file');
      if (fileInput) fileInput.value = '';
      updateImagePreview('');
      setImageFileStatus('', false);
      return;
    }

    editingVersion = product.version;
    existingImageUrl = product.images && product.images[0] ? product.images[0] : null;
    uploadedImageDataUrl = null;
    setProductFormField('product-title', product.title);
    setProductFormField('product-description', product.description);
    setProductFormField('product-category', product.category);
    setProductFormField('product-price', product.regular_price);
    setProductFormField('product-stock', product.stock_quantity);
    setProductFormField('image-url', existingImageUrl || '');
    setProductFormField('offer-sale-price', product.offer && product.offer.sale_price ? product.offer.sale_price : '');
    setProductFormField('offer-discount', product.offer && product.offer.discount_percentage ? product.offer.discount_percentage : '');
    setProductFormField('offer-start', product.offer ? toDateTimeLocalValue(product.offer.start_time) : '');
    setProductFormField('offer-end', product.offer ? toDateTimeLocalValue(product.offer.end_time) : '');
    var file = document.getElementById('image-file');
    if (file) file.value = '';
    updateImagePreview(existingImageUrl);
    setImageFileStatus('', false);
  }

  function readProductPayload(form) {
    var imageUrl = productFormField(form, '#image-url').trim();
    var images = [];
    if (uploadedImageDataUrl) {
      images.push(uploadedImageDataUrl);
    } else if (imageUrl) {
      images.push(imageUrl);
    } else if (editingProductId && existingImageUrl) {
      images.push(existingImageUrl);
    }

    var salePrice = productFormField(form, '#offer-sale-price').trim();
    var discount = productFormField(form, '#offer-discount').trim();
    var start = productFormField(form, '#offer-start').trim();
    var end = productFormField(form, '#offer-end').trim();
    var offer = null;
    if (salePrice || discount || start || end) {
      offer = {};
      if (salePrice) offer.sale_price = salePrice;
      if (discount) offer.discount_percentage = discount;
      if (start) offer.start_time = toIsoOrRaw(start);
      if (end) offer.end_time = toIsoOrRaw(end);
    }

    var payload = {
      title: productFormField(form, '#product-title'),
      description: productFormField(form, '#product-description'),
      category: productFormField(form, '#product-category'),
      price: productFormField(form, '#product-price'),
      stock_quantity: productFormField(form, '#product-stock'),
      images: images,
      offer: offer
    };
    if (editingProductId) payload.version = editingVersion;
    return payload;
  }

  function handleImageFileChange(input) {
    var file = input.files && input.files[0];
    if (!file) return;
    var allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    if (allowed.indexOf(file.type) < 0) {
      setImageFileStatus('Please choose a PNG, JPEG, WebP or GIF image.', true);
      input.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setImageFileStatus('Each image must be 2 MB or smaller', true);
      input.value = '';
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      uploadedImageDataUrl = String(reader.result || '');
      setProductFormField('image-url', '');
      updateImagePreview(uploadedImageDataUrl);
      setImageFileStatus('Image selected: ' + file.name, false);
    };
    reader.onerror = function () {
      setImageFileStatus('Could not read the selected image. Please try another file.', true);
    };
    reader.readAsDataURL(file);
  }

  async function handleProductSubmit(event) {
    event.preventDefault();
    var form = event.currentTarget;
    clearMessages(form);

    var payload = readProductPayload(form);
    var isEdit = Boolean(editingProductId);
    var url = isEdit
      ? '/api/products/' + encodeURIComponent(editingProductId)
      : '/api/products';

    var result;
    try {
      result = await apiRequest(url, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      });
    } catch (e) {
      showFormMessage(form, '.form-error', 'Network error. Please try again.');
      return;
    }

    if (result.ok) {
      if (isEdit) {
        editingVersion = result.data.version;
        existingImageUrl = result.data.images && result.data.images[0] ? result.data.images[0] : existingImageUrl;
        showFormMessage(form, '.form-success', 'Product saved.');
        showToast('Product saved.');
      } else {
        showFormMessage(form, '.form-success', 'Product added.');
        showToast('Product added.');
        form.reset();
        uploadedImageDataUrl = null;
        existingImageUrl = null;
        updateImagePreview('');
        setImageFileStatus('', false);
      }
      return;
    }

    if (result.status === 409 && result.data.current) {
      fillProductForm(result.data.current);
      showFormMessage(
        form,
        '.form-error',
        (result.data.message || 'This product was changed by another edit.') +
          ' The latest values have been loaded for review. Please review and save again.'
      );
      return;
    }

    if (result.status === 400 && result.data.errors) {
      showFieldErrors(form, result.data.errors);
      var visibleErrors = form.querySelectorAll('.field-error:not([hidden])');
      if (visibleErrors.length === 0) {
        showFormMessage(form, '.form-error', result.data.message || 'Please correct the errors below.');
      }
      return;
    }

    if (result.status === 401 || result.status === 403) {
      showSellerDenied(result.data.message || 'Seller access is required.');
      var section = document.getElementById('seller-edit-section');
      if (section) section.hidden = true;
      return;
    }

    showFormMessage(form, '.form-error', firstError(result.data));
  }

  async function loadSellerEditPage() {
    var status = document.getElementById('seller-edit-status');
    var section = document.getElementById('seller-edit-section');
    var heading = document.getElementById('product-form-heading');
    if (!status || !section || !heading) return;

    var form = document.getElementById('product-form');
    if (form && !form._sellerWired) {
      form._sellerWired = true;
      form.addEventListener('submit', handleProductSubmit);
    }
    var fileInput = document.getElementById('image-file');
    if (fileInput && !fileInput._sellerWired) {
      fileInput._sellerWired = true;
      fileInput.addEventListener('change', function () {
        handleImageFileChange(fileInput);
      });
    }

    var pathname = window.location.pathname || '';
    var match = pathname.match(/^\/seller\/edit\/([^/]+)$/);
    if (!match) {
      status.textContent = 'Product not found.';
      section.hidden = true;
      return;
    }
    var routeId = decodeURIComponent(match[1]);
    editingProductId = routeId === 'new' ? null : routeId;

    if (!isSellerUser()) {
      showSellerDenied(
        getUser() && getToken()
          ? 'Seller access is required to add or edit products.'
          : 'Please log in with a seller account to add or edit products.'
      );
      section.hidden = true;
      status.textContent = '';
      return;
    }

    hideSellerDenied();
    section.hidden = false;

    if (!editingProductId) {
      heading.textContent = 'Add Product';
      document.title = 'Add Product - Shopline';
      status.textContent = '';
      fillProductForm(null);
      return;
    }

    heading.textContent = 'Edit Product';
    document.title = 'Edit Product - Shopline';
    status.textContent = 'Loading product...';

    var result;
    try {
      result = await apiRequest('/api/products/mine/' + encodeURIComponent(editingProductId));
    } catch (e) {
      status.textContent = 'Could not load product. Please try again.';
      return;
    }

    if (!result.ok) {
      status.textContent = result.status === 403
        ? 'You can only edit your own products'
        : (result.data.message || 'Product not found.');
      section.hidden = true;
      return;
    }

    status.textContent = '';
    fillProductForm(result.data);
  }

  // ---- Interactive spotlight effects (Slice 5) ----

  var SPOTLIGHT_SELECTOR = 'a, button, .btn-primary, .btn-secondary, .product-card, .offers-section, .seller-product, .cart-item';

  function prefersReducedMotion() {
    try {
      return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
      return false;
    }
  }

  function isDisabledSpotlightTarget(el) {
    if (!el) return true;
    if (el.disabled) return true;
    if (el.getAttribute && el.getAttribute('aria-disabled') === 'true') return true;
    return false;
  }

  function spotlightTargetFrom(target) {
    if (!target || !target.closest) return null;
    var el = target.closest(SPOTLIGHT_SELECTOR);
    if (!el || isDisabledSpotlightTarget(el)) return null;
    return el;
  }

  function positionSpotlight(el, clientX, clientY) {
    var x = Number(clientX);
    var y = Number(clientY);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    var rect = el.getBoundingClientRect();
    var localX = x - rect.left;
    var localY = y - rect.top;
    if (rect.width > 0) localX = Math.max(0, Math.min(rect.width, localX));
    if (rect.height > 0) localY = Math.max(0, Math.min(rect.height, localY));
    el.style.setProperty('--spot-x', localX + 'px');
    el.style.setProperty('--spot-y', localY + 'px');
  }

  document.addEventListener('pointermove', function (event) {
    if (prefersReducedMotion()) return;
    var el = spotlightTargetFrom(event.target);
    if (!el) return;
    positionSpotlight(el, event.clientX, event.clientY);
  });

  document.addEventListener('pointerdown', function (event) {
    var el = spotlightTargetFrom(event.target);
    if (!el) return;
    if (!prefersReducedMotion()) {
      positionSpotlight(el, event.clientX, event.clientY);
    }
    if (event.pointerType && event.pointerType !== 'mouse') {
      el.classList.add('is-pressed');
      if (el._pressTimer) window.clearTimeout(el._pressTimer);
      el._pressTimer = window.setTimeout(function () {
        el.classList.remove('is-pressed');
        el._pressTimer = null;
      }, 220);
    }
  });

  function releasePress(event) {
    var el = spotlightTargetFrom(event.target);
    if (!el) return;
    el.classList.remove('is-pressed');
    if (el._pressTimer) {
      window.clearTimeout(el._pressTimer);
      el._pressTimer = null;
    }
  }

  document.addEventListener('pointerup', releasePress);
  document.addEventListener('pointercancel', releasePress);

  wireSignup();
  wireLogin();
  wireHomePage();

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var addButton = target.closest('[data-add-to-cart]');
    if (addButton) {
      event.preventDefault();
      if (!addButton.disabled) addToCart(addButton.dataset.addToCart, addButton);
      return;
    }

    var updateButton = target.closest('[data-update-cart]');
    if (updateButton) {
      var updateId = updateButton.dataset.updateCart;
      var input = document.querySelector('[data-quantity-input="' + updateId + '"]');
      updateCartItem(updateId, input ? input.value : '');
      return;
    }

    var removeButton = target.closest('[data-remove-cart]');
    if (removeButton) {
      removeCartItem(removeButton.dataset.removeCart);
      return;
    }

    var removeProductButton = target.closest('[data-remove-product]');
    if (removeProductButton) {
      event.preventDefault();
      if (!removeProductButton.disabled) {
        removeSellerProduct(removeProductButton.dataset.removeProduct, removeProductButton);
      }
      return;
    }

    var restoreProductButton = target.closest('[data-restore-product]');
    if (restoreProductButton) {
      event.preventDefault();
      if (!restoreProductButton.disabled) {
        restoreSellerProduct(restoreProductButton.dataset.restoreProduct, restoreProductButton);
      }
    }
  });

  document.addEventListener('DOMContentLoaded', function () {
    var page = document.body && document.body.dataset.page;
    if (page === 'logout') {
      handleLogoutPage();
      return;
    }
    renderHeader();
    if (page === 'home') {
      loadHomePage();
      refreshCartCount();
    } else if (page === 'product') {
      loadProductPage();
      refreshCartCount();
    } else if (page === 'cart') {
      loadCartPage();
    } else if (page === 'seller') {
      loadSellerPage();
      refreshCartCount();
    } else if (page === 'seller-edit') {
      loadSellerEditPage();
      refreshCartCount();
    } else {
      refreshCartCount();
    }
  });
})();
