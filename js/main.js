/* Lavie Privilege – landing page interactions */
(function () {
  'use strict';

  var doc = document.documentElement;
  doc.classList.add('js');

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var desktopMQ = window.matchMedia('(min-width: 1000px)');
  var footerMQ = window.matchMedia('(min-width: 700px)');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var inr = function (n) { return '₹' + Math.round(n).toLocaleString('en-IN'); };

  /* ---------- Footer year ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Login / Join links ----------
     On the live Shopify theme, Lavie uses KwikPass (kpHandleLogin).
     If it's present we use it; otherwise links fall back to /account. */
  $$('[data-login]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      if (typeof window.kpHandleLogin === 'function') {
        e.preventDefault();
        window.kpHandleLogin('/account');
      }
    });
  });

  /* ---------- Desktop dropdown aria state ---------- */
  $$('.has-dropdown').forEach(function (item) {
    var trigger = item.querySelector(':scope > a');
    var set = function (v) { trigger.setAttribute('aria-expanded', String(v)); };
    item.addEventListener('mouseenter', function () { set(true); });
    item.addEventListener('mouseleave', function () { set(false); });
    item.addEventListener('focusin', function () { set(true); });
    item.addEventListener('focusout', function (e) { if (!item.contains(e.relatedTarget)) set(false); });
  });

  /* ---------- Search panel ---------- */
  var search = $('#header-search');
  var searchTrigger = $('[data-open-search]');
  var searchInput = $('#search-input');

  function openSearch() {
    search.hidden = false;
    searchTrigger.setAttribute('aria-expanded', 'true');
    setTimeout(function () { searchInput.focus(); }, 30);
  }
  function closeSearch() {
    if (search.hidden) return;
    search.hidden = true;
    searchTrigger.setAttribute('aria-expanded', 'false');
  }
  searchTrigger.addEventListener('click', function (e) {
    e.preventDefault();
    search.hidden ? openSearch() : closeSearch();
  });
  $('[data-close-search]').addEventListener('click', function () { closeSearch(); searchTrigger.focus(); });
  document.addEventListener('click', function (e) {
    if (!search.hidden && !search.contains(e.target) && !searchTrigger.contains(e.target)) closeSearch();
  });

  /* ---------- Mobile drawer ---------- */
  var drawer = $('#sidebar-menu');
  var drawerTrigger = $('[data-open-drawer]');
  var mainPanel = $('[data-panel="main"]', drawer);

  function openDrawer() {
    closeSearch();
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    drawerTrigger.setAttribute('aria-expanded', 'true');
    document.body.classList.add('is-locked');
    setTimeout(function () { $('.drawer__close', drawer).focus(); }, 50);
  }
  function closeDrawer() {
    if (!drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawerTrigger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('is-locked');
    setTimeout(showPanel.bind(null, 'main'), 350);
    drawerTrigger.focus();
  }
  function showPanel(name) {
    $$('.drawer__panel', drawer).forEach(function (p) {
      p.classList.toggle('is-active', p.getAttribute('data-panel') === name);
    });
  }
  drawerTrigger.addEventListener('click', openDrawer);
  $$('[data-close-drawer]', drawer).forEach(function (el) { el.addEventListener('click', closeDrawer); });
  $$('[data-open-panel]', drawer).forEach(function (btn) {
    btn.addEventListener('click', function () { showPanel(btn.getAttribute('data-open-panel')); });
  });
  $$('[data-close-panel]', drawer).forEach(function (btn) {
    btn.addEventListener('click', function () { showPanel('main'); });
  });
  desktopMQ.addEventListener('change', function (e) { if (e.matches) closeDrawer(); });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    closeSearch();
    closeDrawer();
  });

  /* ---------- Footer accordions (open on desktop, collapsible on mobile) ---------- */
  var footerAccordions = $$('.footer__accordion');
  function syncFooter(isDesktop) {
    footerAccordions.forEach(function (d) { isDesktop ? d.setAttribute('open', '') : d.removeAttribute('open'); });
  }
  syncFooter(footerMQ.matches);
  footerMQ.addEventListener('change', function (e) { syncFooter(e.matches); });
  footerAccordions.forEach(function (d) {
    d.querySelector('summary').addEventListener('click', function (e) { if (footerMQ.matches) e.preventDefault(); });
  });

  /* ---------- Points calculator ---------- */
  var EARN_RATE = 0.05;   // 5% of eligible bill value
  var WELCOME = 100;      // flat ₹100 off first purchase

  var range = $('#bill');
  var billOut = $('#bill-output');
  var firstOrder = $('#first-order');
  var pointsEl = $('[data-points]');
  var badgeEl = $('[data-badge-points]');
  var totalEl = $('[data-total]');
  var welcomeRow = $('[data-welcome-row]');
  var summaryEl = $('[data-summary]');
  var chips = $$('.chip[data-amount]');

  function updateCalc() {
    var bill = Number(range.value);
    var points = Math.floor(bill * EARN_RATE);
    var isFirst = firstOrder.checked;
    var total = points + (isFirst ? WELCOME : 0);

    var pct = ((bill - range.min) / (range.max - range.min)) * 100;
    range.style.setProperty('--fill', pct + '%');

    billOut.textContent = inr(bill);
    pointsEl.textContent = points.toLocaleString('en-IN');
    badgeEl.textContent = points.toLocaleString('en-IN');
    totalEl.textContent = inr(total);
    welcomeRow.hidden = !isFirst;

    summaryEl.textContent = isFirst
      ? 'Get ₹100 off today, then earn ' + points.toLocaleString('en-IN') + ' points worth ' + inr(points) + ' off your next bag.'
      : 'Shop for ' + inr(bill) + ' → earn ' + points.toLocaleString('en-IN') + ' points → save ' + inr(points) + ' on your next bag.';

    chips.forEach(function (c) { c.classList.toggle('is-active', Number(c.getAttribute('data-amount')) === bill); });
  }
  range.addEventListener('input', updateCalc);
  firstOrder.addEventListener('change', updateCalc);
  chips.forEach(function (c) {
    c.addEventListener('click', function () { range.value = c.getAttribute('data-amount'); updateCalc(); });
  });
  updateCalc();

  /* ---------- Reveal on scroll (with sibling stagger) ---------- */
  var reveals = $$('.reveal');
  reveals.forEach(function (el) {
    var siblings = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains('reveal'); });
    var i = siblings.indexOf(el);
    if (i > 0) el.style.setProperty('--d', Math.min(i * 0.08, 0.4) + 's');
  });
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Member card count-up ---------- */
  var counter = $('[data-count-to]');
  if (counter && !reduceMotion) {
    var target = Number(counter.getAttribute('data-count-to'));
    var start = null;
    counter.textContent = '0';
    var step = function (ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / 1400, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      counter.textContent = Math.round(target * eased);
      if (p < 1) requestAnimationFrame(step);
    };
    setTimeout(function () { requestAnimationFrame(step); }, 400);
  }

  /* ---------- Sticky mobile CTA ----------
     Visible after the hero scrolls away; hidden while the join band or footer is on screen. */
  var sticky = $('#sticky-cta');
  var stickyLink = $('a', sticky);
  var hero = $('.lp-hero');
  var hideZones = [$('.lp-join'), $('.site-footer')];
  if ('IntersectionObserver' in window && sticky && hero) {
    var heroVisible = true;
    var zonesVisible = new Set();
    var render = function () {
      var show = !heroVisible && zonesVisible.size === 0;
      sticky.classList.toggle('is-visible', show);
      sticky.setAttribute('aria-hidden', String(!show));
      stickyLink.tabIndex = show ? 0 : -1;
    };
    new IntersectionObserver(function (entries) {
      // several entries can queue up during fast scrolling — the last one is the current state
      heroVisible = entries[entries.length - 1].isIntersecting;
      render();
    }).observe(hero);
    var zoneIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.isIntersecting ? zonesVisible.add(en.target) : zonesVisible.delete(en.target); });
      render();
    });
    hideZones.forEach(function (z) { if (z) zoneIO.observe(z); });
  }
})();
