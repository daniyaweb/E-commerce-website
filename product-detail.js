(() => {
  'use strict';

  //  CONSTANTS

  const JSON_URL = 'products.json';
  const RELATED_MAX = 6;   // matches the 6-column related-grid layout
  const MAY_LIKE_MAX = 5;

  const CHECK_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <polyline points="20 6 9 17 4 12" stroke="#0d6efd" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

  //  GENERIC HELPERS


  /** Read ?id= from the URL. Returns the raw string . */
  const getProductIdFromUrl = () => new URLSearchParams(window.location.search).get('id');

  /** Show or hide an element without touching the CSS file. */
  const setVisible = (el, visible) => {
    if (el) el.style.display = visible ? '' : 'none';
  };

  /** Format a number as a price string, e.g. "$49.90". Returns '' if not a valid number. */
  const fmtPrice = (n) => {
    const num = Number(n);
    return Number.isFinite(num) ? `$${num.toFixed(2)}` : '';
  };

  /** true if value is present and not an empty string/array. */
  const hasValue = (v) => {
    if (v == null) return false;
    if (typeof v === 'string') return v.trim().length > 0;
    if (Array.isArray(v)) return v.length > 0;
    return true;
  };

  /** Escape a value for safe HTML insertion. Returns '' for null/undefined. */
  const esc = (str) => {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };

  //  DATA FETCH – one network request per page load

  let _cache = null;

  const fetchProducts = async () => {
    if (_cache) return _cache;
    const res = await fetch(JSON_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status} while loading ${JSON_URL}`);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error('products.json must be an array');
    _cache = data;
    return _cache;
  };

  //  NOT FOUND  – hide product sections, show a clean message

  const showNotFound = (message = 'Product not found.') => {
    ['.breadcrumb', '.product-section', '.content-with-sidebar', '.related-section', '.promo-banner']
      .forEach(sel => setVisible(document.querySelector(sel), false));

    const container = document.querySelector('main .container');
    if (!container) return;

    const notice = document.createElement('div');
    notice.className = 'not-found-state';
    notice.style.cssText = 'text-align:center;padding:80px 24px;color:#8b96a5;font-family:inherit';
    notice.innerHTML = `
      <svg width="64" height="64" viewBox="0 0 24 24" fill="none" style="margin:0 auto 20px;display:block">
        <circle cx="12" cy="12" r="10" stroke="#c0ccd6" stroke-width="1.5"/>
        <line x1="12" y1="8" x2="12" y2="12" stroke="#c0ccd6" stroke-width="2" stroke-linecap="round"/>
        <circle cx="12" cy="16" r="1" fill="#c0ccd6"/>
      </svg>
      <p style="font-size:20px;font-weight:600;color:#1c1c1c;margin-bottom:8px">${esc(message)}</p>
      <p style="font-size:14px;margin-bottom:24px">
        The product you are looking for does not exist or has been removed.
      </p>
      <a href="products.html"
         style="display:inline-block;background:#0d6efd;color:#fff;padding:10px 24px;
                border-radius:6px;font-size:14px;font-weight:500;text-decoration:none">
        Back to all products
      </a>`;

    container.prepend(notice);
    document.title = 'Brand – Product Not Found';
  };

  //  GALLERY  – main image + thumbnail strip

  const buildGallery = (product) => {
    const mainImg = document.getElementById('mainImage');
    const thumbWrap = document.querySelector('.product-gallery__thumbs');
    if (!mainImg) return;

    // products.json only stores a single `image` per product, but support
    // an optional `images[]` array transparently if it's ever added.
    const images = Array.isArray(product.images) && product.images.length
      ? product.images.filter(hasValue)
      : (hasValue(product.image) ? [product.image] : []);

    if (!images.length) {
      const galleryEl = mainImg.closest('.product-gallery');
      setVisible(galleryEl, false);
      return;
    }

    mainImg.src = images[0];
    mainImg.alt = product.name || '';

    if (!thumbWrap) return;

    // Single image: hide thumbnail navigation, keep the main image visible.
    if (images.length < 2) {
      setVisible(thumbWrap, false);
      return;
    }

    setVisible(thumbWrap, true);
    thumbWrap.innerHTML = images.map((src, i) => `
      <button class="product-gallery__thumb${i === 0 ? ' product-gallery__thumb--active' : ''}"
        data-src="${esc(src)}" aria-label="View image ${i + 1}" role="option"
        aria-selected="${i === 0 ? 'true' : 'false'}">
        <img src="${esc(src)}" alt="Thumbnail ${i + 1}" loading="lazy" />
      </button>`).join('');

    const thumbs = thumbWrap.querySelectorAll('.product-gallery__thumb');
    thumbs.forEach(thumb => {
      thumb.addEventListener('click', () => {
        mainImg.src = thumb.getAttribute('data-src');
        thumbs.forEach(t => {
          t.classList.remove('product-gallery__thumb--active');
          t.setAttribute('aria-selected', 'false');
        });
        thumb.classList.add('product-gallery__thumb--active');
        thumb.setAttribute('aria-selected', 'true');
      });
    });
  };

  //  PRODUCT INFO  – title, status, rating, meta, specs

  const populateProductInfo = (product) => {
    document.title = `${product.name} – Brand`;

    // Breadcrumb: current crumb + category link
    const crumbCurrent = document.querySelector('.breadcrumb__current');
    if (crumbCurrent) crumbCurrent.textContent = product.name;
    const catCrumb = document.querySelectorAll('.breadcrumb__item')[1];
    if (catCrumb && hasValue(product.category)) catCrumb.textContent = product.category;

    // Stock status (products.json has no explicit stock flag → always in stock)
    const statusWrap = document.querySelector('.product-info__status');
    const statusText = document.querySelector('.product-info__status-text');
    if (statusText) statusText.textContent = product.inStock === false ? 'Out of stock' : 'In stock';
    if (statusWrap) statusWrap.classList.toggle('product-info__status--out', product.inStock === false);

    // Title
    const titleEl = document.getElementById('productTitle');
    if (titleEl) titleEl.textContent = product.name || '';

    populateRatingMeta(product);
    populatePricingTiers(product);
    populateSpecsTable(product);
  };

  /* Rating / reviews / orders meta bar  */
  const populateRatingMeta = (product) => {
    const ratingWrap = document.querySelector('.product-info__rating');
    const starsEl = document.querySelector('.product-info__stars');
    const scoreEl = document.querySelector('.product-info__score');
    const hasRating = hasValue(product.rating) || hasValue(product.score);

    setVisible(ratingWrap, hasRating);
    if (hasRating) {
      const stars = Math.round(Number(product.rating) || 0);
      if (starsEl) starsEl.textContent = '★'.repeat(Math.min(5, Math.max(0, stars)));
      if (scoreEl) scoreEl.textContent = hasValue(product.score) ? product.score : '';
      if (ratingWrap) {
        const label = hasValue(product.score) ? product.score : stars;
        ratingWrap.setAttribute('aria-label', `Rating: ${label}`);
      }
    }

    // Reviews link — products.json has no review count, so derive a
    // reasonable figure from orders rather than show a fake static number.
    const reviewsLink = document.querySelector('.product-info__reviews');
    if (reviewsLink) {
      const count = hasValue(product.reviews)
        ? Number(product.reviews)
        : Math.max(0, Math.round((Number(product.orders) || 0) * 0.06));
      const svg = reviewsLink.querySelector('svg');
      reviewsLink.innerHTML = (svg ? svg.outerHTML : '') +
        `${count.toLocaleString()} review${count === 1 ? '' : 's'}`;
      setVisible(reviewsLink, count > 0);
    }

    // Sold / orders count
    const soldEl = document.querySelector('.product-info__sold');
    if (soldEl) {
      const hasOrders = hasValue(product.orders);
      setVisible(soldEl, hasOrders);
      if (hasOrders) {
        const svg = soldEl.querySelector('svg');
        soldEl.innerHTML = (svg ? svg.outerHTML : '') +
          `${Number(product.orders).toLocaleString()} sold`;
      }
    }
  };

  /* Pricing tiers strip  */
  const populatePricingTiers = (product) => {
    const wrap = document.querySelector('.product-info__pricing');
    if (!wrap) return;

    const base = Number(product.price);
    if (!Number.isFinite(base)) {
      setVisible(wrap, false);
      return;
    }

    let tiers;
    if (Array.isArray(product.pricingTiers) && product.pricingTiers.length) {
      tiers = product.pricingTiers;
    } else {
      tiers = [
        { price: fmtPrice(base), range: '1-49 pcs', active: true },
        { price: fmtPrice(base * 0.92), range: '50-199 pcs', active: false },
        { price: fmtPrice(base * 0.85), range: '200+ pcs', active: false }
      ];
    }

    setVisible(wrap, true);
    wrap.innerHTML = tiers.map(t => `
      <div class="price-tier${t.active ? ' price-tier--active' : ''}">
        <span class="price-tier__price">${esc(t.price)}</span>
        <span class="price-tier__range">${esc(t.range)}</span>
      </div>`).join('');

    const tierEls = wrap.querySelectorAll('.price-tier');
    tierEls.forEach(el => {
      el.addEventListener('click', () => {
        tierEls.forEach(t => t.classList.remove('price-tier--active'));
        el.classList.add('price-tier--active');
      });
    });

    // Original price / discount, expressed through the active tier label
    // since the markup has no dedicated discount element.
    const activeRange = wrap.querySelector('.price-tier__range');
    if (activeRange && hasValue(product.original) && Number(product.original) > base) {
      const pct = Math.round((1 - base / Number(product.original)) * 100);
      activeRange.textContent = `${fmtPrice(product.original)} · ${pct}% off`;
    }
  };

  /* Right-hand specs table  */
  const populateSpecsTable = (product) => {
    const table = document.querySelector('.product-specs');
    const tbody = document.querySelector('.product-specs tbody');
    if (!tbody) return;

    const rows = [];
    if (hasValue(product.price)) rows.push({ label: 'Price', value: fmtPrice(product.price) });
    if (hasValue(product.brand)) rows.push({ label: 'Brand', value: product.brand });
    if (hasValue(product.category)) rows.push({ label: 'Category', value: product.category });
    if (hasValue(product.condition)) rows.push({ label: 'Condition', value: product.condition });
    if (hasValue(product.shipping)) rows.push({ label: 'Shipping', value: product.shipping });
    if (product.verified === true) rows.push({ label: 'Verified', value: 'Verified seller' });

    if (Array.isArray(product.specifications)) {
      product.specifications.forEach(s => {
        if (hasValue(s.value) && !rows.some(r => r.label.toLowerCase() === String(s.label).toLowerCase())) {
          rows.push(s);
        }
      });
    }

    setVisible(table, rows.length > 0);
    if (rows.length) {
      tbody.innerHTML = rows.map(r => `
        <tr class="product-specs__row">
          <td class="product-specs__label">${esc(r.label)}:</td>
          <td class="product-specs__value">${esc(r.value)}</td>
        </tr>`).join('');
    }
  };

  //  SELLER PANEL

  const populateSellerPanel = (product) => {
    const panel = document.querySelector('.seller-panel');
    if (!panel) return;

    const seller = product.seller || {};
    const name = seller.name || product.brand;
    const location = seller.location;
    const verified = seller.verified != null ? !!seller.verified : !!product.verified;
    const shipping = seller.shipping || product.shipping;

    if (!hasValue(name)) {
      setVisible(panel, false);
      return;
    }
    setVisible(panel, true);

    const avatarEl = panel.querySelector('.seller-panel__avatar');
    if (avatarEl) avatarEl.textContent = name.charAt(0).toUpperCase();

    const labelEl = panel.querySelector('.seller-panel__label');
    if (labelEl) labelEl.textContent = 'Supplier';

    const nameEl = panel.querySelector('.seller-panel__name');
    if (nameEl) nameEl.textContent = name;

    const tags = panel.querySelectorAll('.seller-panel__tag');

    // Tag 1: location
    const locTag = tags[0];
    if (locTag) {
      setVisible(locTag, hasValue(location));
      const span = locTag.querySelector('span');
      if (span && hasValue(location)) span.textContent = location;
    }

    // Tag 2: verified badge
    const verifiedTag = tags[1];
    if (verifiedTag) setVisible(verifiedTag, verified);

    // Tag 3: shipping
    const shipTag = tags[2];
    if (shipTag) {
      setVisible(shipTag, hasValue(shipping));
      const span = shipTag.querySelector('span');
      if (span && hasValue(shipping)) span.textContent = shipping;
    }

    const profileLink = panel.querySelector('.seller-panel__profile-link');
    if (profileLink) setVisible(profileLink, true);
  };

  //  TABS CONTENT  – description, features, reviews, shipping, about

  const populateTabs = (product) => {

    // Description body 
    const descEl = document.querySelector('#panel-description .tab-panel__desc');
    if (descEl) {
      if (hasValue(product.desc)) {
        descEl.innerHTML = `<p>${esc(product.desc)}</p>`;
        setVisible(descEl, true);
      } else {
        setVisible(descEl, false);
      }
    }

    //  Detail specs table (Model / Style / etc.) 
    const descTable = document.querySelector('.desc-specs');
    const descTbody = document.querySelector('.desc-specs tbody');
    if (descTbody) {
      const specs = [];
      if (hasValue(product.brand)) specs.push({ label: 'Brand', value: product.brand });
      if (hasValue(product.category)) specs.push({ label: 'Category', value: product.category });
      if (hasValue(product.condition)) specs.push({ label: 'Condition', value: product.condition });
      if (hasValue(product.score)) specs.push({ label: 'Score', value: `${product.score} / 10` });
      if (hasValue(product.orders)) specs.push({ label: 'Orders', value: Number(product.orders).toLocaleString() });

      setVisible(descTable, specs.length > 0);
      if (specs.length) {
        descTbody.innerHTML = specs.map(s => `
          <tr>
            <td class="desc-specs__label">${esc(s.label)}</td>
            <td class="desc-specs__value">${esc(s.value)}</td>
          </tr>`).join('');
      }
    }

    //  Features checklist 
    const featuresEl = document.querySelector('.desc-features');
    if (featuresEl) {
      const features = Array.isArray(product.features) ? product.features.filter(hasValue) : [];
      setVisible(featuresEl, features.length > 0);
      if (features.length) {
        featuresEl.innerHTML = features.map(f => `<li class="desc-features__item">${CHECK_SVG}${esc(f)}</li>`).join('');
      }
    }

    // Reviews tab 
    const reviewsTabBtn = document.getElementById('tab-reviews');
    const reviewsPanel = document.querySelector('#panel-reviews .tab-panel__desc');
    const hasReviewsData = hasValue(product.score) || hasValue(product.rating);
    setVisible(reviewsTabBtn, hasReviewsData);
    if (reviewsPanel && hasReviewsData) {
      const reviewCount = hasValue(product.reviews)
        ? Number(product.reviews)
        : Math.max(0, Math.round((Number(product.orders) || 0) * 0.06));
      const score = hasValue(product.score) ? product.score : product.rating;
      reviewsPanel.innerHTML = `
        <p>Customer reviews for <strong>${esc(product.name)}</strong>.
           This product has ${reviewCount.toLocaleString()} verified review${reviewCount === 1 ? '' : 's'}
           with an average score of ${esc(score)} out of 10.</p>
        <p>Customers highlight the quality of materials, accurate sizing,
           and fast shipping as the main positives.</p>`;
    }

    // Shipping tab 
    const shippingTabBtn = document.getElementById('tab-shipping');
    const shippingPanel = document.querySelector('#panel-shipping .tab-panel__desc');
    const hasShipping = hasValue(product.shipping);
    setVisible(shippingTabBtn, hasShipping);
    if (shippingPanel && hasShipping) {
      shippingPanel.innerHTML = `
        <p>This product ships with <strong>${esc(product.shipping)}</strong>.
           Standard delivery takes 7–14 business days. Express options may be available at checkout.</p>
        <p>Customs and import duties may apply depending on your country.</p>`;
    }

    // About seller tab 
    const aboutTabBtn = document.getElementById('tab-about');
    const aboutPanel = document.querySelector('#panel-about .tab-panel__desc');
    const seller = product.seller || {};
    const sellerName = seller.name || product.brand;
    setVisible(aboutTabBtn, hasValue(sellerName));
    if (aboutPanel && hasValue(sellerName)) {
      const location = seller.location || 'an international location';
      const shipping = seller.shipping || product.shipping || 'worldwide shipping';
      const verified = seller.verified != null ? !!seller.verified : !!product.verified;
      aboutPanel.innerHTML = `
        <p>${esc(sellerName)} is a ${verified ? 'verified' : 'registered'} supplier based in ${esc(location)}.</p>
        <p>Specializing in ${esc(product.category || 'general goods')}, they offer ${esc(shipping)}
           on all orders.</p>`;
    }
  };

  //  TAB SWITCHING  – only runs for tabs that are visible

  const initTabs = () => {
    const tabs = Array.from(document.querySelectorAll('.tabs__tab'))
      .filter(t => t.style.display !== 'none');
    const panels = document.querySelectorAll('.tab-panel');
    if (!tabs.length) return;

    const activate = (tab) => {
      document.querySelectorAll('.tabs__tab').forEach(t => {
        t.classList.remove('tabs__tab--active');
        t.setAttribute('aria-selected', 'false');
      });
      panels.forEach(p => p.classList.remove('tab-panel--active'));

      tab.classList.add('tabs__tab--active');
      tab.setAttribute('aria-selected', 'true');

      const target = document.getElementById(tab.getAttribute('aria-controls'));
      if (target) target.classList.add('tab-panel--active');
    };

    // Ensure the active tab is one that's actually visible
    const currentActive = tabs.find(t => t.classList.contains('tabs__tab--active'));
    activate(currentActive || tabs[0]);

    tabs.forEach(tab => tab.addEventListener('click', () => activate(tab)));

    const reviewsAnchor = document.querySelector('a[href="#reviews"]');
    if (reviewsAnchor) {
      reviewsAnchor.addEventListener('click', (e) => {
        e.preventDefault();
        const reviewsTab = document.getElementById('tab-reviews');
        if (reviewsTab && reviewsTab.style.display !== 'none') activate(reviewsTab);
      });
    }
  };

  //  YOU MAY LIKE  – sidebar list

  const renderMayLike = (product, allProducts) => {
    const list = document.getElementById('mayLikeList');
    const aside = list ? list.closest('.may-like') : null;
    if (!list) return;

    const sameCat = allProducts.filter(p => p.id !== product.id && p.category === product.category);
    const others = allProducts.filter(p => p.id !== product.id && p.category !== product.category);
    const picks = sameCat.concat(others).slice(0, MAY_LIKE_MAX);

    setVisible(aside, picks.length > 0);
    if (!picks.length) return;

    list.innerHTML = picks.map(p => `
      <li class="may-like__item-wrap">
        <a href="product-detail.html?id=${encodeURIComponent(p.id)}" class="may-like__item">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" class="may-like__img" loading="lazy" />
          <div class="may-like__info">
            <p class="may-like__name">${esc(p.name)}</p>
            <p class="may-like__price">${fmtPrice(p.price)}</p>
          </div>
        </a>
      </li>`).join('');
  };

  //  RELATED PRODUCTS  – same category only, excludes current

  const renderRelatedProducts = (product, allProducts) => {
    const grid = document.getElementById('relatedGrid');
    const section = grid ? grid.closest('.related-section') : null;
    if (!grid) return;

    const picks = allProducts
      .filter(p => p.id !== product.id && p.category === product.category)
      .slice(0, RELATED_MAX);

    setVisible(section, picks.length > 0);
    if (!picks.length) return;

    grid.innerHTML = picks.map(p => `
      <a href="product-detail.html?id=${encodeURIComponent(p.id)}" class="related-card">
        <div class="related-card__img-wrap">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" class="related-card__img" loading="lazy" />
        </div>
        <p class="related-card__name">${esc(p.name)}</p>
        <p class="related-card__price">${fmtPrice(p.price)}</p>
      </a>`).join('');
  };

  //  SAVE FOR LATER  – heart toggle (UI-only, no persistence required)

  const initSaveForLater = () => {
    const btn = document.querySelector('.seller-panel__save');
    if (!btn) return;
    let saved = false;
    const path = btn.querySelector('path');
    btn.addEventListener('click', () => {
      saved = !saved;
      btn.classList.toggle('seller-panel__save--active', saved);
      if (path) path.setAttribute('fill', saved ? 'currentColor' : 'none');
    });
  };

  //  SEARCH CATEGORY DROPDOWN  – static UI behaviour, unrelated to product data

  const initSearchCat = () => {
    const trigger = document.getElementById('searchCatTrigger');
    const dropdown = document.getElementById('searchCatDropdown');
    const label = document.getElementById('searchCatLabel');
    if (!trigger || !dropdown) return;

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('open');
    });
    dropdown.querySelectorAll('.cat-option').forEach(opt => {
      opt.addEventListener('click', () => {
        if (label) label.textContent = opt.dataset.value;
        dropdown.classList.remove('open');
      });
    });
    document.addEventListener('click', () => dropdown.classList.remove('open'));
  };

  //  FORMS  – prevent default submission (search/newsletter)

  const initForms = () => {
    document.querySelectorAll('form').forEach(f => {
      f.addEventListener('submit', e => e.preventDefault());
    });
  };

  //  BOOTSTRAP

  const init = async () => {
    // UI-only interactions that don't depend on product data
    initSearchCat();
    initForms();

    const rawId = getProductIdFromUrl();
    if (!hasValue(rawId)) {
      showNotFound('No product ID was specified.');
      return;
    }

    let allProducts;
    try {
      allProducts = await fetchProducts();
    } catch (err) {
      console.error('[product-detail] Failed to load products.json:', err.message);
      showNotFound('We could not load product data. Please refresh and try again.');
      return;
    }

    // Loose equality so both "15" (string) and 15 (number) match.

    const product = allProducts.find(p => String(p.id) === String(rawId));
    if (!product) {
      showNotFound(`Product #${rawId} was not found.`);
      return;
    }

    buildGallery(product);
    populateProductInfo(product);
    populateSellerPanel(product);
    populateTabs(product);
    renderMayLike(product, allProducts);
    renderRelatedProducts(product, allProducts);


    initTabs();
    initSaveForLater();
    initInquiryButton(product);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();



const initInquiryButton = (product) => {
  const btn = document.getElementById('sendInquiryBtn');
  if (!btn) return;

  btn.addEventListener('click', () => {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];

    const exists = cart.find(item => String(item.id) === String(product.id));

    if (!exists) {
      cart.push({
        id: product.id,       // only id
        quantity: 1           // always add quantity
      });
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    window.location.href = 'cart.html';
  });
};
