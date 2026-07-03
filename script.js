//  script.js – Interactions & Countdown Timer

(function () {
  'use strict';

  /* ── Countdown Timer ── */
  (function initCountdown() {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 4);
    targetDate.setHours(targetDate.getHours() + 13);
    targetDate.setMinutes(targetDate.getMinutes() + 34);
    targetDate.setSeconds(targetDate.getSeconds() + 56);

    const elDays = document.getElementById('timer-days');
    const elHours = document.getElementById('timer-hours');
    const elMins = document.getElementById('timer-mins');
    const elSecs = document.getElementById('timer-secs');

    if (!elDays) return;

    function pad(n) { return String(n).padStart(2, '0'); }

    function tick() {
      const diff = targetDate - Date.now();
      if (diff <= 0) {
        elDays.textContent = '00';
        elHours.textContent = '00';
        elMins.textContent = '00';
        elSecs.textContent = '00';
        return;
      }
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      elDays.textContent = pad(days);
      elHours.textContent = pad(hours);
      elMins.textContent = pad(mins);
      elSecs.textContent = pad(secs);
    }

    tick();
    setInterval(tick, 1000);
  })();

  /*  Topbar category dropdown (Help) */
  (function initHelpDropdown() {
    const helpLink = document.querySelector('.topbar__dropdown');
    if (!helpLink) return;

    const dropdown = document.createElement('div');
    dropdown.className = 'topbar-help-dropdown';
    dropdown.innerHTML = `
      <a href="#">FAQ</a>
      <a href="#">Contact Us</a>
      <a href="#">Support</a>
    `;
    dropdown.style.cssText = [
      'position:absolute',
      'top:calc(100% + 4px)',
      'left:0',
      'background:#fff',
      'border:1px solid #e0e0e0',
      'border-radius:6px',
      'box-shadow:0 4px 16px rgba(0,0,0,0.12)',
      'z-index:999',
      'min-width:140px',
      'padding:6px 0',
      'display:none'
    ].join(';');

    const links = dropdown.querySelectorAll('a');
    links.forEach(function (a) {
      a.style.cssText = 'display:block;padding:8px 16px;font-size:13px;color:#505050;transition:background 0.12s;';
      a.addEventListener('mouseenter', function () { a.style.background = '#f0f5ff'; });
      a.addEventListener('mouseleave', function () { a.style.background = ''; });
    });

    helpLink.style.position = 'relative';
    helpLink.appendChild(dropdown);

    helpLink.addEventListener('mouseenter', function () { dropdown.style.display = 'block'; });
    helpLink.addEventListener('mouseleave', function () { dropdown.style.display = 'none'; });
  })();

  /* ── Search category dropdown ── */
  (function initSearchCat() {
    const catEl = document.querySelector('.header__search-cat');
    if (!catEl) return;

    const categories = ['All category', 'Electronics', 'Clothing', 'Home & Garden', 'Sports', 'Automotive'];
    let selected = categories[0];

    const dropdown = document.createElement('div');
    dropdown.style.cssText = [
      'position:absolute',
      'top:calc(100% + 2px)',
      'left:0',
      'background:#fff',
      'border:1px solid #e0e0e0',
      'border-radius:6px',
      'box-shadow:0 4px 16px rgba(0,0,0,0.12)',
      'z-index:999',
      'min-width:160px',
      'padding:6px 0',
      'display:none'
    ].join(';');

    categories.forEach(function (cat) {
      const item = document.createElement('div');
      item.textContent = cat;
      item.style.cssText = 'padding:8px 16px;font-size:13px;color:#505050;cursor:pointer;transition:background 0.12s;';
      item.addEventListener('mouseenter', function () { item.style.background = '#f0f5ff'; });
      item.addEventListener('mouseleave', function () { item.style.background = ''; });
      item.addEventListener('click', function () {
        selected = cat;
        catEl.querySelector('span').textContent = cat;
        dropdown.style.display = 'none';
      });
      dropdown.appendChild(item);
    });

    const searchForm = document.querySelector('.header__search');
    if (searchForm) {
      searchForm.style.position = 'relative';
      catEl.style.cursor = 'pointer';
      catEl.style.position = 'relative';
      catEl.appendChild(dropdown);

      catEl.addEventListener('click', function (e) {
        e.stopPropagation();
        dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
      });

      document.addEventListener('click', function () { dropdown.style.display = 'none'; });
    }
  })();

  /* Prevent form submissions (demo) */
  document.querySelectorAll('form').forEach(function (form) {
    form.addEventListener('submit', function (e) { e.preventDefault(); });
  });

})();
