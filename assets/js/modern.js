/* Site script for Thor's Hammer.
   Menu behavior adapted from the Workbench template script (MIT, see LICENSE-workbench-MIT.txt). */
(function () {
  'use strict';
  window.__modernReady = true;
  var doc = document;
  var root = doc.documentElement;

  /* Menu */
  var button = doc.querySelector('[data-menu-button]');
  var nav = doc.querySelector('[data-nav]');
  if (button && nav) {
    var setOpen = function (open, returnFocus) {
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      nav.classList.toggle('is-open', open);
      if (!open && returnFocus) { button.focus(); }
    };
    button.addEventListener('click', function () { setOpen(button.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (event) { if (event.target.closest && event.target.closest('a')) { setOpen(false); } });
    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') { setOpen(false, true); }
    });
  }

  /* Current section in the menu */
  if (nav && 'IntersectionObserver' in window) {
    var links = {};
    Array.prototype.forEach.call(nav.querySelectorAll('a[href^="#"]'), function (link) {
      var id = link.getAttribute('href').slice(1);
      if (id && doc.getElementById(id)) { links[id] = link; }
    });
    var watcher = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = links[entry.target.id];
        if (!link) { return; }
        if (entry.isIntersecting) {
          Object.keys(links).forEach(function (key) { links[key].removeAttribute('aria-current'); });
          link.setAttribute('aria-current', 'true');
        } else if (link.getAttribute('aria-current')) {
          link.removeAttribute('aria-current');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(links).forEach(function (id) { watcher.observe(doc.getElementById(id)); });
  }

  /* Scroll reveals. Only runs if the head script turned motion on. */
  var revealables = Array.prototype.slice.call(doc.querySelectorAll('.rise, .slide'));
  var show = function (el) { el.classList.add('is-in'); };
  var showAll = function () { revealables.forEach(show); };
  if (root.classList.contains('motion') && 'IntersectionObserver' in window) {
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          show(entry.target);
          revealer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px 15% 0px', threshold: 0 });
    revealables.forEach(function (el) { revealer.observe(el); });

    /* Anything at or above the current scroll position is shown, so fast scrolls and anchor jumps never land on hidden text. */
    var catchUp = function () {
      var limit = (window.pageYOffset || root.scrollTop) + window.innerHeight;
      revealables.forEach(function (el) {
        if (!el.classList.contains('is-in') && el.getBoundingClientRect().top + (window.pageYOffset || root.scrollTop) < limit) { show(el); }
      });
    };
    var queued = false;
    window.addEventListener('scroll', function () {
      if (queued) { return; }
      queued = true;
      window.requestAnimationFrame(function () { catchUp(); queued = false; });
    }, { passive: true });
    window.addEventListener('hashchange', function () { window.setTimeout(catchUp, 50); window.setTimeout(catchUp, 600); });
    window.addEventListener('beforeprint', showAll);
    doc.addEventListener('focusin', function (event) {
      var holder = event.target.closest && event.target.closest('.rise, .slide');
      if (holder) { show(holder); }
    });
    if (window.matchMedia) {
      var rm = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (rm.addEventListener) { rm.addEventListener('change', function () { if (rm.matches) { showAll(); } }); }
    }
    window.setTimeout(catchUp, 0);
    if (location.hash) { window.setTimeout(catchUp, 300); }
  } else {
    showAll();
  }

  /* City search: filters the list that is already in the HTML */
  var box = doc.querySelector('[data-city-search]');
  var list = doc.querySelector('[data-city-list]');
  if (box && list) {
    var input = box.querySelector('[data-city-input]');
    var clear = box.querySelector('[data-city-clear]');
    var status = box.querySelector('[data-city-status]');
    var items = Array.prototype.map.call(list.querySelectorAll('li'), function (li) {
      return { li: li, name: (li.textContent || '').trim().toLowerCase() };
    });
    var norm = function (s) { return s.toLowerCase().replace(/[^a-z0-9]/g, ''); };
    var update = function () {
      var q = norm(input.value || '');
      var shown = 0;
      items.forEach(function (item) {
        var match = !q || norm(item.name).indexOf(q) !== -1;
        item.li.hidden = !match;
        if (match) { shown++; }
      });
      if (!q) {
        status.textContent = '';
      } else if (shown === 0) {
        status.textContent = 'No city in this list matches "' + input.value.trim() + '". Call 734-512-3805 and ask about your area.';
      } else {
        status.textContent = shown + (shown === 1 ? ' city matches.' : ' cities match.');
      }
    };
    box.hidden = false;
    input.addEventListener('input', update);
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && input.value) { input.value = ''; update(); }
    });
    clear.addEventListener('click', function () { input.value = ''; update(); input.focus(); });
  }

  /* Estimate form: send through Web3Forms and report a conversion only after success */
  var form = doc.getElementById('estimate-form');
  var statusEl = doc.getElementById('form-status');
  if (form && statusEl) {
    var sending = false;
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      if (sending) return;
      sending = true;
      statusEl.hidden = false;
      statusEl.className = 'form-status';
      statusEl.removeAttribute('data-state');
      statusEl.textContent = 'Sending...';

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      })
        .then(function (response) {
          return response.json().then(function (data) {
            return { ok: response.ok, data: data };
          });
        })
        .then(function (result) {
          if (result.ok && result.data && result.data.success) {
            form.reset();
            statusEl.className = 'form-status form-status-success';
            statusEl.setAttribute('data-state', 'success');
            statusEl.textContent = 'Thanks. Ryan will follow up soon. For faster help, call 734-512-3805.';
            if (typeof window.thReportEstimateFormSuccess === 'function') {
              window.thReportEstimateFormSuccess();
            }
          } else {
            statusEl.className = 'form-status form-status-error';
            statusEl.setAttribute('data-state', 'error');
            statusEl.textContent = (result.data && result.data.message) || 'Could not send the form. Please call 734-512-3805.';
          }
        })
        .catch(function () {
          statusEl.className = 'form-status form-status-error';
          statusEl.setAttribute('data-state', 'error');
          statusEl.textContent = 'Could not send the form. Please call 734-512-3805.';
        })
        .then(function () {
          sending = false;
        });
    });
  }
})();
