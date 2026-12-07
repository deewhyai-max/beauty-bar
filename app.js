(function(){
  'use strict';
  var BOOK_URL = '';
  var TEL = '+18172098971';

  var CFG = window.BEAUTY_BAR || {};
  var SB_URL = String(CFG.SUPABASE_URL || '').replace(/\/+$/, '');
  var SB_KEY = String(CFG.SUPABASE_ANON_KEY || '');
  var SB_ON = !!(SB_URL && SB_KEY);

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function(s, r){ return (r || document).querySelector(s); };
  var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function(v, a, b){ return Math.min(b, Math.max(a, v)); };
  var root = document.documentElement;

  var measure = function(){
    var h = Math.max(window.innerHeight || 0, root.clientHeight || 0);
    if (h > 0) root.style.setProperty('--vph', h + 'px');
  };
  measure();

  var hasSticky = !!(window.CSS && CSS.supports && (CSS.supports('position', 'sticky') || CSS.supports('position', '-webkit-sticky')));
  if (!hasSticky) root.classList.add('no-sticky');
  var canPin = !reduce && hasSticky;

  if (BOOK_URL) { $$('[data-book]').forEach(function(a){ a.href = BOOK_URL; a.target = '_blank'; a.rel = 'noopener'; }); }

  (function(){
    var sched = {2:[600,1110],3:[600,1110],4:[600,1200],5:[600,1080],6:[600,1020]};
    var names = {0:'Sunday',1:'Monday',2:'Tuesday',3:'Wednesday',4:'Thursday',5:'Friday',6:'Saturday'};
    var map = {Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};
    var fmt = function(m){ var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + (mm ? ':' + (mm < 10 ? '0' : '') + mm : '') + ' ' + ap; };
    try {
      var p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
      var d = 0, h = 0, m = 0;
      p.forEach(function(x){ if (x.type === 'weekday') d = map[x.value]; if (x.type === 'hour') h = +x.value % 24; if (x.type === 'minute') m = +x.value; });
      var now = h * 60 + m, pill = $('#openpill'), row = $('#hours li[data-day="' + d + '"]');
      if (row) row.classList.add('today');
      var t = sched[d], txt;
      if (t && now >= t[0] && now < t[1]) { txt = 'Open now. Closes at ' + fmt(t[1]); pill.classList.add('open'); }
      else {
        var nd = d, label = 'today';
        if (!(t && now < t[0])) { for (var i = 1; i <= 7; i++) { nd = (d + i) % 7; if (sched[nd]) { label = i === 1 ? 'tomorrow' : names[nd]; break; } } }
        txt = 'Closed. Opens ' + label + ' at ' + fmt(sched[nd][0]);
      }
      pill.textContent = txt;
    } catch (e) {}
  })();

  var hero = $('#hero'), stage = $('#stage');
  var steps = $$('.step', hero), segs = $$('.seg', hero), fills = $$('.seg b', hero), live = $('#live');
  var N = steps.length;

  if (reduce) { hero.setAttribute('data-step', '3'); }

  var bar = $('#pbar'), cur = -1, ticking = false;
  var apply = function(i){
    cur = i;
    hero.setAttribute('data-step', String(i));
    steps.forEach(function(s, k){
      s.classList.toggle('is-on', k === i);
      s.classList.toggle('is-past', k < i);
      s.setAttribute('aria-hidden', k === i ? 'false' : 'true');
    });
    segs.forEach(function(s, k){ s.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    var h = steps[i].querySelector('.hs');
    if (live && h) live.textContent = 'Step ' + (i + 1) + ' of ' + N + ': ' + h.textContent;
  };
  var update = function(){
    ticking = false;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? clamp(window.scrollY / max, 0, 1) : 0).toFixed(4) + ')';
    if (!canPin) return;
    var r = hero.getBoundingClientRect();
    var off = parseFloat(getComputedStyle(stage).top) || 0;
    var total = hero.offsetHeight - stage.offsetHeight;
    var p = total > 0 ? clamp((off - r.top) / total, 0, 1) : 0;
    var i = Math.min(N - 1, Math.floor(p * N));
    if (i !== cur) apply(i);
    for (var k = 0; k < N; k++) fills[k].style.transform = 'scaleX(' + clamp(p * N - k, 0, 1).toFixed(3) + ')';
  };
  var req = function(){ if (!ticking) { ticking = true; requestAnimationFrame(update); } };

  var fitHero = function(){
    if (!canPin) return;
    var grid = $('.hero-grid', hero), copyEl = $('.copy', hero), visEl = $('.visual', hero), prog = $('.progress', hero);
    if (!grid || !copyEl || !visEl) return;
    var avail = stage.clientHeight - (prog ? prog.offsetHeight : 0) - 12;
    if (avail <= 0) return;
    hero.style.setProperty('--fit', '1');
    var stacked = getComputedStyle(grid).gridTemplateColumns.trim().indexOf(' ') === -1;
    for (var pass = 0; pass < 2; pass++) {
      var need = stacked
        ? copyEl.offsetHeight + visEl.offsetHeight + 10
        : Math.max(copyEl.offsetHeight, visEl.offsetHeight);
      if (need <= avail) break;
      hero.style.setProperty('--fit', Math.max(.62, avail / need).toFixed(3));
    }
  };

  var relayout = function(){
    measure();
    fitHero();
    req();
  };

  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', relayout);
  window.addEventListener('orientationchange', function(){ setTimeout(relayout, 120); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', relayout);
  if (!canPin) {
    steps.forEach(function(s){ s.removeAttribute('aria-hidden'); });
    segs.forEach(function(s){ s.removeAttribute('aria-current'); });
  } else {
    apply(0);
  }
  fitHero();
  update();

  if (canPin) {
    segs.forEach(function(btn, j){
      btn.addEventListener('click', function(){
        var r = hero.getBoundingClientRect();
        var off = parseFloat(getComputedStyle(stage).top) || 0;
        var total = hero.offsetHeight - stage.offsetHeight;
        window.scrollTo({ top: window.scrollY + r.top - off + ((j + 0.5) / N) * total, behavior: reduce ? 'auto' : 'smooth' });
      });
    });
  }

  if (fine && !reduce) {
    var sc = $('.scene', hero), raf = 0, px = 0, py = 0;
    var paint = function(){ raf = 0; sc.style.setProperty('--px', px.toFixed(3)); sc.style.setProperty('--py', py.toFixed(3)); };
    stage.addEventListener('pointermove', function(e){
      var b = sc.getBoundingClientRect();
      px = clamp((e.clientX - (b.left + b.width / 2)) / b.width, -1, 1);
      py = clamp((e.clientY - (b.top + b.height / 2)) / b.height, -1, 1);
      if (!raf) raf = requestAnimationFrame(paint);
    });
    stage.addEventListener('pointerleave', function(){ px = 0; py = 0; if (!raf) raf = requestAnimationFrame(paint); });

    $$('[data-magnetic]').forEach(function(el){
      el.addEventListener('pointermove', function(e){
        var b = el.getBoundingClientRect();
        el.style.transform = 'translate3d(' + ((e.clientX - b.left - b.width / 2) * 0.25).toFixed(1) + 'px,' + ((e.clientY - b.top - b.height / 2) * 0.3).toFixed(1) + 'px,0)';
      });
      el.addEventListener('pointerleave', function(){ el.style.transform = ''; });
    });

    $$('.tilt-card').forEach(function(c){
      var spot = $('.spot', c), f = 0, ev = null;
      var draw = function(){
        f = 0;
        var b = c.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top;
        var ry = ((x / b.width) - 0.5) * 8, rx = (0.5 - (y / b.height)) * 8;
        c.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-4px)';
        spot.style.transform = 'translate3d(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px,0)';
      };
      c.addEventListener('pointerenter', function(){ c.classList.add('hot'); });
      c.addEventListener('pointermove', function(e){ ev = e; if (!f) f = requestAnimationFrame(draw); });
      c.addEventListener('pointerleave', function(){ c.classList.remove('hot'); c.style.transform = ''; });
    });
  }

  var reveals = $$('.reveal'), counters = $$('[data-count]');
  var runCounter = function(el){
    if (el.getAttribute('data-counted')) return;
    el.setAttribute('data-counted', '1');
    var t = +el.getAttribute('data-count'), dec = +(el.getAttribute('data-dec') || 0), dur = 1400, s = performance.now();
    (function f(n){
      var k = Math.min(1, (n - s) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = (t * e).toFixed(dec);
      if (k < 1) requestAnimationFrame(f);
    })(s);
  };
  var show = function(el){
    if (el.classList.contains('in') || el.getAttribute('data-shown')) return;
    el.setAttribute('data-shown', '1');
    el.classList.add('in');
    counters.forEach(function(c){ if (c === el || el.contains(c)) runCounter(c); });
    var done = function(){
      el.classList.remove('reveal', 'in');
      el.style.removeProperty('--rd');
      el.removeEventListener('transitionend', h);
    };
    var h = function(ev){ if (ev.target === el && ev.propertyName === 'transform') done(); };
    if (el.classList.contains('reveal')) el.addEventListener('transitionend', h);
    setTimeout(function(){ if (el.classList.contains('reveal')) done(); }, 2400);
  };

  if (!reduce) {
    reveals.forEach(function(el){
      var idx = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty('--rd', Math.min(idx, 6) * 80 + 'ms');
    });
    counters.forEach(function(c){ c.textContent = (0).toFixed(+(c.getAttribute('data-dec') || 0)); });

    if ('IntersectionObserver' in window) {
      try {
        var io = new IntersectionObserver(function(entries){
          entries.forEach(function(en){
            if (!en.isIntersecting) return;
            var el = en.target;
            io.unobserve(el);
            show(el);
          });
        }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
        reveals.forEach(function(el){ io.observe(el); });
        counters.forEach(function(el){ io.observe(el); });
      } catch (e) {}
    }

    var sweep = function(){
      var vh = window.innerHeight || root.clientHeight;
      reveals.forEach(function(el){
        if (!el.classList.contains('reveal') || el.classList.contains('in')) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.96 && r.bottom > -40) show(el);
      });
      counters.forEach(function(c){
        if (c.getAttribute('data-counted')) return;
        var r = c.getBoundingClientRect();
        if (r.top < vh * 0.96 && r.bottom > 0) runCounter(c);
      });
    };
    window.addEventListener('scroll', sweep, { passive: true });
    window.addEventListener('resize', sweep);
    window.addEventListener('load', function(){ relayout(); sweep(); });
    setTimeout(sweep, 1000);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ relayout(); });
  } else {
    reveals.forEach(function(el){ el.classList.remove('reveal'); });
  }

  var menuBtn = $('#menu-btn'), mnav = $('#mnav');
  var setMenu = function(open){
    if (!menuBtn || !mnav) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mnav.classList.toggle('open', open);
    mnav.setAttribute('aria-hidden', open ? 'false' : 'true');
  };
  if (menuBtn && mnav) {
    menuBtn.addEventListener('click', function(){ setMenu(!mnav.classList.contains('open')); });
    mnav.addEventListener('click', function(e){ if (e.target.closest('a')) setMenu(false); });
    window.addEventListener('resize', function(){ if (window.innerWidth >= 768) setMenu(false); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && mnav.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
  }

  (function(){
    var dlg = $('#booking');
    if (!dlg || BOOK_URL) return;
    var form = $('#bk-form');
    var alertBox = $('#bk-alert');
    var step1 = $('[data-bk-step="1"]'), step2 = $('[data-bk-step="2"]');
    var serviceEl = $('#bk-service'), dateEl = $('#bk-date'), timeEl = $('#bk-time'), nameEl = $('#bk-name'), phoneEl = $('#bk-phone');
    var lastFocus = null;
    var sched = {2:[600,1110],3:[600,1110],4:[600,1200],5:[600,1080],6:[600,1020]};
    var dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

    var isOpenDialog = function(){
      return dlg.hasAttribute('open');
    };
    var open = function(trigger){
      lastFocus = trigger || document.activeElement;
      if (typeof dlg.showModal === 'function') { if (!isOpenDialog()) dlg.showModal(); }
      else { dlg.setAttribute('open', ''); dlg.classList.add('bk-fallback'); }
      var first = step2.hidden ? serviceEl : $('[data-bk-back]');
      if (first) setTimeout(function(){ first.focus(); }, 40);
    };
    var close = function(){
      if (typeof dlg.close === 'function' && isOpenDialog()) dlg.close();
      else { dlg.removeAttribute('open'); dlg.classList.remove('bk-fallback'); }
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };
    dlg.addEventListener('click', function(e){ if (e.target === dlg) close(); });
    $$('[data-bk-close]').forEach(function(b){ b.addEventListener('click', close); });
    dlg.addEventListener('close', function(){ if (lastFocus && lastFocus.focus) lastFocus.focus(); });

    $$('[data-book]').forEach(function(a){
      a.addEventListener('click', function(e){
        e.preventDefault();
        close();
        setMenu(false);
        open(a);
      });
    });

    var fmt = function(m){ var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + (mm ? ':' + (mm < 10 ? '0' : '') + mm : '') + ' ' + ap; };
    var pad = function(n){ return n < 10 ? '0' + n : String(n); };
    var iso = function(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
    var parseISO = function(v){ var p = v.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
    var today = function(){ var d = new Date(); d.setHours(0,0,0,0); return d; };
    var addDays = function(d, n){ var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; };

    dateEl.min = iso(today());
    dateEl.max = iso(addDays(today(), 120));

    var fillTimes = function(){
      var choice = timeEl.value;
      timeEl.innerHTML = '';
      var v = dateEl.value;
      if (!v) { timeEl.innerHTML = '<option value="">Pick a date first</option>'; return; }
      var t = sched[parseISO(v).getDay()];
      if (!t) { timeEl.innerHTML = '<option value="">Closed that day</option>'; return; }
      timeEl.appendChild(new Option('Choose a time', ''));
      for (var m = t[0]; m + 30 <= t[1]; m += 30) {
        var label = fmt(m);
        timeEl.appendChild(new Option(label, String(m)));
      }
      if (choice && timeEl.querySelector('option[value="' + choice + '"]')) timeEl.value = choice;
    };
    dateEl.addEventListener('change', function(){ fillTimes(); clearError(dateEl); });

    var errorEl = function(field){ return $('#' + field.id + '-err'); };
    var clearError = function(field){
      field.removeAttribute('aria-invalid');
      var e = errorEl(field); if (e) e.textContent = '';
    };
    var setError = function(field, msg){
      field.setAttribute('aria-invalid', 'true');
      var e = errorEl(field); if (e) e.textContent = msg;
    };

    var validate = function(){
      var problems = [];
      [serviceEl, dateEl, timeEl, nameEl, phoneEl].forEach(clearError);
      if (!serviceEl.value) { setError(serviceEl, 'Choose the service you want.'); problems.push(serviceEl); }

      if (!dateEl.value) { setError(dateEl, 'Pick a date.'); problems.push(dateEl); }
      else {
        var d = parseISO(dateEl.value);
        d.setHours(0,0,0,0);
        if (isNaN(d.getTime())) { setError(dateEl, 'Pick a valid date.'); problems.push(dateEl); }
        else if (d < today()) { setError(dateEl, 'Pick a date in the future.'); problems.push(dateEl); }
        else if (!sched[d.getDay()]) { setError(dateEl, 'We are closed ' + dayNames[d.getDay()] + 's. Choose Tuesday to Saturday.'); problems.push(dateEl); }
      }

      if (!timeEl.value) { setError(timeEl, 'Pick a time.'); problems.push(timeEl); }

      var nm = nameEl.value.trim();
      if (nm.length < 2) { setError(nameEl, 'Add your name.'); problems.push(nameEl); }

      var digits = phoneEl.value.replace(/[^\d]/g, '');
      if (digits.length < 10) { setError(phoneEl, 'Add a phone number with at least 10 digits.'); problems.push(phoneEl); }

      if (problems.length) {
        alertBox.hidden = false;
        alertBox.textContent = 'Check the highlighted fields, then try again.';
        problems[0].focus();
        return false;
      }
      alertBox.hidden = true;
      alertBox.textContent = '';
      return true;
    };

    var longDate = function(v){
      try {
        return parseISO(v).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
      } catch (e) { return v; }
    };

    var submitBtn = $('#bk-submit');
    var noteEl = $('#bk-note');

    var showSummary = function(saved, failed){
      step1.hidden = true;
      step2.hidden = false;
      if (noteEl) {
        noteEl.textContent = saved
          ? 'Request sent. The salon has your details and will call or text you to confirm your chair.'
          : failed
            ? 'We could not send this request, so nothing was saved. Call or text the salon with these details so they can take your booking.'
            : 'Your request is ready. Call or text the salon with these details and they will confirm your chair.';
      }
      var back = $('[data-bk-back]');
      if (back) back.focus();
    };

    var saveRequest = function(payload){
      return fetch(SB_URL + '/rest/v1/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SB_KEY,
          Authorization: 'Bearer ' + SB_KEY,
          Prefer: 'return=minimal'
        },
        body: JSON.stringify(payload)
      }).then(function(r){
        if (!r.ok) throw new Error('HTTP ' + r.status);
      });
    };

    form.addEventListener('submit', function(e){
      e.preventDefault();
      if (!validate()) return;
      var timeText = fmt(+timeEl.value);
      var name = nameEl.value.trim(), phone = phoneEl.value.trim();
      $('#bk-s-service').textContent = serviceEl.value;
      $('#bk-s-date').textContent = longDate(dateEl.value);
      $('#bk-s-time').textContent = timeText;
      $('#bk-s-name').textContent = name;
      $('#bk-s-phone').textContent = phone;

      var msg = 'Booking request for Beauty Bar: ' + serviceEl.value + ' on ' + longDate(dateEl.value) + ' at ' + timeText + '. Name: ' + name + '. Phone: ' + phone;
      $('#bk-text').href = 'sms:' + TEL + '?body=' + encodeURIComponent(msg);

      if (!SB_ON) { showSummary(false, false); return; }

      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending…'; }
      saveRequest({
        service: serviceEl.value,
        preferred_date: dateEl.value,
        preferred_time: timeText,
        customer_name: name,
        phone: phone
      }).then(function(){
        showSummary(true, false);
      }).catch(function(){
        showSummary(false, true);
      }).then(function(){
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Review request'; }
      });
    });

    var backBtn = $('[data-bk-back]');
    if (backBtn) backBtn.addEventListener('click', function(){
      step2.hidden = true;
      step1.hidden = false;
      serviceEl.focus();
    });

    [serviceEl, timeEl, nameEl, phoneEl].forEach(function(f){ f.addEventListener('input', function(){ clearError(f); }); });
    fillTimes();
  })();

  (function(){
    if (!SB_ON) return;
    var section = $('#work'), grid = $('#work-grid'), modal = $('#work-modal');
    if (!section || !grid || !modal) return;

    var titleEl = $('#wkm-title'), descEl = $('#wkm-desc');
    var imgEl = $('#wkm-img'), capEl = $('#wkm-caption'), figureEl = $('#wkm-figure');
    var compareEl = $('#wkm-compare'), beforeEl = $('#wkm-before'), afterEl = $('#wkm-after');
    var thumbsEl = $('#wkm-thumbs'), navEl = $('#wkm-nav'), countEl = $('#wkm-count');

    var project = null, shots = [], at = 0;

    var photoURL = function(path){
      return SB_URL + '/storage/v1/object/public/work-photos/' + String(path || '').split('/').map(encodeURIComponent).join('/');
    };
    var byOrder = function(a, b){ return (a.sort_order || 0) - (b.sort_order || 0); };
    var label = function(n){ return n + (n === 1 ? ' photo' : ' photos'); };

    var paint = function(){
      if (!shots.length) return;
      var shot = shots[at];
      imgEl.src = photoURL(shot.storage_path);
      imgEl.alt = shot.caption || (project.title || 'Project photo');
      capEl.textContent = shot.caption || '';
      capEl.hidden = !shot.caption;
      countEl.textContent = (at + 1) + ' of ' + shots.length;
      Array.prototype.forEach.call(thumbsEl.children, function(btn, i){
        btn.setAttribute('aria-current', i === at ? 'true' : 'false');
      });
    };

    var go = function(i){
      if (!shots.length) return;
      at = (i + shots.length) % shots.length;
      paint();
    };

    var buildThumbs = function(){
      thumbsEl.textContent = '';
      if (shots.length < 2) return;
      shots.forEach(function(shot, i){
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'wkm-thumb';
        b.setAttribute('aria-label', 'Photo ' + (i + 1) + (shot.caption ? ': ' + shot.caption : ''));
        var im = document.createElement('img');
        im.src = photoURL(shot.storage_path);
        im.alt = '';
        im.loading = 'lazy';
        b.appendChild(im);
        b.addEventListener('click', function(){ go(i); });
        thumbsEl.appendChild(b);
      });
    };

    var open = function(p){
      project = p;
      var all = (p.project_images || []).slice().sort(byOrder);
      var before = null, after = null;
      all.forEach(function(s){
        if (s.role === 'before' && !before) before = s;
        if (s.role === 'after' && !after) after = s;
      });

      var pair = !!(before && after);
      compareEl.hidden = !pair;
      if (pair) {
        beforeEl.src = photoURL(before.storage_path);
        beforeEl.alt = before.caption || ('Before: ' + (p.title || 'the transformation'));
        afterEl.src = photoURL(after.storage_path);
        afterEl.alt = after.caption || ('After: ' + (p.title || 'the transformation'));
      } else {
        beforeEl.removeAttribute('src');
        afterEl.removeAttribute('src');
      }

      shots = pair ? all.filter(function(s){ return s.role !== 'before' && s.role !== 'after'; }) : all;
      at = 0;

      titleEl.textContent = p.title || 'Project';
      descEl.textContent = p.description || '';
      descEl.hidden = !p.description;
      figureEl.hidden = shots.length === 0;
      navEl.hidden = shots.length < 2;
      thumbsEl.hidden = shots.length < 2;
      buildThumbs();
      paint();

      if (typeof modal.showModal === 'function') { if (!modal.hasAttribute('open')) modal.showModal(); }
      else { modal.setAttribute('open', ''); modal.classList.add('wkm-fallback'); }
      var close = modal.querySelector('[data-wkm-close]');
      if (close) setTimeout(function(){ close.focus(); }, 30);
    };

    var close = function(){
      if (typeof modal.close === 'function' && modal.hasAttribute('open')) modal.close();
      else { modal.removeAttribute('open'); modal.classList.remove('wkm-fallback'); }
    };

    var card = function(p){
      var imgs = (p.project_images || []).slice().sort(byOrder);
      var lead = imgs.filter(function(s){ return s.role === 'gallery'; })[0] || imgs[0];
      var wrap = document.createElement('article');
      wrap.className = 'proj';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'proj-btn';
      btn.setAttribute('aria-label', 'Open project: ' + (p.title || 'Project'));

      var media = document.createElement('span');
      media.className = 'proj-media';
      var img = document.createElement('img');
      img.src = photoURL(lead.storage_path);
      img.alt = lead.caption || (p.title || 'Project photo');
      img.loading = 'lazy';
      img.decoding = 'async';
      media.appendChild(img);
      var tag = document.createElement('span');
      tag.className = 'proj-tag';
      tag.textContent = label(imgs.length);
      media.appendChild(tag);
      btn.appendChild(media);

      var text = document.createElement('span');
      text.className = 'proj-text';
      var h = document.createElement('span');
      h.className = 'proj-title';
      h.textContent = p.title || 'Project';
      text.appendChild(h);
      if (p.description) {
        var d = document.createElement('span');
        d.className = 'proj-desc';
        d.textContent = p.description;
        text.appendChild(d);
      }
      var cta = document.createElement('span');
      cta.className = 'proj-cta';
      cta.textContent = 'View project';
      var arrow = document.createElement('i');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '\u2192';
      cta.appendChild(arrow);
      text.appendChild(cta);
      btn.appendChild(text);

      btn.addEventListener('click', function(){ open(p); });
      wrap.appendChild(btn);
      return wrap;
    };

    modal.addEventListener('click', function(e){ if (e.target === modal) close(); });
    var closeBtn = modal.querySelector('[data-wkm-close]');
    if (closeBtn) closeBtn.addEventListener('click', close);
    var prev = modal.querySelector('[data-wkm-prev]'), next = modal.querySelector('[data-wkm-next]');
    if (prev) prev.addEventListener('click', function(){ go(at - 1); });
    if (next) next.addEventListener('click', function(){ go(at + 1); });
    modal.addEventListener('keydown', function(e){
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
    });

    fetch(SB_URL + '/rest/v1/projects?select=id,title,description,project_images(id,storage_path,caption,role,sort_order)&published=eq.true&order=sort_order.asc', {
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }
    }).then(function(r){
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function(data){
      var list = (Array.isArray(data) ? data : []).filter(function(p){
        return p.project_images && p.project_images.length;
      });
      if (!list.length) return;
      list.forEach(function(p){ grid.appendChild(card(p)); });
      $$('[data-work-link]').forEach(function(a){ a.hidden = false; });
      section.hidden = false;
    }).catch(function(){
    });
  })();
})();
