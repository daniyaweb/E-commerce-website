(function () {
  'use strict';

  //  CONSTANTS

  const PRODUCTS_URL = 'products.json';
  const LS_CART_KEY = 'cart';
  const LS_SAVED_KEY = 'savedForLater';
  const COUPON_CODE = 'SAVE60';
  const COUPON_AMOUNT = 60.00;
  const TAX_AMOUNT = 14.00;
  const MAX_QTY = 99;


  const productCatalog = {};   // id -> product object from products.json

  const cartState = {
    items: [],          // [{ id, quantity }]
    savedItems: [],          // [{ id }]
    coupon: null         // null | string (applied code)
  };

  //  LOCAL STORAGE PERSISTENCE

  function saveCartToStorage() {
    try {
      localStorage.setItem(LS_CART_KEY, JSON.stringify(cartState.items));
      localStorage.setItem(LS_SAVED_KEY, JSON.stringify(cartState.savedItems));
    } catch (e) { /* storage unavailable – silently ignore */ }
  }

  function loadCartFromStorage() {
    try {
      const rawCart = localStorage.getItem(LS_CART_KEY);
      const rawSaved = localStorage.getItem(LS_SAVED_KEY);



      if (rawCart) cartState.items = JSON.parse(rawCart);
    } catch (e) {
      cartState.items = [];
      cartState.savedItems = [];
    }
  }

  //  PRODUCT LOOKUP

  /** Return the product object for the given id, or null. */
  function getProduct(id) {
    return productCatalog[id] || null;
  }

  //  HELPERS

  function fmt(n) {
    return '$' + Number(n).toFixed(2);
  }

  function calcSubtotal() {
    return cartState.items.reduce(function (sum, entry) {
      const product = getProduct(entry.id);
      if (!product) return sum;
      return sum + product.price * entry.quantity;

    }, 0);
  }

  function calcDiscount() {
    return cartState.coupon ? COUPON_AMOUNT : 0;
  }

  function calcTotal() {
    return Math.max(0, calcSubtotal() - calcDiscount() + TAX_AMOUNT);
  }

  function escHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  //  SEED - populate cart with sample products on first visit
  //  so the page is not blank out of the box.
  //  Only runs when localStorage has no cart data yet.


  function seedCartIfEmpty() {
    if (cartState.items.length > 0 || cartState.savedItems.length > 0) return;

    // Use real IDs that exist in products.json
    const allIds = Object.keys(productCatalog).map(Number);
    if (allIds.length === 0) return;

    // Add up to 3 cart items
    cartState.items = allIds.slice(0, 3).map(function (id, i) {
      return { id: id, quantity: i === 0 ? 9 : i === 1 ? 3 : 1 };
    });

    // Add up to 4 saved items from the remaining products
    cartState.savedItems = allIds.slice(3, 7).map(function (id) {
      return { id: id };
    });

    saveCartToStorage();
  }

  //  RENDER CART ITEMS

  function renderCartItems() {
    const container = document.getElementById('cartItems');
    const emptyEl = document.getElementById('cartEmpty');
    const actionsEl = document.getElementById('cartActions');
    const heading = document.getElementById('cartHeading');

    if (!container) return;

    if (heading) {
      heading.textContent = 'My cart (' + cartState.items.length + ')';
    }

    // Filter out entries whose product no longer exists in the catalog

    cartState.items = cartState.items.filter(function (entry) {
      return getProduct(entry.id) !== null;
    });


    if (cartState.items.length === 0) {
      container.innerHTML = '';
      container.hidden = true;
      if (emptyEl) emptyEl.hidden = false;
      if (actionsEl) actionsEl.style.display = 'none';
      return;
    }

    container.hidden = false;
    if (emptyEl) emptyEl.hidden = true;
    if (actionsEl) actionsEl.style.display = '';

    let html = '';

    cartState.items.forEach(function (entry) {
      const product = getProduct(entry.id);
      const lineTotal = product.price * entry.quantity;


      html += '<article class="cart-item" data-id="' + entry.id + '">';

      // Image
      html += '<div class="cart-item__img-wrap">';
      html += '<img src="' + escHtml(product.image) + '" alt="' + escHtml(product.name) + '" class="cart-item__img" loading="lazy" />';
      html += '</div>';

      // Body
      html += '<div class="cart-item__body">';
      html += '<p class="cart-item__name">' + escHtml(product.name) + '</p>';

      // Optional: brand as "seller" surrogate
      if (product.brand) {
        html += '<p class="cart-item__seller">Brand: ' + escHtml(product.brand) + '</p>';
      }

      // Optional: condition / category as attributes
      const attrParts = [];
      if (product.condition) attrParts.push('Condition: ' + product.condition);
      if (product.category) attrParts.push('Category: ' + product.category);
      if (attrParts.length) {
        html += '<p class="cart-item__attrs">' + escHtml(attrParts.join(',  ')) + '</p>';
      }

      html += '<div class="cart-item__row-actions">';
      html += '<button class="cart-item__remove" data-action="remove" data-id="' + entry.id + '">Remove</button>';
      html += '<button class="cart-item__save"   data-action="save"   data-id="' + entry.id + '">Save for later</button>';
      html += '</div>';
      html += '</div>';

      // Right: price + qty
      html += '<div class="cart-item__right">';
      html += '<span class="cart-item__price">' + fmt(lineTotal) + '</span>';
      html += '<div class="qty-selector">';
      html += '<button class="qty-selector__btn" data-action="decrement" data-id="' + entry.id + '" aria-label="Decrease quantity"' + (entry.quantity <= 1 ? ' disabled' : '') + '>−</button>';
      html += '<input type="number" class="qty-selector__val" value="' + entry.quantity + '" min="1" max="' + MAX_QTY + '" data-id="' + entry.id + '" aria-label="Quantity" readonly />';
      html += '<button class="qty-selector__btn" data-action="increment" data-id="' + entry.id + '" aria-label="Increase quantity"' + (entry.quantity >= MAX_QTY ? ' disabled' : '') + '>+</button>';
      html += '</div>';
      html += '</div>';

      html += '</article>';
    });

    container.innerHTML = html;
    bindCartItemEvents();
  }

  //  BIND CART ITEM EVENTS

  function bindCartItemEvents() {
    const container = document.getElementById('cartItems');
    if (!container) return;

    container.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const id = parseInt(btn.getAttribute('data-id'), 10);

      if (action === 'remove') removeItem(id);
      if (action === 'save') saveForLater(id);
      if (action === 'increment') changeQty(id, 1);
      if (action === 'decrement') changeQty(id, -1);
    });
  }

  //  QUANTITY

  function changeQty(id, delta) {
    const entry = cartState.items.find(function (i) { return i.id === id; });
    if (!entry) return;
    let newQty = entry.quantity + delta;
    if (newQty < 1) newQty = 1;
    if (newQty > MAX_QTY) newQty = MAX_QTY;
    entry.quantity = newQty;
    saveCartToStorage();
    renderCartItems();
    renderSummary();
  }

  //  REMOVE ITEM

  function removeItem(id) {
    cartState.items = cartState.items.filter(function (i) { return i.id !== id; });
    saveCartToStorage();
    renderCartItems();
    renderSummary();
  }

  //  REMOVE ALL

  function removeAll() {
    cartState.items = [];
    saveCartToStorage();
    renderCartItems();
    renderSummary();
  }

  //  SAVE FOR LATER

  function saveForLater(id) {
    const idx = cartState.items.findIndex(function (i) { return i.id === id; });
    if (idx === -1) return;

    // Move to saved (store only the id)
    cartState.savedItems.push({ id: id });
    cartState.items.splice(idx, 1);

    saveCartToStorage();
    renderCartItems();
    renderSummary();
    renderSavedItems();
    renderRelatedProducts();
    if (!Object.keys(productCatalog).length) return;
  }

  //  MOVE BACK TO CART

  function moveToCart(id) {
    const idx = cartState.savedItems.findIndex(function (i) { return i.id === id; });
    if (idx === -1) return;

    // Add back to cart with quantity 1
    cartState.items.push({ id: id, quantity: 1 });
    cartState.savedItems.splice(idx, 1);

    saveCartToStorage();
    renderCartItems();
    renderSummary();
    renderSavedItems();
    renderRelatedProducts();
    if (!Object.keys(productCatalog).length) return;
  }

  //  RENDER SAVED ITEMS

  function renderSavedItems() {
    const grid = document.getElementById('savedGrid');
    const section = document.getElementById('savedSection');
    if (!grid) return;

    // Filter out saved entries whose product no longer exists
    cartState.savedItems = cartState.savedItems.filter(function (entry) {
      return !!getProduct(entry.id);
    });

    if (cartState.savedItems.length === 0) {
      if (section) section.style.display = 'none';
      return;
    }
    if (section) section.style.display = '';

    let html = '';
    cartState.savedItems.forEach(function (entry) {
      const product = getProduct(entry.id);

      html += '<article class="saved-card" data-id="' + entry.id + '">';
      html += '<div class="saved-card__img-wrap">';
      html += '<img src="' + escHtml(product.image) + '" alt="' + escHtml(product.name) + '" class="saved-card__img" loading="lazy" />';
      html += '</div>';
      html += '<div class="saved-card__body">';
      html += '<p class="saved-card__price">' + fmt(product.price) + '</p>';
      html += '<p class="saved-card__name">' + escHtml(product.name) + '</p>';
      html += '<div class="saved-card__actions">';
      html += '<button class="btn--move-to-cart" data-action="move" data-id="' + entry.id + '">';
      html += '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">';
      html += '<path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
      html += '<line x1="3" y1="6" x2="21" y2="6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>';
      html += '<path d="M16 10a4 4 0 01-8 0" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
      html += '</svg>';
      html += 'Move to cart';
      html += '</button>';
      html += '</div>';
      html += '</div>';
      html += '</article>';
    });

    grid.innerHTML = html;

    grid.querySelectorAll('[data-action="move"]').forEach(function (btn) {
      btn.addEventListener('click', function () {


        const id = parseInt(btn.getAttribute('data-id'), 10);
        moveToCart(id);
      });
    });
  }

  //  RENDER SUMMARY

  function renderSummary() {
    const sub = calcSubtotal();
    const discount = calcDiscount();
    const total = calcTotal();

    const elSub = document.getElementById('summarySubtotal');
    const elDisc = document.getElementById('summaryDiscount');
    const elTax = document.getElementById('summaryTax');
    const elTot = document.getElementById('summaryTotal');

    if (elSub) elSub.textContent = fmt(sub);
    if (elDisc) elDisc.textContent = '- ' + fmt(discount);
    if (elTax) elTax.textContent = '+ ' + fmt(TAX_AMOUNT);
    if (elTot) elTot.textContent = fmt(total);

    // Show/hide discount row depending on active coupon
    const discRow = elDisc ? elDisc.closest('.summary-box__row') : null;
    if (discRow) discRow.style.display = discount > 0 ? '' : 'none';
  }

  //  COUPON

  function initCoupon() {
    const applyBtn = document.getElementById('applyCouponBtn');
    const input = document.getElementById('couponInput');
    const msg = document.getElementById('couponMsg');
    if (!applyBtn || !input) return;

    applyBtn.addEventListener('click', function () {
      const code = input.value.trim().toUpperCase();
      if (!code) return;

      if (code === COUPON_CODE) {
        cartState.coupon = code;
        input.disabled = true;
        applyBtn.disabled = true;
        applyBtn.style.opacity = '0.5';
        if (msg) {
          msg.textContent = 'Coupon applied! You saved ' + fmt(COUPON_AMOUNT) + '.';
          msg.className = 'coupon-box__msg coupon-box__msg--success';
          msg.hidden = false;
        }
      } else {
        cartState.coupon = null;
        if (msg) {
          msg.textContent = 'Invalid coupon code. Try ' + COUPON_CODE + '.';
          msg.className = 'coupon-box__msg coupon-box__msg--error';
          msg.hidden = false;
        }
      }
      renderSummary();
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') applyBtn.click();
    });
  }

  //  REMOVE ALL BUTTON

  function initRemoveAll() {
    const btn = document.getElementById('removeAllBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (cartState.items.length === 0) return;
      removeAll();
    });
  }

  //  SHOW LOAD ERROR

  function showLoadError() {
    const container = document.getElementById('cartItems');
    if (container) {
      container.innerHTML = '<p style="padding:24px;color:#8b96a5;text-align:center;">Could not load product data. Please refresh the page.</p>';
      container.hidden = false;
    }
    const emptyEl = document.getElementById('cartEmpty');
    if (emptyEl) emptyEl.hidden = true;
  }

  function renderRelatedProducts() {
    const grid = document.getElementById('relatedGrid');
    if (!grid) return;

    const cartIds = cartState.items.map(function (i) { return i.id; });

    const picks = Object.values(productCatalog)
      .filter(function (p) {
        return cartIds.indexOf(p.id) === -1;
      })
      .slice(0, 6);

    grid.innerHTML = picks.map(function (p) {
      return `
      <a href="product-detail.html?id=${p.id}" class="related-card">
        <div class="related-card__img-wrap">
          <img src="${p.image}" alt="${p.name}" class="related-card__img" loading="lazy" />
        </div>
        <p class="related-card__name">${p.name}</p>
        <p class="related-card__price">$${Number(p.price).toFixed(2)}</p>
      </a>
    `;
    }).join('');
  }

  //  INIT

  document.addEventListener('DOMContentLoaded', function () {

    // 1. Load cart state from localStorage (ids + quantities only)
    loadCartFromStorage();

    // 2. Fetch product catalog – json
    fetch(PRODUCTS_URL)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (products) {
        if (!Array.isArray(products)) throw new Error('Invalid products.json format');

        // Build a fast lookup map: id -> product
        products.forEach(function (p) {
          productCatalog[p.id] = p;
        });

        // 3. Seed demo items on the very first visit (empty storage)
        seedCartIfEmpty();

        // 4. Render everything
        renderCartItems();
        renderSummary();
        renderSavedItems();
        initCoupon();
        initRemoveAll();
        renderRelatedProducts();
      })
      .catch(function (err) {
        console.error('[cart] Failed to load products.json:', err.message);
        showLoadError();
      });

  });

})();
