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
  var pad2 = function(n){ return n < 10 ? '0' + n : String(n); };

  /* Footer year */
  var yrEl = $('#yr');
  if (yrEl) yrEl.textContent = String(new Date().getFullYear());

  /* ==========================================================================
     Complete Verified Service Catalog — Beauty Bar by Haley Russell (34 items)
     Signature / main specialties are placed right at the front.
     ========================================================================== */
  var CAT_LABELS = {
    signature: 'Signature',
    color: 'Color & Tone',
    blonding: 'Blonding & Highlights',
    bridal: 'Bridal & Styling',
    cuts: 'Cuts & Beard',
    makeup: 'Makeup & Masks'
  };

  var SERVICES = [
    /* --- Front / Signature Specialties (8) matching @beautybarsaloncolleyville focus --- */
    { name: 'Partial Balayage', cat: 'blonding', sig: true, tag: 'Signature \u00b7 Dimensional color', desc: 'Hand-painted brightness through the crown and face frame designed for effortless, soft grow-out.' },
    { name: 'Full Babylight', cat: 'blonding', sig: true, tag: 'Signature \u00b7 Blonding specialist', desc: 'Ultra-fine woven highlights across the entire head for bright, seamless, sunlit blonde dimension.' },
    { name: 'All Over Color', cat: 'color', sig: true, tag: 'Signature \u00b7 Full color', desc: 'Single-process root-to-end color for deep shine, rich tone shifts, or refreshing faded lengths evenly.' },
    { name: 'Custom Color', cat: 'color', sig: true, tag: 'Signature \u00b7 Bespoke formula', desc: 'Tailored multi-dimensional formulation built around your natural depth, undertone, and inspiration photos.' },
    { name: 'Color Correction', cat: 'color', sig: true, tag: 'Signature \u00b7 Corrective work', desc: 'Thoughtful corrective rebalancing for uneven tone, banding, or past box dye with hair integrity first.' },
    { name: 'Bridal Updo', cat: 'bridal', sig: true, tag: 'Signature \u00b7 Wedding specialist', desc: 'Structured or softly pinned wedding-day styling engineered to hold cleanly through every photo and dance.' },
    { name: 'Bridal Trial', cat: 'bridal', sig: true, tag: 'Signature \u00b7 Bridal preview', desc: 'Unhurried wedding-hair preview to refine placement, veil fit, and details before the big day.' },
    { name: 'Event Styling', cat: 'bridal', sig: true, tag: 'Signature \u00b7 Formal styling', desc: 'Polished waves, smooth texture, or tailored formal styling for galas, shoots, proms, and celebrations.' },

    /* --- Additional Color & Tone --- */
    { name: 'Base Color', cat: 'color', sig: false, tag: 'Color \u00b7 Maintenance', desc: 'Targeted base application matched cleanly to your existing shade for smooth regrowth coverage.' },
    { name: 'Coloring Technique', cat: 'color', sig: false, tag: 'Color \u00b7 Specialty technique', desc: 'Specialized placement and blending techniques crafted for nuanced tonal depth and shine.' },
    { name: 'Hair Color', cat: 'color', sig: false, tag: 'Color \u00b7 Full service', desc: 'Classic salon hair color formulated around your desired richness, warmth, or cool balance.' },
    { name: 'Mens Color', cat: 'color', sig: false, tag: 'Color \u00b7 Men\u2019s grooming', desc: 'Natural-looking tone refresh or subtle gray blending tailored for low-maintenance grow-out.' },
    { name: 'Permanent Color', cat: 'color', sig: false, tag: 'Color \u00b7 Long-wear coverage', desc: 'Full-coverage permanent formula delivering lasting richness, vibrant tone, and dependable gray coverage.' },
    { name: 'Root Retouch', cat: 'color', sig: false, tag: 'Color \u00b7 Regrowth maintenance', desc: 'Precise root application keeping your seamless shade fresh between full-length appointments.' },
    { name: 'Touch Up', cat: 'color', sig: false, tag: 'Color \u00b7 Quick refresh', desc: 'Focused between-visit touch up to tidy visible regrowth around the part and hairline.' },

    /* --- Additional Blonding & Highlights --- */
    { name: 'Bleach Retouch', cat: 'blonding', sig: false, tag: 'Blonding \u00b7 Root lightening', desc: 'Controlled regrowth lightening timed carefully for crisp, even blonde lift without overlapping.' },
    { name: 'Bleach Wash', cat: 'blonding', sig: false, tag: 'Blonding \u00b7 Gentle clarify', desc: 'Diluted lightening wash to softly lift old pigment buildup, ease brassiness, or prep for fresh tone.' },
    { name: 'Face Framing Highlights', cat: 'blonding', sig: false, tag: 'Blonding \u00b7 Brightening', desc: 'Strategic brightness placed around the hairline to softly illuminate features between full sessions.' },
    { name: 'Full Highlight', cat: 'blonding', sig: false, tag: 'Blonding \u00b7 All-over lift', desc: 'Traditional full-head foil highlights delivering bright contrast and cohesive dimension throughout.' },
    { name: 'Partial Highlight', cat: 'blonding', sig: false, tag: 'Blonding \u00b7 Crown & sides', desc: 'Foil placement focused through the top and sides to refresh brightness while preserving natural depth.' },
    { name: 'Partial Lowlight', cat: 'blonding', sig: false, tag: 'Blonding \u00b7 Added depth', desc: 'Richer ribbons woven through lighter hair to restore contrast, warmth, and dimensional fullness.' },

    /* --- Additional Bridal & Styling --- */
    { name: 'Blowdry And Style', cat: 'bridal', sig: false, tag: 'Styling \u00b7 Signature finish', desc: 'Smooth, bouncy salon blowdry finished with volume, polish, or soft bends ready for the day.' },
    { name: 'Shampoo Style', cat: 'bridal', sig: false, tag: 'Styling \u00b7 Wash & finish', desc: 'Relaxing cleanse and conditioned style leaving hair light, glossy, and freshly shaped.' },
    { name: 'Updo / Style', cat: 'bridal', sig: false, tag: 'Styling \u00b7 Pinned & formal', desc: 'Classic chignon, textured half-up, or custom pinned look tailored to your occasion and outfit.' },

    /* --- Cuts & Beard --- */
    { name: 'Women\u2019s Haircut', cat: 'cuts', sig: false, tag: 'Cuts \u00b7 Precision cut', desc: 'Customized shaping and movement cut to complement your face shape, texture, and daily styling routine.' },
    { name: 'Beard Trim', cat: 'cuts', sig: false, tag: 'Grooming \u00b7 Shape & line', desc: 'Crisp cheek and neck lines, balanced length graduation, and a clean, unhurried finish.' },
    { name: 'Kids Cut', cat: 'cuts', sig: false, tag: 'Cuts \u00b7 Gentle & neat', desc: 'Patient, clean haircut tailored for kids with comfortable styling and easy everyday upkeep.' },
    { name: 'Men\'s Cut', cat: 'cuts', sig: false, tag: 'Cuts \u00b7 Tailored shape', desc: 'Clean, structured cut refined around your growth pattern for effortless daily grooming.' },
    { name: 'Men\u2019s Haircut', cat: 'cuts', sig: false, tag: 'Cuts \u00b7 Full haircut', desc: 'Complete men\u2019s haircut with crisp detailing around the ears, neckline, and crown.' },
    { name: 'Women\u2019s Cut', cat: 'cuts', sig: false, tag: 'Cuts \u00b7 Shape & refresh', desc: 'Fresh trim or tailored restyle to remove split ends and bring back healthy movement.' },

    /* --- Makeup & Treatments --- */
    { name: 'Makeup Application', cat: 'makeup', sig: false, tag: 'Makeup \u00b7 Full glam or soft', desc: 'Custom camera-ready makeup application balanced for skin tone, wear time, and event lighting.' },
    { name: 'Makeup Tutorial', cat: 'makeup', sig: false, tag: 'Makeup \u00b7 One-on-one lesson', desc: 'Personalized hands-on lesson covering everyday techniques, brushes, and shade placement.' },
    { name: 'Olaplex Moisture Mask', cat: 'makeup', sig: false, tag: 'Treatment \u00b7 Bond & hydration', desc: 'Intensive Olaplex bond-supporting moisture infusion restoring softness, shine, and elasticity.' },
    { name: 'Moisture Mask Treatment', cat: 'makeup', sig: false, tag: 'Treatment \u00b7 Deep conditioning', desc: 'Rich restorative hydration treatment soothing dry, lightened, or heat-styled strands.' }
  ];

  /* Resilient image fallback */
  $$('.media-fallback img').forEach(function(img){
    var markBroken = function(){ if (img.parentElement) img.parentElement.classList.add('is-broken'); };
    if (img.complete && img.naturalWidth === 0) markBroken();
    img.addEventListener('error', markBroken);
  });

  /* --------------------------------------------------------------------------
     Header Scroll State & Subtle Scroll-Cue Fade
     -------------------------------------------------------------------------- */
  var header = $('#site-header');
  var heroScrollCue = $('.hero-scroll');
  var syncHeader = function(){
    var y = window.scrollY || 0;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (heroScrollCue) {
      heroScrollCue.style.opacity = y > 120 ? '0' : '';
      heroScrollCue.style.pointerEvents = y > 120 ? 'none' : '';
    }
  };
  syncHeader();
  window.addEventListener('scroll', syncHeader, { passive: true });

  /* --------------------------------------------------------------------------
     Silky Smooth Anchor Scrolling
     -------------------------------------------------------------------------- */
  document.addEventListener('click', function(e){
    var link = e.target.closest('a[href^="#"]');
    if (!link || link.hasAttribute('data-book')) return;
    var id = link.getAttribute('href');
    if (!id || id === '#' || id.length < 2) return;
    var target = $(id);
    if (!target) return;
    e.preventDefault();
    var navH = header ? header.offsetHeight : 72;
    var dest = id === '#top' ? 0 : Math.max(0, target.getBoundingClientRect().top + window.scrollY - navH + 2);
    if (reduce) { window.scrollTo(0, dest); return; }
    var startY = window.scrollY, dist = dest - startY;
    if (Math.abs(dist) < 2) return;
    var dur = clamp(Math.abs(dist) * 0.44, 420, 860);
    var t0 = performance.now();
    var easeOutQuart = function(t){ return 1 - Math.pow(1 - t, 4); };
    (function step(now){
      var k = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, startY + dist * easeOutQuart(k));
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  });

  /* --------------------------------------------------------------------------
     Magnetic Primary CTAs (Fine Pointer Only)
     -------------------------------------------------------------------------- */
  if (fine && !reduce) {
    $$('[data-magnetic]').forEach(function(el){
      el.addEventListener('pointermove', function(e){
        var b = el.getBoundingClientRect();
        var dx = clamp((e.clientX - b.left - b.width / 2) * 0.14, -5, 5);
        var dy = clamp((e.clientY - b.top - b.height / 2) * 0.18, -4, 4);
        el.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
      });
      el.addEventListener('pointerleave', function(){ el.style.transform = ''; });
    });
  }

  /* --------------------------------------------------------------------------
     Smooth Lerped Parallax Images + Alternating Column Float
     -------------------------------------------------------------------------- */
  if (!reduce) {
    var pItems = $$('[data-parallax]').map(function(el){
      var speed = parseFloat(el.getAttribute('data-parallax')) || 0.12;
      var isHero = !!el.closest('.hero');
      return { el: el, speed: speed, isHero: isHero, scale: isHero ? 1.08 : 1.12, cur: 0, tgt: 0 };
    });
    var colItems = $$('[data-col-parallax]').map(function(el){
      return { el: el, speed: parseFloat(el.getAttribute('data-col-parallax')) || 0.04, cur: 0, tgt: 0 };
    });

    if (pItems.length || colItems.length) {
      var pRunning = false;
      var updateParallaxTargets = function(){
        var vh = window.innerHeight || 800;
        var desktop = window.innerWidth > 920;
        pItems.forEach(function(item){
          var wrap = item.el.parentElement;
          if (!wrap) return;
          var r = wrap.getBoundingClientRect();
          if (item.isHero) {
            item.tgt = clamp((window.scrollY || 0) * item.speed, 0, r.height * 0.08);
          } else {
            var delta = (r.top + r.height * 0.5) - (vh * 0.5);
            var max = r.height * 0.06;
            item.tgt = clamp(-delta * item.speed, -max, max);
          }
        });
        colItems.forEach(function(col){
          if (!desktop) { col.tgt = 0; return; }
          var r = col.el.getBoundingClientRect();
          var delta = (r.top + r.height * 0.5) - (vh * 0.5);
          col.tgt = clamp(delta * col.speed, -26, 26);
        });
      };

      var tickParallax = function(){
        var moving = false;
        pItems.forEach(function(item){
          var d = item.tgt - item.cur;
          if (Math.abs(d) > 0.12) { item.cur += d * 0.11; moving = true; }
          else item.cur = item.tgt;
          item.el.style.transform = 'translate3d(0,' + item.cur.toFixed(2) + 'px,0) scale(' + item.scale + ')';
        });
        colItems.forEach(function(col){
          var d = col.tgt - col.cur;
          if (Math.abs(d) > 0.12) { col.cur += d * 0.1; moving = true; }
          else col.cur = col.tgt;
          col.el.style.transform = col.cur ? 'translate3d(0,' + col.cur.toFixed(2) + 'px,0)' : '';
        });
        if (moving) requestAnimationFrame(tickParallax);
        else pRunning = false;
      };

      var kickParallax = function(){
        updateParallaxTargets();
        if (!pRunning) { pRunning = true; requestAnimationFrame(tickParallax); }
      };

      updateParallaxTargets();
      pItems.forEach(function(item){
        item.cur = item.tgt;
        item.el.style.transform = 'translate3d(0,' + item.cur.toFixed(2) + 'px,0) scale(' + item.scale + ')';
      });
      window.addEventListener('scroll', kickParallax, { passive: true });
      window.addEventListener('resize', kickParallax, { passive: true });
    }
  }

  /* --------------------------------------------------------------------------
     Scroll-Triggered Reveals, Card Fan-Ins, Curtains, Sweeping Rules & Counters
     -------------------------------------------------------------------------- */
  var counters = $$('[data-count]');
  var runCounter = function(el){
    if (el.getAttribute('data-counted')) return;
    el.setAttribute('data-counted', '1');
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    var dur = 980, start = performance.now();
    (function tick(now){
      var k = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = (target * eased).toFixed(dec);
      if (k < 1) requestAnimationFrame(tick);
      else el.textContent = target.toFixed(dec);
    })(start);
  };

  var revealEl = function(el){
    if (el.classList.contains('in') || el.getAttribute('data-shown')) return;
    el.setAttribute('data-shown', '1');
    el.classList.add('in');
    counters.forEach(function(c){
      if (c === el || el.contains(c)) runCounter(c);
    });
  };

  var revealObserver = null;
  var observeRevealNodes = function(root){
    var nodes = $$('[data-reveal], [data-card-reveal], [data-curtain], [data-line]', root);
    if (reduce) {
      nodes.forEach(function(el){ el.classList.add('in'); });
      return;
    }
    nodes.forEach(function(el){
      if (el.classList.contains('in')) return;
      if (revealObserver) revealObserver.observe(el);
      else revealEl(el);
    });
  };

  if (!reduce) {
    $$('[data-stagger]').forEach(function(group){
      $$('[data-reveal]', group).forEach(function(kid, idx){
        kid.style.setProperty('--rd', Math.min(idx, 6) * 75 + 'ms');
      });
    });
    $$('.eg-card[data-card-reveal]').forEach(function(card, idx){
      card.style.setProperty('--rd', (idx % 2) * 110 + 'ms');
    });
    counters.forEach(function(c){
      c.textContent = (0).toFixed(parseInt(c.getAttribute('data-dec') || '0', 10));
    });

    if ('IntersectionObserver' in window) {
      try {
        revealObserver = new IntersectionObserver(function(entries){
          entries.forEach(function(en){
            if (!en.isIntersecting) return;
            revealObserver.unobserve(en.target);
            revealEl(en.target);
          });
        }, { threshold: 0.08, rootMargin: '0px 0px -3% 0px' });
      } catch (e) { revealObserver = null; }
    }

    observeRevealNodes(document);

    var sweepReveals = function(){
      var vh = window.innerHeight || document.documentElement.clientHeight;
      $$('[data-reveal], [data-card-reveal], [data-curtain], [data-line]').forEach(function(el){
        if (el.classList.contains('in')) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.96 && r.bottom > -20) revealEl(el);
      });
    };
    window.addEventListener('scroll', sweepReveals, { passive: true });
    window.addEventListener('resize', sweepReveals, { passive: true });
    window.addEventListener('load', sweepReveals);
    setTimeout(sweepReveals, 500);
  } else {
    observeRevealNodes(document);
  }

  /* --------------------------------------------------------------------------
     Interactive Signature-First 34-Service Menu (#services)
     -------------------------------------------------------------------------- */
  (function(){
    var listEl = $('#menu-list');
    var tabs = $$('.svc-tab', $('#svc-filters'));
    var summaryEl = $('#svc-summary');
    var toggleBtn = $('#svc-toggle-all');
    if (!listEl) return;

    var activeCat = 'signature';

    var filtered = function(cat){
      if (cat === 'all') return SERVICES;
      if (cat === 'signature') return SERVICES.filter(function(s){ return s.sig; });
      return SERVICES.filter(function(s){ return s.cat === cat; });
    };

    var renderMenu = function(cat, animate){
      activeCat = cat;
      var items = filtered(cat);
      listEl.textContent = '';

      items.forEach(function(svc, idx){
        var li = document.createElement('li');
        li.className = 'menu-row' + (animate && !reduce ? ' row-enter' : '');
        li.style.setProperty('--ri', String(Math.min(idx, 14)));

        var num = document.createElement('span');
        num.className = 'menu-idx';
        num.textContent = pad2(idx + 1);
        li.appendChild(num);

        var main = document.createElement('div');
        main.className = 'menu-main';
        var catP = document.createElement('p');
        catP.className = 'menu-cat';
        catP.textContent = svc.tag;
        main.appendChild(catP);

        var h3 = document.createElement('h3');
        h3.className = 'menu-name';
        h3.textContent = svc.name;
        main.appendChild(h3);

        var desc = document.createElement('p');
        desc.className = 'menu-desc';
        desc.textContent = svc.desc;
        main.appendChild(desc);
        li.appendChild(main);

        var act = document.createElement('div');
        act.className = 'menu-act';
        var a = document.createElement('a');
        a.className = 'elink';
        a.href = '#book';
        a.setAttribute('data-book', '');
        a.setAttribute('data-service', svc.name);
        var sp = document.createElement('span');
        sp.textContent = 'Request service';
        var arr = document.createElement('span');
        arr.className = 'arrow';
        arr.setAttribute('aria-hidden', 'true');
        arr.textContent = '\u2192';
        a.appendChild(sp);
        a.appendChild(arr);
        act.appendChild(a);
        li.appendChild(act);

        listEl.appendChild(li);
      });

      tabs.forEach(function(t){
        var on = t.getAttribute('data-cat') === cat;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });

      if (summaryEl) {
        if (cat === 'signature') {
          summaryEl.textContent = 'Showing ' + items.length + ' signature specialties \u00b7 Switch tabs or expand to view all ' + SERVICES.length + ' services';
        } else if (cat === 'all') {
          summaryEl.textContent = 'Showing all ' + items.length + ' salon services \u00b7 Signature specialties listed first';
        } else {
          summaryEl.textContent = 'Showing ' + items.length + ' services in ' + (CAT_LABELS[cat] || cat);
        }
      }

      if (toggleBtn) {
        var span = toggleBtn.querySelector('span');
        var arrow = toggleBtn.querySelector('.arrow');
        if (cat === 'all') {
          if (span) span.textContent = 'Show signature highlights';
          if (arrow) arrow.textContent = '\u2191';
        } else {
          if (span) span.textContent = 'View all ' + SERVICES.length + ' services';
          if (arrow) arrow.textContent = '\u2193';
        }
      }
    };

    tabs.forEach(function(t){
      t.addEventListener('click', function(){
        renderMenu(t.getAttribute('data-cat'), true);
      });
    });

    if (toggleBtn) {
      toggleBtn.addEventListener('click', function(){
        var next = activeCat === 'all' ? 'signature' : 'all';
        renderMenu(next, true);
        if (next === 'signature') {
          var sec = $('#services');
          if (sec) sec.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        }
      });
    }

    renderMenu('signature', false);
  })();

  /* --------------------------------------------------------------------------
     Quiet 10→1 Hair Level Guide (#method)
     -------------------------------------------------------------------------- */
  (function(){
    var guide = $('#level-guide');
    if (!guide) return;
    var swatches = $$('.lvl-swatch', guide);
    var codeEl = $('#lvl-code'), recEl = $('#lvl-rec');
    var bookEl = $('#lvl-book'), bookLbl = $('#lvl-book-label');

    var LEVELS = {
      10: { name: 'Lightest Blonde', rec: 'Full Babylight & Bleach Retouch', svc: 'Full Babylight' },
      9:  { name: 'Very Light Blonde', rec: 'Bleach Retouch & Toning', svc: 'Bleach Retouch' },
      8:  { name: 'Light Blonde', rec: 'Full Highlight & Face Frame', svc: 'Full Highlight' },
      7:  { name: 'Medium Blonde', rec: 'Partial Highlight & Bleach Wash', svc: 'Partial Highlight' },
      6:  { name: 'Dark Blonde', rec: 'Partial Balayage & Lowlights', svc: 'Partial Balayage' },
      5:  { name: 'Light Brown', rec: 'Partial Balayage & Custom Color', svc: 'Partial Balayage' },
      4:  { name: 'Medium Brown', rec: 'All Over Color & Base Color', svc: 'All Over Color' },
      3:  { name: 'Dark Brown', rec: 'Custom Color & Root Retouch', svc: 'Custom Color' },
      2:  { name: 'Darkest Brown', rec: 'Permanent Color & Gloss', svc: 'Permanent Color' },
      1:  { name: 'Black', rec: 'All Over Color & Olaplex Mask', svc: 'All Over Color' }
    };

    var selectLevel = function(lv){
      var info = LEVELS[lv] || LEVELS[5];
      var colorLabel = 'Level ' + pad2(lv) + ' \u00b7 ' + info.name;
      swatches.forEach(function(btn){
        var on = +btn.getAttribute('data-level') === lv;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (codeEl) codeEl.textContent = colorLabel;
      if (recEl) recEl.textContent = info.rec;
      if (bookEl) {
        bookEl.setAttribute('data-service', info.svc);
        bookEl.setAttribute('data-color', colorLabel);
      }
      if (bookLbl) bookLbl.textContent = 'Request ' + info.svc + ' (Level ' + pad2(lv) + ')';
    };

    swatches.forEach(function(btn){
      btn.addEventListener('click', function(){ selectLevel(+btn.getAttribute('data-level')); });
    });
    selectLevel(5);
  })();

  /* --------------------------------------------------------------------------
     Live Opening Hours (America/Chicago, truthful salon schedule)
     -------------------------------------------------------------------------- */
  (function(){
    var sched = { 2: [600, 1110], 3: [600, 1110], 4: [600, 1200], 5: [600, 1080], 6: [600, 1020] };
    var names = { 0: 'Sunday', 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday', 6: 'Saturday' };
    var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var fmt = function(m){
      var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      return h + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap;
    };
    try {
      var p = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Chicago',
        weekday: 'short',
        hour: 'numeric',
        minute: 'numeric',
        hour12: false
      }).formatToParts(new Date());
      var d = 0, h = 0, m = 0;
      p.forEach(function(x){
        if (x.type === 'weekday') d = map[x.value];
        if (x.type === 'hour') h = +x.value % 24;
        if (x.type === 'minute') m = +x.value;
      });
      var now = h * 60 + m;
      var statusEl = $('#openpill');
      var row = $('#hours li[data-day="' + d + '"]');
      if (row) row.classList.add('today');
      var t = sched[d], txt;
      if (t && now >= t[0] && now < t[1]) {
        txt = 'Open now \u00b7 Closes at ' + fmt(t[1]) + ' CT';
        if (statusEl) statusEl.classList.add('open');
      } else {
        var nd = d, label = 'today';
        if (!(t && now < t[0])) {
          for (var i = 1; i <= 7; i++) {
            nd = (d + i) % 7;
            if (sched[nd]) { label = i === 1 ? 'tomorrow' : names[nd]; break; }
          }
        }
        txt = 'Closed now \u00b7 Opens ' + label + ' at ' + fmt(sched[nd][0]) + ' CT';
      }
      if (statusEl) statusEl.textContent = txt;
    } catch (e) {}
  })();

  /* --------------------------------------------------------------------------
     Mobile Slide-Out Menu Drawer
     -------------------------------------------------------------------------- */
  var menuBtn = $('#menu-btn'), mnav = $('#mnav');
  var setMenu = function(open){
    if (!menuBtn || !mnav) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    var label = menuBtn.querySelector('span');
    if (label) label.textContent = open ? 'Close' : 'Menu';
    mnav.classList.toggle('open', open);
    mnav.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (header) header.classList.toggle('menu-open', open);
  };
  if (menuBtn && mnav) {
    menuBtn.addEventListener('click', function(){ setMenu(!mnav.classList.contains('open')); });
    mnav.addEventListener('click', function(e){ if (e.target.closest('a')) setMenu(false); });
    window.addEventListener('resize', function(){ if (window.innerWidth > 920) setMenu(false); });
    document.addEventListener('keydown', function(e){
      if (e.key === 'Escape' && mnav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
    });
  }

  /* --------------------------------------------------------------------------
     Booking Request Modal with Scrollable Editorial Full-Menu Service Picker
     -------------------------------------------------------------------------- */
  var openBookingGlobal = null;
  (function(){
    var dlg = $('#booking');
    if (!dlg || BOOK_URL) return;
    var form = $('#bk-form');
    var alertBox = $('#bk-alert');
    var step1 = $('[data-bk-step="1"]'), step2 = $('[data-bk-step="2"]');
    var serviceEl = $('#bk-service');
    var svcSearchEl = $('#bk-svc-search');
    var svcListEl = $('#bk-svc-list');
    var svcSelectedEl = $('#bk-svc-selected');
    var svcCatBtns = $$('[data-bk-cat]', dlg);
    var colorInputEl = $('#bk-color');
    var colorCustomEl = $('#bk-color-custom');
    var colorSelectedEl = $('#bk-color-selected');
    var colorBtns = $$('[data-bk-color]', dlg);
    var dateEl = $('#bk-date'), timeEl = $('#bk-time');
    var nameEl = $('#bk-name'), phoneEl = $('#bk-phone'), emailEl = $('#bk-email'), notesEl = $('#bk-notes');
    var submitBtn = $('#bk-submit'), feedbackBox = $('#bk-feedback'), statusLabel = $('#bk-status-label'), noteEl = $('#bk-note');
    var lastFocus = null;
    var lastPhoneVal = '';
    var pickerCat = 'all';
    var sched = { 2: [600, 1110], 3: [600, 1110], 4: [600, 1200], 5: [600, 1080], 6: [600, 1020] };
    var dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    var formatUSPhone = function(raw){
      var d = String(raw || '').replace(/\D/g, '');
      if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
      d = d.slice(0, 10);
      if (!d) return '';
      if (d.length <= 3) return '(' + d;
      if (d.length <= 6) return '(' + d.slice(0, 3) + ') ' + d.slice(3);
      return '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6);
    };

    var setSelectedColor = function(val, fromCustom){
      var clean = String(val || '').trim();
      if (colorInputEl) colorInputEl.value = clean;
      if (colorSelectedEl) colorSelectedEl.textContent = clean || 'No specific shade';
      var matchedPreset = false;
      colorBtns.forEach(function(btn){
        var btnVal = btn.getAttribute('data-bk-color') || '';
        var on = !!clean && btnVal === clean;
        if (on) matchedPreset = true;
        if (btn.classList.contains('bk-swatch')) {
          btn.classList.toggle('is-active', on);
        } else {
          btn.classList.toggle('is-on', on);
        }
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (!fromCustom && colorCustomEl) {
        colorCustomEl.value = matchedPreset ? '' : clean;
      }
    };

    colorBtns.forEach(function(btn){
      btn.addEventListener('click', function(){
        var next = btn.getAttribute('data-bk-color') || '';
        var current = colorInputEl ? colorInputEl.value : '';
        setSelectedColor(next && current === next ? '' : next, false);
      });
    });
    if (colorCustomEl) {
      colorCustomEl.addEventListener('input', function(){
        setSelectedColor(colorCustomEl.value, true);
      });
    }

    var errorEl = function(field){ return $('#' + field.id + '-err'); };
    var clearError = function(field){
      if (!field) return;
      field.removeAttribute('aria-invalid');
      if (field === serviceEl && svcListEl) svcListEl.classList.remove('is-invalid');
      var e = errorEl(field); if (e) e.textContent = '';
    };
    var setError = function(field, msg){
      if (!field) return;
      field.setAttribute('aria-invalid', 'true');
      if (field === serviceEl && svcListEl) svcListEl.classList.add('is-invalid');
      var e = errorEl(field); if (e) e.textContent = msg;
    };

    var setSelectedService = function(name){
      serviceEl.value = name || '';
      if (svcSelectedEl) svcSelectedEl.textContent = name || 'None selected';
      if (svcListEl) {
        $$('.bk-svc-opt', svcListEl).forEach(function(btn){
          btn.setAttribute('aria-selected', btn.getAttribute('data-val') === name ? 'true' : 'false');
        });
      }
      if (name) clearError(serviceEl);
    };

    var renderPicker = function(scrollToSelected){
      if (!svcListEl) return;
      var q = (svcSearchEl && svcSearchEl.value || '').trim().toLowerCase();
      var chosen = serviceEl.value;
      svcListEl.textContent = '';

      var matches = SERVICES.filter(function(s){
        var catOk = pickerCat === 'all' || (pickerCat === 'signature' ? s.sig : s.cat === pickerCat);
        if (!catOk) return false;
        if (!q) return true;
        return s.name.toLowerCase().indexOf(q) !== -1 ||
               s.tag.toLowerCase().indexOf(q) !== -1 ||
               (CAT_LABELS[s.cat] || '').toLowerCase().indexOf(q) !== -1;
      });

      if (!matches.length) {
        var empty = document.createElement('p');
        empty.className = 'bk-svc-empty';
        empty.textContent = 'No services match \u201c' + q + '\u201d. Clear search to see all 34 services.';
        svcListEl.appendChild(empty);
        return;
      }

      /* Group cleanly when browsing All without search */
      if (pickerCat === 'all' && !q) {
        var groups = [
          { label: 'Signature Specialties', items: matches.filter(function(s){ return s.sig; }) },
          { label: 'Color & Tone', items: matches.filter(function(s){ return !s.sig && s.cat === 'color'; }) },
          { label: 'Blonding & Highlights', items: matches.filter(function(s){ return !s.sig && s.cat === 'blonding'; }) },
          { label: 'Bridal & Styling', items: matches.filter(function(s){ return !s.sig && s.cat === 'bridal'; }) },
          { label: 'Cuts & Beard', items: matches.filter(function(s){ return !s.sig && s.cat === 'cuts'; }) },
          { label: 'Makeup & Treatments', items: matches.filter(function(s){ return !s.sig && s.cat === 'makeup'; }) }
        ];
        groups.forEach(function(g){
          if (!g.items.length) return;
          var hdr = document.createElement('div');
          hdr.className = 'bk-svc-group';
          hdr.textContent = g.label;
          svcListEl.appendChild(hdr);
          g.items.forEach(appendOpt);
        });
      } else {
        matches.forEach(appendOpt);
      }

      function appendOpt(s){
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bk-svc-opt';
        btn.setAttribute('role', 'option');
        btn.setAttribute('data-val', s.name);
        var isSel = s.name === chosen;
        btn.setAttribute('aria-selected', isSel ? 'true' : 'false');

        var nm = document.createElement('span');
        nm.className = 'bk-svc-opt-name';
        nm.textContent = s.name;
        var ct = document.createElement('span');
        ct.className = 'bk-svc-opt-cat';
        ct.textContent = isSel ? 'Selected \u2713' : (CAT_LABELS[s.cat] || '');
        btn.appendChild(nm);
        btn.appendChild(ct);

        btn.addEventListener('click', function(){
          setSelectedService(s.name);
          renderPicker(false);
        });
        svcListEl.appendChild(btn);
      }

      if (scrollToSelected && chosen) {
        var activeBtn = $$('.bk-svc-opt', svcListEl).find(function(b){ return b.getAttribute('data-val') === chosen; });
        if (activeBtn && activeBtn.scrollIntoView) {
          setTimeout(function(){ activeBtn.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60);
        }
      }
    };

    svcCatBtns.forEach(function(b){
      b.addEventListener('click', function(){
        pickerCat = b.getAttribute('data-bk-cat') || 'all';
        svcCatBtns.forEach(function(x){ x.classList.toggle('is-on', x === b); });
        renderPicker(false);
      });
    });
    if (svcSearchEl) svcSearchEl.addEventListener('input', function(){ renderPicker(false); });
    renderPicker(false);

    var isOpenDialog = function(){ return dlg.hasAttribute('open'); };
    var close = function(){
      if (typeof dlg.close === 'function' && isOpenDialog()) dlg.close();
      else { dlg.removeAttribute('open'); dlg.classList.remove('bk-fallback'); }
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };
    var open = function(trigger, presetService, presetColor){
      lastFocus = trigger || document.activeElement;
      if (presetService || presetColor) {
        step2.hidden = true;
        step1.hidden = false;
        if (presetService) {
          pickerCat = 'all';
          svcCatBtns.forEach(function(x){ x.classList.toggle('is-on', x.getAttribute('data-bk-cat') === 'all'); });
          if (svcSearchEl) svcSearchEl.value = '';
          setSelectedService(presetService);
          renderPicker(true);
        } else {
          renderPicker(false);
        }
        if (presetColor) {
          setSelectedColor(presetColor, false);
        }
      } else {
        renderPicker(false);
      }
      if (typeof dlg.showModal === 'function') {
        if (!isOpenDialog()) dlg.showModal();
      } else {
        dlg.setAttribute('open', '');
        dlg.classList.add('bk-fallback');
      }
      var first = step2.hidden ? (presetService ? dateEl : svcSearchEl) : $('[data-bk-back]');
      if (first) setTimeout(function(){ first.focus(); }, 40);
    };
    openBookingGlobal = open;

    dlg.addEventListener('click', function(e){ if (e.target === dlg) close(); });
    $$('[data-bk-close]').forEach(function(b){ b.addEventListener('click', close); });
    dlg.addEventListener('close', function(){ if (lastFocus && lastFocus.focus) lastFocus.focus(); });

    /* Delegated listener so dynamically rendered menu rows and Color Ritual CTAs always pre-fill cleanly */
    document.addEventListener('click', function(e){
      var trigger = e.target.closest('[data-book]');
      if (!trigger) return;
      e.preventDefault();
      setMenu(false);
      open(trigger, trigger.getAttribute('data-service') || '', trigger.getAttribute('data-color') || '');
    });

    var fmt = function(m){
      var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      return h + (mm ? ':' + (mm < 10 ? '0' : '') + mm : '') + ' ' + ap;
    };
    var iso = function(d){ return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
    var parseISO = function(v){ var p = v.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
    var today = function(){ var d = new Date(); d.setHours(0, 0, 0, 0); return d; };
    var addDays = function(d, n){ var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; };

    dateEl.min = iso(today());
    dateEl.max = iso(addDays(today(), 120));

    var fillTimes = function(){
      var choice = timeEl.value;
      timeEl.innerHTML = '';
      var v = dateEl.value;
      if (!v) { timeEl.appendChild(new Option('Pick a date first', '')); return; }
      var t = sched[parseISO(v).getDay()];
      if (!t) { timeEl.appendChild(new Option('Closed that day (open Tue\u2013Sat)', '')); return; }
      timeEl.appendChild(new Option('Choose a time', ''));
      for (var m = t[0]; m + 30 <= t[1]; m += 30) {
        timeEl.appendChild(new Option(fmt(m), String(m)));
      }
      if (choice && timeEl.querySelector('option[value="' + choice + '"]')) timeEl.value = choice;
    };
    dateEl.addEventListener('change', function(){ fillTimes(); clearError(dateEl); });

    var validate = function(){
      var problems = [];
      [serviceEl, dateEl, timeEl, nameEl, phoneEl, emailEl].forEach(clearError);

      if (!serviceEl.value) { setError(serviceEl, 'Select a service from the menu above.'); problems.push(svcSearchEl || svcListEl); }
      if (!dateEl.value) { setError(dateEl, 'Pick a date.'); problems.push(dateEl); }
      else {
        var d = parseISO(dateEl.value);
        d.setHours(0, 0, 0, 0);
        if (isNaN(d.getTime())) { setError(dateEl, 'Pick a valid date.'); problems.push(dateEl); }
        else if (d < today()) { setError(dateEl, 'Pick today or a future date.'); problems.push(dateEl); }
        else if (!sched[d.getDay()]) {
          setError(dateEl, 'Beauty Bar is closed ' + dayNames[d.getDay()] + 's. Choose Tuesday to Saturday.');
          problems.push(dateEl);
        }
      }
      if (!timeEl.value) { setError(timeEl, 'Pick a preferred time.'); problems.push(timeEl); }
      if (nameEl.value.trim().length < 2) { setError(nameEl, 'Enter your name.'); problems.push(nameEl); }
      var rawDigits = phoneEl.value.replace(/\D/g, '');
      if (rawDigits.length === 11 && rawDigits.charAt(0) === '1') rawDigits = rawDigits.slice(1);
      if (rawDigits.length !== 10 || /^(\d)\1{9}$/.test(rawDigits)) {
        setError(phoneEl, 'Enter a valid 10-digit US phone number, e.g. (817) 555-0123.');
        problems.push(phoneEl);
      } else {
        phoneEl.value = formatUSPhone(rawDigits);
        lastPhoneVal = phoneEl.value;
      }
      var emailVal = emailEl ? emailEl.value.trim() : '';
      if (emailEl && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal)) {
        setError(emailEl, 'Enter a valid email address, e.g. you@example.com.');
        problems.push(emailEl);
      }

      if (problems.length) {
        alertBox.hidden = false;
        alertBox.textContent = 'Please check the highlighted fields below and try again.';
        if (problems[0] && problems[0].focus) problems[0].focus();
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

    var showSummary = function(saved, failed){
      step1.hidden = true;
      step2.hidden = false;
      if (feedbackBox) {
        feedbackBox.classList.toggle('is-saved', !!saved);
        feedbackBox.classList.toggle('is-failed', !!failed);
      }
      if (statusLabel) {
        statusLabel.textContent = saved
          ? 'Confirmed: Request sent to Beauty Bar'
          : failed
            ? 'Not saved online \u2014 call or text to complete'
            : 'Request summary ready';
      }
      if (noteEl) {
        noteEl.textContent = saved
          ? 'Haley has received your request and will call or text you to confirm your appointment.'
          : failed
            ? 'We could not deliver this request online, so nothing was saved. Text or call the salon below with these details.'
            : 'Text or call the salon with these details to confirm your chair.';
      }
      var back = $('[data-bk-back]');
      if (back) back.focus();
    };

    var postBooking = function(payload){
      return fetch(SB_URL + '/rest/v1/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SB_KEY,
          Authorization: 'Bearer ' + SB_KEY,
          Prefer: 'return=minimal'
        },
        body: JSON.stringify(payload)
      });
    };

    var saveRequest = function(payload){
      var attempt = function(body){
        return postBooking(body).then(function(r){
          if (r.ok) return;
          /* Graceful fallback if DB hasn't added hair_color, email, or notes columns yet */
          if (r.status === 400) {
            return r.text().then(function(txt){
              var optKeys = ['hair_color', 'email', 'notes'].filter(function(k){ return body[k] !== undefined; });
              if (!optKeys.length) throw new Error('HTTP 400');
              var next = Object.assign({}, body);
              var matched = optKeys.find(function(k){ return txt.indexOf(k) !== -1; });
              delete next[matched || optKeys[0]];
              return attempt(next);
            });
          }
          throw new Error('HTTP ' + r.status);
        });
      };
      return attempt(payload);
    };

    form.addEventListener('submit', function(e){
      e.preventDefault();
      if (!validate()) return;
      var timeText = fmt(+timeEl.value);
      var name = nameEl.value.trim();
      var phone = formatUSPhone(phoneEl.value);
      var email = emailEl ? emailEl.value.trim().toLowerCase() : '';
      var hairColor = colorInputEl ? colorInputEl.value.trim() : '';
      var notes = notesEl ? notesEl.value.trim() : '';

      $('#bk-s-service').textContent = serviceEl.value;
      var colorRow = $('#bk-s-color-row');
      if (colorRow) {
        colorRow.hidden = !hairColor;
        $('#bk-s-color').textContent = hairColor;
      }
      $('#bk-s-date').textContent = longDate(dateEl.value);
      $('#bk-s-time').textContent = timeText;
      $('#bk-s-name').textContent = name;
      $('#bk-s-phone').textContent = phone;
      var emailRow = $('#bk-s-email-row');
      if (emailRow) {
        emailRow.hidden = !email;
        $('#bk-s-email').textContent = email;
      }
      var notesRow = $('#bk-s-notes-row');
      if (notesRow) {
        notesRow.hidden = !notes;
        $('#bk-s-notes').textContent = notes;
      }

      var msg = 'Booking request for Beauty Bar: ' + serviceEl.value +
        (hairColor ? ' (' + hairColor + ')' : '') +
        ' on ' + longDate(dateEl.value) + ' at ' + timeText +
        '. Name: ' + name + '. Phone: ' + phone +
        (email ? '. Email: ' + email : '') +
        (notes ? '. Notes: ' + notes : '');
      $('#bk-text').href = 'sms:' + TEL + '?body=' + encodeURIComponent(msg);

      if (!SB_ON) { showSummary(false, false); return; }

      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending request\u2026'; }
      var payload = {
        service: serviceEl.value,
        preferred_date: dateEl.value,
        preferred_time: timeText,
        customer_name: name,
        phone: phone
      };
      if (email) payload.email = email;
      if (hairColor) payload.hair_color = hairColor;
      if (notes) payload.notes = notes;

      saveRequest(payload).then(function(){
        showSummary(true, false);
      }).catch(function(){
        showSummary(false, true);
      }).then(function(){
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Send request \u2192'; }
      });
    });

    var backBtn = $('[data-bk-back]');
    if (backBtn) backBtn.addEventListener('click', function(){
      step2.hidden = true;
      step1.hidden = false;
      if (svcSearchEl) svcSearchEl.focus();
    });

    phoneEl.addEventListener('input', function(e){
      var prevDigits = lastPhoneVal.replace(/\D/g, '');
      var curRaw = phoneEl.value;
      var curDigits = curRaw.replace(/\D/g, '');
      if (e && e.inputType === 'deleteContentBackward' && curDigits === prevDigits && curRaw.length < lastPhoneVal.length && curDigits.length > 0) {
        curDigits = curDigits.slice(0, -1);
      }
      var formatted = formatUSPhone(curDigits);
      phoneEl.value = formatted;
      lastPhoneVal = formatted;
      clearError(phoneEl);
    });
    phoneEl.addEventListener('blur', function(){
      var formatted = formatUSPhone(phoneEl.value);
      phoneEl.value = formatted;
      lastPhoneVal = formatted;
    });

    [timeEl, nameEl, emailEl].forEach(function(f){
      if (f) f.addEventListener('input', function(){ clearError(f); });
    });
    fillTimes();
  })();

  /* --------------------------------------------------------------------------
     Scroll-Revealing Works Gallery (1–10 Slides per Work + Auto-Play on View
     + Interactive Before/After Slider Lightbox)
     -------------------------------------------------------------------------- */
  (function(){
    var section = $('#work'), grid = $('#work-grid'), modal = $('#work-modal');
    if (!section || !grid || !modal) return;

    var STARTER_WORKS = [
      {
        id: 'starter-1',
        title: 'Lived-In Dimensional Balayage',
        category: 'Partial Balayage',
        description: 'Soft, hand-painted ribbons melted seamlessly from a natural brunette base into creamy blonde ends inside Suite #400.',
        project_images: [
          { id: 's1-1', storage_path: '/assets/aistudio/IMG_0264_277c6878.jpeg', caption: 'Finished dimensional balayage & glossy waves in Beauty Bar Suite #400', role: 'gallery', sort_order: 0 },
          { id: 's1-2', storage_path: '/assets/aistudio/IMG_0270_94bd876f.jpeg', caption: 'Seamless brunette-to-blonde blend from the back', role: 'gallery', sort_order: 1 },
          { id: 's1-3', storage_path: '/assets/aistudio/IMG_0269_fe3ac2d3.jpeg', caption: 'Sunlit face-framing ribbons and soft ends', role: 'gallery', sort_order: 2 },
          { id: 's1-4', storage_path: '/assets/aistudio/IMG_0268_780f56ef.jpeg', caption: 'Rich tonal contrast sculpted in soft waves', role: 'gallery', sort_order: 3 }
        ]
      },
      {
        id: 'starter-2',
        title: 'Cool Ash Babylights & Shadow Root',
        category: 'Full Babylight',
        description: 'Ultra-fine neutral ash babylights with soft depth at the root for effortless movement and cool shine.',
        project_images: [
          { id: 's2-1', storage_path: '/assets/aistudio/IMG_0267_6bd66347.jpeg', caption: 'Cool dimensional ash waves finished in-studio', role: 'gallery', sort_order: 0 },
          { id: 's2-2', storage_path: '/assets/aistudio/IMG_0266_fd20372a.jpeg', caption: 'Seamless shadow root melting into neutral blonde movement', role: 'gallery', sort_order: 1 }
        ]
      }
    ];

    var catEl = $('#wkm-cat'), titleEl = $('#wkm-title'), descEl = $('#wkm-desc');
    var imgEl = $('#wkm-img'), capEl = $('#wkm-caption'), figureEl = $('#wkm-figure');
    var baWrap = $('#wkm-ba-wrap'), sliderEl = $('#wkm-slider'), rangeEl = $('#wkm-range');
    var sBeforeEl = $('#wkm-s-before'), sAfterEl = $('#wkm-s-after');
    var compareEl = $('#wkm-compare'), beforeEl = $('#wkm-before'), afterEl = $('#wkm-after');
    var modeBtns = $$('[data-ba-mode]', modal);
    var thumbsEl = $('#wkm-thumbs'), navEl = $('#wkm-nav'), countEl = $('#wkm-count');
    var stageBtns = $$('.wkm-stage-btn', modal);
    var bookBtn = $('#wkm-book-btn');

    var project = null, shots = [], at = 0, lastTrigger = null;

    var photoURL = function(path){
      var raw = String(path || '');
      if (/^(https?:\/\/|\/)/i.test(raw)) return raw;
      return SB_URL + '/storage/v1/object/public/work-photos/' + raw.split('/').map(encodeURIComponent).join('/');
    };
    var byOrder = function(a, b){ return (a.sort_order || 0) - (b.sort_order || 0); };
    var slideLabel = function(n){ return n + (n === 1 ? ' photo' : ' slides'); };

    var setBAMode = function(mode){
      var useSlider = mode !== 'side';
      if (sliderEl) sliderEl.hidden = !useSlider;
      if (compareEl) compareEl.hidden = useSlider;
      modeBtns.forEach(function(b){
        var on = b.getAttribute('data-ba-mode') === (useSlider ? 'slider' : 'side');
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    };
    modeBtns.forEach(function(b){
      b.addEventListener('click', function(){ setBAMode(b.getAttribute('data-ba-mode')); });
    });
    if (rangeEl && sliderEl) {
      rangeEl.addEventListener('input', function(){
        sliderEl.style.setProperty('--split', clamp(+rangeEl.value || 50, 5, 95) + '%');
      });
    }

    var paint = function(){
      if (!shots.length) return;
      var shot = shots[at];
      imgEl.src = photoURL(shot.storage_path);
      imgEl.alt = shot.caption || (project.title || 'Salon work photo');
      capEl.textContent = shot.caption || '';
      capEl.hidden = !shot.caption;
      countEl.textContent = pad2(at + 1) + ' / ' + pad2(shots.length);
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
        b.setAttribute('aria-label', 'Slide ' + (i + 1) + (shot.caption ? ': ' + shot.caption : ''));
        var im = document.createElement('img');
        im.src = photoURL(shot.storage_path);
        im.alt = '';
        im.loading = 'lazy';
        im.referrerPolicy = 'no-referrer';
        b.appendChild(im);
        b.addEventListener('click', function(){ go(i); });
        thumbsEl.appendChild(b);
      });
    };

    var close = function(){
      if (typeof modal.close === 'function' && modal.hasAttribute('open')) modal.close();
      else { modal.removeAttribute('open'); modal.classList.remove('wkm-fallback'); }
      if (lastTrigger && lastTrigger.focus) lastTrigger.focus();
    };

    var open = function(p, trigger, startIndex){
      project = p;
      lastTrigger = trigger || document.activeElement;
      var all = (p.project_images || []).slice().sort(byOrder).slice(0, 10);
      var before = null, after = null;
      all.forEach(function(s){
        if (s.role === 'before' && !before) before = s;
        if (s.role === 'after' && !after) after = s;
      });

      var pair = !!(before && after);
      if (baWrap) baWrap.hidden = !pair;
      if (pair) {
        var bURL = photoURL(before.storage_path);
        var aURL = photoURL(after.storage_path);
        var bAlt = before.caption || ('Before: ' + (p.title || 'transformation'));
        var aAlt = after.caption || ('After: ' + (p.title || 'transformation'));
        beforeEl.src = bURL; beforeEl.alt = bAlt;
        afterEl.src = aURL; afterEl.alt = aAlt;
        if (sBeforeEl) { sBeforeEl.src = bURL; sBeforeEl.alt = bAlt; }
        if (sAfterEl)  { sAfterEl.src = aURL;  sAfterEl.alt = aAlt; }
        if (rangeEl) rangeEl.value = '50';
        if (sliderEl) sliderEl.style.setProperty('--split', '50%');
        setBAMode('slider');
      } else {
        beforeEl.removeAttribute('src');
        afterEl.removeAttribute('src');
        if (sBeforeEl) sBeforeEl.removeAttribute('src');
        if (sAfterEl) sAfterEl.removeAttribute('src');
      }

      shots = pair ? all.filter(function(s){ return s !== before && s !== after; }) : all;
      at = clamp(startIndex || 0, 0, Math.max(0, shots.length - 1));

      if (catEl) catEl.textContent = p.category ? p.category + ' \u00b7 ' + slideLabel(all.length) : 'Studio work \u00b7 ' + slideLabel(all.length);
      titleEl.textContent = p.title || 'Studio Work';
      descEl.textContent = p.description || '';
      descEl.hidden = !p.description;
      figureEl.hidden = shots.length === 0;
      navEl.hidden = shots.length < 2;
      thumbsEl.hidden = shots.length < 2;
      stageBtns.forEach(function(b){ b.hidden = shots.length < 2; });
      buildThumbs();
      paint();

      if (typeof modal.showModal === 'function') {
        if (!modal.hasAttribute('open')) modal.showModal();
      } else {
        modal.setAttribute('open', '');
        modal.classList.add('wkm-fallback');
      }
      var closeBtn = modal.querySelector('[data-wkm-close]');
      if (closeBtn) setTimeout(function(){ closeBtn.focus(); }, 30);
    };

    var buildWorkCard = function(p, idx){
      /* Supports 1, 2, 5, up to 10 saved slides per work */
      var imgs = (p.project_images || []).slice().sort(byOrder).slice(0, 10);
      var hasBefore = imgs.some(function(s){ return s.role === 'before'; });
      var hasAfter = imgs.some(function(s){ return s.role === 'after'; });
      var slideIdx = 0;
      var timer = null;
      var paused = false;

      var card = document.createElement('article');
      card.className = 'work-card';
      card.setAttribute('data-card-reveal', '');
      card.style.setProperty('--rd', ((idx % 3) * 95) + 'ms');

      var stage = document.createElement('div');
      stage.className = 'wc-stage media-fallback';
      stage.setAttribute('role', 'button');
      stage.setAttribute('tabindex', '0');
      stage.setAttribute('aria-label', 'Open ' + (p.title || 'work') + ' (' + slideLabel(imgs.length) + ')');

      var imgNodes = imgs.map(function(shot, i){
        var im = document.createElement('img');
        im.className = 'wc-slide-img' + (i === 0 ? ' is-active' : '');
        im.src = photoURL(shot.storage_path);
        im.alt = shot.caption || (p.title || 'Salon work photo');
        im.loading = i === 0 ? 'lazy' : 'lazy';
        im.decoding = 'async';
        im.referrerPolicy = 'no-referrer';
        im.addEventListener('error', function(){ if (i === 0) stage.classList.add('is-broken'); });
        stage.appendChild(im);
        return im;
      });

      var barSpans = [];
      var counter = null;
      if (imgs.length > 1) {
        var bars = document.createElement('div');
        bars.className = 'wc-bars';
        bars.setAttribute('aria-hidden', 'true');
        imgs.forEach(function(_, i){
          var sp = document.createElement('span');
          if (i === 0) sp.className = 'is-cur';
          sp.appendChild(document.createElement('i'));
          bars.appendChild(sp);
          barSpans.push(sp);
        });
        stage.appendChild(bars);

        counter = document.createElement('span');
        counter.className = 'wc-counter';
        counter.textContent = '1 / ' + imgs.length;
        stage.appendChild(counter);

        var prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'wc-arrow is-prev';
        prevBtn.setAttribute('aria-label', 'Previous slide');
        prevBtn.innerHTML = '&lsaquo;';
        prevBtn.addEventListener('click', function(e){
          e.stopPropagation();
          paused = true;
          stopAuto();
          showSlide(slideIdx - 1);
        });

        var nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'wc-arrow is-next';
        nextBtn.setAttribute('aria-label', 'Next slide');
        nextBtn.innerHTML = '&rsaquo;';
        nextBtn.addEventListener('click', function(e){
          e.stopPropagation();
          paused = true;
          stopAuto();
          showSlide(slideIdx + 1);
        });

        stage.appendChild(prevBtn);
        stage.appendChild(nextBtn);
      }

      var showSlide = function(n){
        slideIdx = (n + imgs.length) % imgs.length;
        imgNodes.forEach(function(im, i){ im.classList.toggle('is-active', i === slideIdx); });
        barSpans.forEach(function(sp, i){
          sp.classList.toggle('is-done', i < slideIdx);
          sp.classList.remove('is-cur');
          if (i === slideIdx) {
            void sp.offsetWidth; /* restart bar animation cleanly */
            sp.classList.add('is-cur');
          }
        });
        if (counter) counter.textContent = (slideIdx + 1) + ' / ' + imgs.length;
      };

      var stopAuto = function(){
        if (timer) { clearInterval(timer); timer = null; }
        card.classList.remove('is-playing');
      };
      var startAuto = function(){
        if (reduce || paused || imgs.length < 2 || timer) return;
        card.classList.add('is-playing');
        timer = setInterval(function(){ showSlide(slideIdx + 1); }, 3600);
      };

      card.addEventListener('mouseenter', stopAuto);
      card.addEventListener('mouseleave', function(){ if (!paused && card.getAttribute('data-inview') === '1') startAuto(); });
      card.addEventListener('focusin', stopAuto);

      var openThis = function(){ open(p, stage, slideIdx); };
      stage.addEventListener('click', openThis);
      stage.addEventListener('keydown', function(e){
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openThis(); }
      });

      card.appendChild(stage);

      var body = document.createElement('div');
      body.className = 'wc-body';

      var metaParts = [pad2(idx + 1), slideLabel(imgs.length)];
      if (p.category) metaParts.push(p.category);
      if (hasBefore && hasAfter) metaParts.push('Before & After');
      var meta = document.createElement('p');
      meta.className = 'wc-meta';
      meta.textContent = metaParts.join(' \u00b7 ');
      body.appendChild(meta);

      var h3 = document.createElement('h3');
      h3.className = 'wc-title';
      h3.textContent = p.title || 'Studio Work';
      body.appendChild(h3);

      if (p.description) {
        var d = document.createElement('p');
        d.className = 'wc-desc';
        d.textContent = p.description;
        body.appendChild(d);
      }

      var foot = document.createElement('div');
      foot.className = 'wc-foot';
      var viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'elink';
      var vs = document.createElement('span');
      vs.textContent = hasBefore && hasAfter ? 'Compare slides' : (imgs.length > 1 ? 'View all ' + imgs.length + ' slides' : 'View photo');
      var va = document.createElement('span');
      va.className = 'arrow';
      va.setAttribute('aria-hidden', 'true');
      va.textContent = '\u2192';
      viewBtn.appendChild(vs);
      viewBtn.appendChild(va);
      viewBtn.addEventListener('click', openThis);
      foot.appendChild(viewBtn);

      body.appendChild(foot);
      card.appendChild(body);

      /* Attach auto-play trigger when scrolled into view */
      card._startAuto = startAuto;
      card._stopAuto = stopAuto;
      return card;
    };

    modal.addEventListener('click', function(e){ if (e.target === modal) close(); });
    var closeBtn = modal.querySelector('[data-wkm-close]');
    if (closeBtn) closeBtn.addEventListener('click', close);
    $$('[data-wkm-prev]', modal).forEach(function(b){ b.addEventListener('click', function(){ go(at - 1); }); });
    $$('[data-wkm-next]', modal).forEach(function(b){ b.addEventListener('click', function(){ go(at + 1); }); });
    modal.addEventListener('keydown', function(e){
      if (e.target === rangeEl) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
    });
    if (bookBtn) {
      bookBtn.addEventListener('click', function(){
        var preset = (project && project.category && SERVICES.some(function(s){ return s.name === project.category; }))
          ? project.category : '';
        close();
        if (openBookingGlobal) openBookingGlobal(bookBtn, preset);
      });
    }

    var playIO = null;
    var renderWorksList = function(list){
      if (!list || !list.length) return;
      if (playIO) { playIO.disconnect(); playIO = null; }
      grid.textContent = '';
      grid.classList.toggle('has-3-plus', list.length >= 3);
      var cards = list.map(function(p, i){
        var c = buildWorkCard(p, i);
        grid.appendChild(c);
        return c;
      });
      section.hidden = false;
      observeRevealNodes(section);

      /* Auto-advance multi-slide cards gently while visible in viewport */
      if (!reduce && 'IntersectionObserver' in window) {
        playIO = new IntersectionObserver(function(entries){
          entries.forEach(function(en){
            var c = en.target;
            if (en.isIntersecting) {
              c.setAttribute('data-inview', '1');
              if (c._startAuto) c._startAuto();
            } else {
              c.setAttribute('data-inview', '0');
              if (c._stopAuto) c._stopAuto();
            }
          });
        }, { threshold: 0.35 });
        cards.forEach(function(c){ playIO.observe(c); });
      }
    };

    /* Show starter Balayage works immediately; seamlessly swap in Supabase portfolio when present */
    renderWorksList(STARTER_WORKS);

    if (SB_ON) {
      var fetchWorks = function(includeCategory){
        var cols = includeCategory
          ? 'id,title,category,description,project_images(id,storage_path,caption,role,sort_order)'
          : 'id,title,description,project_images(id,storage_path,caption,role,sort_order)';
        return fetch(SB_URL + '/rest/v1/projects?select=' + cols + '&published=eq.true&order=sort_order.asc,created_at.desc', {
          headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }
        });
      };

      fetchWorks(true).then(function(r){
        if (r.status === 400) return fetchWorks(false);
        return r;
      }).then(function(r){
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function(data){
        var list = (Array.isArray(data) ? data : []).filter(function(p){
          return p.project_images && p.project_images.length;
        });
        if (list.length) renderWorksList(list);
      }).catch(function(){});
    }
  })();

  /* --------------------------------------------------------------------------
     Footer Policy Dialog (Privacy Policy & Terms of Service)
     -------------------------------------------------------------------------- */
  (function(){
    var dlg = $('#legal-modal');
    if (!dlg) return;
    var titleEl = $('#legal-title'), eyebrowEl = $('#legal-eyebrow'), bodyEl = $('#legal-body');
    var lastFocus = null;

    var DOCS = {
      privacy: {
        eyebrow: 'Privacy Policy',
        title: 'Your contact details',
        sections: [
          { h: 'Information collected', p: 'When you submit an appointment request, Beauty Bar by Haley Russell receives only the service, preferred date and time, name, phone number, and optional notes you provide.' },
          { h: 'How it is used', p: 'Your details are used solely to review availability, confirm or reschedule your appointment by phone or text, and prepare for your visit at 4709 Colleyville Blvd #400.' },
          { h: 'Questions or removal', p: 'We do not sell or rent client contact information. To update or remove a booking request, call or text +1 817-209-8971 during salon hours.' }
        ]
      },
      terms: {
        eyebrow: 'Terms of Service',
        title: 'Appointments & studio hours',
        sections: [
          { h: 'Booking requests', p: 'Submitting the online form sends an appointment request and does not guarantee a chair until confirmed personally via phone or text. No payment is collected online.' },
          { h: 'Pricing & services', p: 'Final service scope and pricing depend on hair length, density, color history, and timing. Text +1 817-209-8971 for a custom quote before your visit.' },
          { h: 'Schedule changes', p: 'If you need to reschedule or cancel a confirmed appointment, please call or text as early as possible during Tuesday\u2013Saturday business hours.' }
        ]
      }
    };

    var close = function(){
      if (typeof dlg.close === 'function' && dlg.hasAttribute('open')) dlg.close();
      else { dlg.removeAttribute('open'); dlg.classList.remove('bk-fallback'); }
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };

    $$('[data-legal]').forEach(function(btn){
      btn.addEventListener('click', function(){
        var doc = DOCS[btn.getAttribute('data-legal')];
        if (!doc) return;
        lastFocus = btn;
        eyebrowEl.textContent = doc.eyebrow;
        titleEl.textContent = doc.title;
        bodyEl.textContent = '';
        doc.sections.forEach(function(s){
          var h = document.createElement('h3');
          h.textContent = s.h;
          var p = document.createElement('p');
          p.textContent = s.p;
          bodyEl.appendChild(h);
          bodyEl.appendChild(p);
        });
        if (typeof dlg.showModal === 'function') dlg.showModal();
        else { dlg.setAttribute('open', ''); dlg.classList.add('bk-fallback'); }
      });
    });

    dlg.addEventListener('click', function(e){ if (e.target === dlg) close(); });
    $$('[data-legal-close]').forEach(function(b){ b.addEventListener('click', close); });
  })();
})();
