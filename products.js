//  product.js – Products Page Logic

(function () {
  'use strict';

  //  PRODUCT DATA

  var PRODUCTS = [];

  async function loadProducts() {
    const response = await fetch('products.json');

    if (!response.ok) {
      throw new Error('Failed to fetch products.json (status ' + response.status + ')');
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error('Invalid products.json format: expected an array');
    }

    return data;
  }

  //  STATE

  var state = {
    viewMode: 'list',
    sort: 'featured',
    page: 1,
    perPage: 12,
    verifiedOnly: false,
    filters: {
      brands: [],
      features: [],
      priceMin: 0,
      priceMax: 999999,
      condition: 'any',
      ratings: [],
      category: null
    },
    wishlist: []
  };

  //  DOM REFS

  var productsContainer = document.getElementById('productsContainer');
  var resultCount = document.getElementById('resultCount');
  var activeFiltersEl = document.getElementById('activeFilters');
  var paginationPages = document.getElementById('paginationPages');
  var perPageSelect = document.getElementById('perPageSelect');
  var sortSelect = document.getElementById('sortSelect');
  var viewGridBtn = document.getElementById('viewGrid');
  var viewListBtn = document.getElementById('viewList');
  var verifiedCheck = document.getElementById('verifiedOnly');
  var priceMinSlider = document.getElementById('priceMin');
  var priceMaxSlider = document.getElementById('priceMax');
  var priceMinInput = document.getElementById('priceMinInput');
  var priceMaxInput = document.getElementById('priceMaxInput');
  var priceRangeFill = document.getElementById('priceRangeFill');
  var applyPriceBtn = document.getElementById('applyPrice');

  //  FILTER & SORT

  function filterProducts() {
    var filtered = PRODUCTS.filter(function (p) {
      if (state.verifiedOnly && !p.verified) return false;
      if (state.filters.brands.length > 0 && state.filters.brands.indexOf(p.brand) === -1) return false;
      if (state.filters.features.length > 0) {
        var hasFeature = state.filters.features.some(function (f) { return p.features.indexOf(f) !== -1; });
        if (!hasFeature) return false;
      }
      if (p.price < state.filters.priceMin || p.price > state.filters.priceMax) return false;
      if (state.filters.condition !== 'any' && p.condition !== state.filters.condition) return false;
      if (state.filters.ratings.length > 0 && state.filters.ratings.indexOf(p.rating) === -1) return false;
      if (state.filters.category && p.category !== state.filters.category) return false;
      return true;
    });
    return filtered;
  }

  function sortProducts(arr) {
    var sorted = arr.slice();
    switch (state.sort) {
      case 'price-asc':
        sorted.sort(function (a, b) { return a.price - b.price; });
        break;
      case 'price-desc':
        sorted.sort(function (a, b) { return b.price - a.price; });
        break;
      case 'rating':
        sorted.sort(function (a, b) { return b.rating - a.rating; });
        break;
      case 'name-asc':
        sorted.sort(function (a, b) { return a.name.localeCompare(b.name); });
        break;
      default:
        break;
    }
    return sorted;
  }

  function paginateProducts(arr) {
    var start = (state.page - 1) * state.perPage;
    return arr.slice(start, start + state.perPage);
  }

  //  RENDER STARS

  function renderStars(rating) {
    var full = Math.round(rating);
    var filled = '';
    var empty = '';
    for (var j = 1; j <= 5; j++) {
      if (j <= full) filled += '★';
      else empty += '★';
    }
    return '<span class="rating-stars">' + filled + '</span>' +
      '<span style="color:#ddd;font-size:13px;">' + empty + '</span>';
  }

  //  RENDER PRODUCTS

  function renderProducts(products) {
    if (products.length === 0) {
      productsContainer.innerHTML = '<div class="no-results">No products match your filters. Try adjusting your selection.</div>';
      return;
    }
    if (state.viewMode === 'grid') {
      renderGrid(products);
    } else {
      renderList(products);
    }
  }

  function renderGrid(products) {
    var html = '<div class="products-grid">';
    products.forEach(function (p) {
      var detailUrl = 'product-detail.html?id=' + p.id;
      var isWished = state.wishlist.indexOf(p.id) !== -1;
      var priceHtml = '<span class="product-card-grid__price">$' + p.price.toFixed(2) + '</span>';
      if (p.original) priceHtml += '<span class="product-card-grid__original">$' + p.original.toFixed(2) + '</span>';
      html += '<article class="product-card-grid" data-id="' + p.id + '">';
      // Image wrapped in an anchor
      html += '<a href="' + detailUrl + '" class="product-card-grid__img-wrap" tabindex="-1" aria-hidden="true">';
      html += '<img src="' + p.image + '" alt="' + p.name + '" class="product-card-grid__img" loading="lazy" />';
      html += '</a>';
      // Wishlist button
      html += '<button class="product-card-grid__wish' + (isWished ? ' active' : '') + '" aria-label="Add to wishlist" data-wish="' + p.id + '">';
      html += '<svg width="16" height="16" viewBox="0 0 24 24" fill="' + (isWished ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.5"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>';
      html += '</button>';
      // Card body
      html += '<div class="product-card-grid__body">';
      html += '<div class="product-card-grid__prices">' + priceHtml + '</div>';
      html += '<div class="product-card-grid__meta">' + renderStars(p.rating) + '<span class="product-card-grid__score">' + p.score + '</span></div>';
      // Product name as a navigating anchor
      html += '<a href="' + detailUrl + '" class="product-card-grid__name">' + p.name + '</a>';
      html += '<p class="product-card-grid__tags">' + p.brand + ' · ' + p.category + '</p>';
      html += '</div>';
      html += '</article>';
    });
    html += '</div>';
    productsContainer.innerHTML = html;
  }

  function renderList(products) {
    var html = '<div class="products-list">';
    products.forEach(function (p) {
      var detailUrl = 'product-detail.html?id=' + p.id;
      var isWished = state.wishlist.indexOf(p.id) !== -1;
      var priceHtml = '<span class="product-card-list__price">$' + p.price.toFixed(2) + '</span>';
      if (p.original) priceHtml += '<span class="product-card-list__original">$' + p.original.toFixed(2) + '</span>';
      var shippingHtml = p.shipping ? '<span class="product-card-list__shipping">' + p.shipping + '</span>' : '';
      html += '<article class="product-card-list" data-id="' + p.id + '">';
      // Image wrapped in an anchor
      html += '<a href="' + detailUrl + '" class="product-card-list__img-wrap" tabindex="-1" aria-hidden="true">';
      html += '<img src="' + p.image + '" alt="' + p.name + '" class="product-card-list__img" loading="lazy" />';
      html += '</a>';
      html += '<div class="product-card-list__body">';
      // Product name anchor – correct URL
      html += '<h3 class="product-card-list__name"><a href="' + detailUrl + '">' + p.name + '</a></h3>';
      html += '<div class="product-card-list__prices">' + priceHtml + '</div>';
      html += '<div class="product-card-list__meta">' + renderStars(p.rating) + '<span class="product-card-list__score">' + p.score + '</span>';
      html += '<span class="product-card-list__orders">' + p.orders + ' orders</span>' + shippingHtml + '</div>';
      html += '<p class="product-card-list__desc">' + p.desc + '</p>';
      // View details anchor – correct URL
      html += '<a href="' + detailUrl + '" class="product-card-list__link">View details</a>';
      html += '</div>';
      // Wishlist button
      html += '<button class="product-card-list__wish' + (isWished ? ' active' : '') + '" aria-label="Add to wishlist" data-wish="' + p.id + '">';
      html += '<svg width="16" height="16" viewBox="0 0 24 24" fill="' + (isWished ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.5"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>';
      html += '</button>';
      html += '</article>';
    });
    html += '</div>';
    productsContainer.innerHTML = html;
  }

  //  RENDER PAGINATION

  function renderPagination(total) {
    var totalPages = Math.ceil(total / state.perPage);
    var html = '';
    html += '<button class="pagination__btn" id="prevPage" ' + (state.page === 1 ? 'disabled' : '') + ' aria-label="Previous page">';
    html += '<svg width="8" height="12" viewBox="0 0 8 12" fill="none"><path d="M7 1L2 6L7 11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    html += '</button>';
    var pages = getPaginationRange(state.page, totalPages);
    pages.forEach(function (p) {
      if (p === '...') {
        html += '<button class="pagination__btn" disabled>…</button>';
      } else {
        html += '<button class="pagination__btn' + (p === state.page ? ' active' : '') + '" data-page="' + p + '">' + p + '</button>';
      }
    });
    html += '<button class="pagination__btn" id="nextPage" ' + (state.page === totalPages || totalPages === 0 ? 'disabled' : '') + ' aria-label="Next page">';
    html += '<svg width="8" height="12" viewBox="0 0 8 12" fill="none"><path d="M1 1L6 6L1 11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    html += '</button>';
    paginationPages.innerHTML = html;
    bindPaginationEvents(totalPages);
  }

  function getPaginationRange(current, total) {
    if (total <= 7) {
      var pages = [];
      for (var i = 1; i <= total; i++) pages.push(i);
      return pages;
    }
    if (current <= 3) return [1, 2, 3, '...', total];
    if (current >= total - 2) return [1, '...', total - 2, total - 1, total];
    return [1, '...', current - 1, current, current + 1, '...', total];
  }

  function bindPaginationEvents(totalPages) {
    var prevBtn = document.getElementById('prevPage');
    var nextBtn = document.getElementById('nextPage');
    if (prevBtn) prevBtn.addEventListener('click', function () { if (state.page > 1) { state.page--; render(); } });
    if (nextBtn) nextBtn.addEventListener('click', function () { if (state.page < totalPages) { state.page++; render(); } });
    paginationPages.querySelectorAll('[data-page]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.page = parseInt(btn.getAttribute('data-page'), 10);
        render();
      });
    });
  }

  //  RENDER ACTIVE FILTERS

  function renderActiveFilters() {
    var tags = [];
    state.filters.brands.forEach(function (b) { tags.push({ label: b, type: 'brand', value: b }); });
    state.filters.features.forEach(function (f) { tags.push({ label: f, type: 'feature', value: f }); });
    state.filters.ratings.forEach(function (r) { tags.push({ label: r + ' star', type: 'rating', value: r }); });
    if (state.filters.condition !== 'any') tags.push({ label: state.filters.condition, type: 'condition', value: state.filters.condition });
    if (state.filters.category) tags.push({ label: state.filters.category, type: 'category', value: state.filters.category });

    if (tags.length === 0) {
      activeFiltersEl.innerHTML = '';
      return;
    }

    var html = '';
    tags.forEach(function (tag) {
      html += '<span class="filter-tag">' + tag.label + ' <span class="filter-tag__remove" data-type="' + tag.type + '" data-value="' + tag.value + '" role="button" tabindex="0" aria-label="Remove ' + tag.label + ' filter">×</span></span>';
    });
    html += '<button class="filter-clear" id="clearAllFilters">Clear all filter</button>';
    activeFiltersEl.innerHTML = html;

    activeFiltersEl.querySelectorAll('.filter-tag__remove').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var type = btn.getAttribute('data-type');
        var value = btn.getAttribute('data-value');
        removeFilter(type, value);
      });
    });
    var clearAll = document.getElementById('clearAllFilters');
    if (clearAll) clearAll.addEventListener('click', clearAllFilters);
  }

  function removeFilter(type, value) {
    if (type === 'brand') {
      state.filters.brands = state.filters.brands.filter(function (b) { return b !== value; });
      syncCheckbox('brand', value, false);
    } else if (type === 'feature') {
      state.filters.features = state.filters.features.filter(function (f) { return f !== value; });
      syncCheckbox('feature', value, false);
    } else if (type === 'rating') {
      state.filters.ratings = state.filters.ratings.filter(function (r) { return r !== parseInt(value, 10); });
      syncCheckbox('rating', value, false);
    } else if (type === 'condition') {
      state.filters.condition = 'any';
      var anyRadio = document.querySelector('[data-filter="condition"][value="any"]');
      if (anyRadio) anyRadio.checked = true;
    } else if (type === 'category') {
      state.filters.category = null;
      document.querySelectorAll('.sidebar__cat-link').forEach(function (l) { l.classList.remove('active'); });
    }
    state.page = 1;
    render();
  }

  function syncCheckbox(filterType, value, checked) {
    var checkbox = document.querySelector('[data-filter="' + filterType + '"][value="' + value + '"]');
    if (checkbox) checkbox.checked = checked;
  }

  function clearAllFilters() {
    state.filters = { brands: [], features: [], priceMin: 0, priceMax: 999999, condition: 'any', ratings: [], category: null };
    document.querySelectorAll('.sidebar__checkbox').forEach(function (cb) { cb.checked = false; });
    var anyRadio = document.querySelector('[data-filter="condition"][value="any"]');
    if (anyRadio) anyRadio.checked = true;
    document.querySelectorAll('.sidebar__cat-link').forEach(function (l) { l.classList.remove('active'); });
    if (priceMinSlider) priceMinSlider.value = 0;
    if (priceMaxSlider) priceMaxSlider.value = 999999;
    if (priceMinInput) priceMinInput.value = 0;
    if (priceMaxInput) priceMaxInput.value = 999999;
    updatePriceRangeFill();
    state.page = 1;
    render();
  }

  //  MAIN RENDER

  function render() {
    var filtered = filterProducts();
    var sorted = sortProducts(filtered);
    var paginated = paginateProducts(sorted);

    resultCount.textContent = filtered.length.toLocaleString();
    renderActiveFilters();
    renderProducts(paginated);
    renderPagination(filtered.length);
    bindWishlistEvents();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  //  WISHLIST

  function bindWishlistEvents() {
    productsContainer.querySelectorAll('[data-wish]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var id = parseInt(btn.getAttribute('data-wish'), 10);
        var idx = state.wishlist.indexOf(id);
        if (idx === -1) {
          state.wishlist.push(id);
          btn.classList.add('active');
          btn.querySelector('svg').setAttribute('fill', 'currentColor');
        } else {
          state.wishlist.splice(idx, 1);
          btn.classList.remove('active');
          btn.querySelector('svg').setAttribute('fill', 'none');
        }
      });
    });
  }

  //  PRICE RANGE SLIDER

  function updatePriceRangeFill() {
    if (!priceMinSlider || !priceMaxSlider || !priceRangeFill) return;
    var max = parseInt(priceMinSlider.max, 10);
    var minVal = parseInt(priceMinSlider.value, 10);
    var maxVal = parseInt(priceMaxSlider.value, 10);
    var leftPct = (minVal / max) * 100;
    var rightPct = ((max - maxVal) / max) * 100;
    priceRangeFill.style.left = leftPct + '%';
    priceRangeFill.style.right = rightPct + '%';
  }

  if (priceMinSlider) {
    priceMinSlider.addEventListener('input', function () {
      var minVal = parseInt(priceMinSlider.value, 10);
      var maxVal = parseInt(priceMaxSlider.value, 10);
      if (minVal > maxVal) { priceMinSlider.value = maxVal; return; }
      if (priceMinInput) priceMinInput.value = minVal;
      updatePriceRangeFill();
    });
  }
  if (priceMaxSlider) {
    priceMaxSlider.addEventListener('input', function () {
      var minVal = parseInt(priceMinSlider.value, 10);
      var maxVal = parseInt(priceMaxSlider.value, 10);
      if (maxVal < minVal) { priceMaxSlider.value = minVal; return; }
      if (priceMaxInput) priceMaxInput.value = maxVal;
      updatePriceRangeFill();
    });
  }
  if (priceMinInput) {
    priceMinInput.addEventListener('change', function () {
      var val = Math.max(0, parseInt(priceMinInput.value, 10) || 0);
      priceMinInput.value = val;
      if (priceMinSlider) priceMinSlider.value = val;
      updatePriceRangeFill();
    });
  }
  if (priceMaxInput) {
    priceMaxInput.addEventListener('change', function () {
      var val = Math.max(0, parseInt(priceMaxInput.value, 10) || 999999);
      priceMaxInput.value = val;
      if (priceMaxSlider) priceMaxSlider.value = val;
      updatePriceRangeFill();
    });
  }
  if (applyPriceBtn) {
    applyPriceBtn.addEventListener('click', function () {
      state.filters.priceMin = parseInt(priceMinInput ? priceMinInput.value : 0, 10) || 0;
      state.filters.priceMax = parseInt(priceMaxInput ? priceMaxInput.value : 999999, 10) || 999999;
      state.page = 1;
      render();
    });
  }

  //  CHECKBOX / RADIO FILTER EVENTS

  document.querySelectorAll('.sidebar__checkbox').forEach(function (cb) {
    cb.addEventListener('change', function () {
      var filterType = cb.getAttribute('data-filter');
      var value = cb.value;
      var checked = cb.checked;

      if (filterType === 'brand') {
        if (checked) { if (state.filters.brands.indexOf(value) === -1) state.filters.brands.push(value); }
        else { state.filters.brands = state.filters.brands.filter(function (b) { return b !== value; }); }
      } else if (filterType === 'feature') {
        if (checked) { if (state.filters.features.indexOf(value) === -1) state.filters.features.push(value); }
        else { state.filters.features = state.filters.features.filter(function (f) { return f !== value; }); }
      } else if (filterType === 'rating') {
        var num = parseInt(value, 10);
        if (checked) { if (state.filters.ratings.indexOf(num) === -1) state.filters.ratings.push(num); }
        else { state.filters.ratings = state.filters.ratings.filter(function (r) { return r !== num; }); }
      }
      state.page = 1;
      render();
    });
  });

  document.querySelectorAll('[data-filter="condition"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
      state.filters.condition = radio.value;
      state.page = 1;
      render();
    });
  });

  //  CATEGORY SIDEBAR LINKS

  document.querySelectorAll('.sidebar__cat-link').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      var cat = link.getAttribute('data-cat');
      if (state.filters.category === cat) {
        state.filters.category = null;
        link.classList.remove('active');
      } else {
        state.filters.category = cat;
        document.querySelectorAll('.sidebar__cat-link').forEach(function (l) { l.classList.remove('active'); });
        link.classList.add('active');
      }
      state.page = 1;
      render();
    });
  });

  //  SORT & VIEW

  if (sortSelect) {
    sortSelect.addEventListener('change', function () {
      state.sort = sortSelect.value;
      state.page = 1;
      render();
    });
  }

  if (verifiedCheck) {
    verifiedCheck.addEventListener('change', function () {
      state.verifiedOnly = verifiedCheck.checked;
      state.page = 1;
      render();
    });
  }

  if (viewGridBtn) {
    viewGridBtn.addEventListener('click', function () {
      state.viewMode = 'grid';
      viewGridBtn.classList.add('toolbar__view-btn--active');
      if (viewListBtn) viewListBtn.classList.remove('toolbar__view-btn--active');
      render();
    });
  }
  if (viewListBtn) {
    viewListBtn.addEventListener('click', function () {
      state.viewMode = 'list';
      viewListBtn.classList.add('toolbar__view-btn--active');
      if (viewGridBtn) viewGridBtn.classList.remove('toolbar__view-btn--active');
      render();
    });
  }

  if (perPageSelect) {
    perPageSelect.addEventListener('change', function () {
      state.perPage = parseInt(perPageSelect.value, 10);
      state.page = 1;
      render();
    });
  }

  //  SIDEBAR SECTION TOGGLES

  document.querySelectorAll('.sidebar__section-header').forEach(function (header) {
    header.addEventListener('click', function () {
      var targetId = header.getAttribute('data-toggle');
      if (!targetId) return;
      var body = document.getElementById(targetId);
      var chevron = header.querySelector('.sidebar__chevron');
      if (!body) return;
      if (body.classList.contains('sidebar__section-body--hidden')) {
        body.classList.remove('sidebar__section-body--hidden');
        if (chevron) {
          chevron.setAttribute('viewBox', '0 0 12 8');
          chevron.querySelector('path').setAttribute('d', 'M1 7L6 2L11 7');
          chevron.classList.add('sidebar__chevron--up');
          chevron.classList.remove('sidebar__chevron--down');
        }
      } else {
        body.classList.add('sidebar__section-body--hidden');
        if (chevron) {
          chevron.querySelector('path').setAttribute('d', 'M1 1L6 6L11 1');
          chevron.classList.remove('sidebar__chevron--up');
          chevron.classList.add('sidebar__chevron--down');
        }
      }
    });
  });

  //  SEARCH CATEGORY DROPDOWN

  var searchCatTrigger = document.getElementById('searchCatTrigger');
  var searchCatDropdown = document.getElementById('searchCatDropdown');
  var searchCatLabel = document.getElementById('searchCatLabel');
  if (searchCatTrigger && searchCatDropdown) {
    searchCatTrigger.addEventListener('click', function (e) {
      e.stopPropagation();
      searchCatDropdown.classList.toggle('open');
    });
    searchCatDropdown.querySelectorAll('.cat-option').forEach(function (opt) {
      opt.addEventListener('click', function () {
        if (searchCatLabel) searchCatLabel.textContent = opt.getAttribute('data-value');
        searchCatDropdown.classList.remove('open');
      });
    });
    document.addEventListener('click', function () { searchCatDropdown.classList.remove('open'); });
  }

  //  FORM SUBMIT PREVENTION

  document.querySelectorAll('form').forEach(function (form) {
    form.addEventListener('submit', function (e) { e.preventDefault(); });
  });

  //  SHOW LOAD ERROR

  function showLoadError() {
    if (productsContainer) {
      productsContainer.innerHTML = '<div class="no-results">Sorry, we couldn\'t load the products right now. Please refresh the page or try again later.</div>';
    }
    if (resultCount) resultCount.textContent = '0';
  }

  async function init() {
    try {
      var products = await loadProducts();
      PRODUCTS = products;
      updatePriceRangeFill();
      render();
    } catch (err) {
      console.error('Error loading products:', err);
      showLoadError();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
