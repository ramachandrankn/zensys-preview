(function () {
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // Mobile menu
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('site-nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'Close' : 'Menu';
    });
  }

  // Shadow under the sticky header once the page has scrolled
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Cookie notice
  var cookie = document.getElementById('cookie');
  if (cookie && store.get('zs-cookie') !== 'ok') {
    cookie.hidden = false;
    cookie.querySelector('button').addEventListener('click', function () {
      store.set('zs-cookie', 'ok');
      cookie.hidden = true;
    });
  }

  // Third-party scripts (PageSense, SalesIQ chat) load after the first interaction
  // or a few seconds after load, so they never block the page.
  var cfg = window.ZS || {};
  var loaded = false;
  function loadThirdParty() {
    if (loaded) return; loaded = true;
    if (cfg.pagesense) {
      var p = document.createElement('script'); p.src = cfg.pagesense; p.async = true; document.head.appendChild(p);
    }
    if (cfg.salesiq) {
      window.$zoho = window.$zoho || {};
      window.$zoho.salesiq = window.$zoho.salesiq || { ready: function () {} };
      var s = document.createElement('script'); s.id = 'zsiqscript';
      s.src = 'https://salesiq.zohopublic.in/widget?wc=' + cfg.salesiq; s.defer = true;
      document.body.appendChild(s);
    }
  }
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, loadThirdParty, { once: true, passive: true });
  });
  window.addEventListener('load', function () { setTimeout(loadThirdParty, 4000); });

  // Enquiry form
  document.querySelectorAll('form.enquiry').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      if (form.querySelector('.hp input').value) { e.preventDefault(); return; }
      if (form.getAttribute('action')) return; // posts to the configured endpoint
      e.preventDefault();
      var f = new FormData(form);
      var body = [
        'Name: ' + (f.get('name') || ''),
        'Company: ' + (f.get('company') || ''),
        'Phone: ' + (f.get('phone') || ''),
        'Email: ' + (f.get('email') || ''),
        'Interested in: ' + (f.get('interest') || ''),
        '',
        f.get('message') || ''
      ].join('\n');
      var subject = 'Enquiry: ' + (f.get('interest') || 'Zensys') + ' — ' + (f.get('company') || f.get('name') || '');
      window.location.href = 'mailto:' + form.dataset.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      var st = form.querySelector('.form-status');
      if (st) st.textContent = 'Your email app should open with the enquiry filled in. If it doesn’t, call or WhatsApp us on ' + form.dataset.phone + '.';
    });
  });

  // "What brings you here?" links pre-select the matching option in the enquiry form
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-interest]'); if (!a) return;
    var sel = document.querySelector('.enquiry select[name=interest]');
    if (sel) sel.value = a.getAttribute('data-interest');
  });

  // Homepage "Why": one reason open at a time and the photo follows it. Once in view it walks
  // through the reasons once; pointing at, focusing or clicking the list hands over control.
  var why = document.querySelector('.why');
  if (why) {
    var items = [].slice.call(why.querySelectorAll('.why-item'));
    var photos = [].slice.call(why.querySelectorAll('.why-photo img'));
    var current = 0, tour;
    var show = function (n) {
      items.forEach(function (it, i) {
        it.classList.toggle('on', i === n);
        it.querySelector('button').setAttribute('aria-expanded', i === n ? 'true' : 'false');
      });
      if (n === current) return;
      photos.forEach(function (im, i) { im.className = i === n ? 'on' : i === current ? 'was' : ''; });
      why.classList.add('moved');
      current = n;
    };
    var stopTour = function () { clearInterval(tour); why.classList.remove('touring'); };
    why.classList.add('why-live');
    show(0);
    items.forEach(function (it, i) {
      it.querySelector('button').addEventListener('click', function () { stopTour(); show(i); });
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        photos.forEach(function (im) { im.loading = 'eager'; });  // ready before their turn
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        var steps = 0;
        why.classList.add('touring');
        tour = setInterval(function () {
          steps += 1;
          show(steps % items.length);
          if (steps >= items.length) stopTour();
        }, 5000);
        var list = why.querySelector('.why-list');
        list.addEventListener('pointerenter', stopTour, { once: true });
        list.addEventListener('focusin', stopTour, { once: true });
      }, { threshold: 0.4 });
      io.observe(why.querySelector('.why-photo'));
    }
  }

  // "From first call to go-live": light the steps one by one (classes explained above .steps in site.css).
  // Wide screens: a timed sequence once the row is in view. Narrow screens: each step as it is scrolled to.
  var stepList = document.querySelector('.steps');
  if (stepList && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var stepItems = [].slice.call(stepList.children), STEP_MS = 2400, lit = 0;
    var light = function (li) {
      if (li.classList.contains('on')) return;
      stepItems.forEach(function (x) { x.classList.toggle('now', x === li); });
      li.classList.add('on');
      lit += 1;
      if (lit < stepItems.length) return;
      stepList.classList.remove('wait');
      setTimeout(function () {
        stepItems.forEach(function (x) { x.classList.remove('on', 'now'); });
        stepList.classList.add('done');
      }, 4200);
    };
    var narrow = window.matchMedia('(max-width: 1000px)').matches;
    stepList.classList.add('wait');
    var stepIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        stepIo.unobserve(e.target);
        if (narrow) { light(e.target); return; }
        stepItems.forEach(function (li, i) { setTimeout(function () { light(li); }, i * STEP_MS); });
      });
    }, narrow ? { threshold: 0.6, rootMargin: '0px 0px -12% 0px' } : { threshold: 0.5 });
    (narrow ? stepItems : [stepList]).forEach(function (el) { stepIo.observe(el); });
  }

  // Blog filter
  var filter = document.querySelector('.filter');
  if (filter) {
    var cards = document.querySelectorAll('.post-card[data-cat]');
    filter.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      filter.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var cat = b.dataset.cat;
      cards.forEach(function (c) { c.hidden = cat !== 'all' && c.dataset.cat !== cat; });
    });
  }
})();
