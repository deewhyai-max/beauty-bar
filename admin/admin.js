/* Beauty Bar admin — Supabase email/password auth + booking requests.
   Talks to the Supabase REST API directly, so the page has no dependencies. */
(function(){
  'use strict';

  var CFG = window.BEAUTY_BAR || {};
  var SB_URL = String(CFG.SUPABASE_URL || '').replace(/\/+$/, '');
  var SB_KEY = String(CFG.SUPABASE_ANON_KEY || '');
  var STORE = 'beautybar.admin.session';
  var STATUS = ['new', 'confirmed', 'completed', 'cancelled'];
  var LABEL = { new: 'New', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' };

  var $ = function(s, r){ return (r || document).querySelector(s); };
  var setupEl = $('#setup'), loginEl = $('#login'), boardEl = $('#board');
  var whoEl = $('#who'), signoutEl = $('#signout');
  var loginForm = $('#login-form'), emailEl = $('#email'), passEl = $('#password');
  var loginBtn = $('#login-btn'), loginErr = $('#login-error');
  var listEl = $('#list'), emptyEl = $('#empty'), statsEl = $('#stats'), countEl = $('#count');
  var filterEl = $('#filter'), boardErr = $('#board-error'), refreshBtn = $('#refresh');

  var session = null;
  try { session = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { session = null; }

  var show = function(el){
    [setupEl, loginEl, boardEl].forEach(function(x){ if (x) x.hidden = x !== el; });
  };

  if (!SB_URL || !SB_KEY) { show(setupEl); return; }

  var errorText = function(data, res){
    if (data) {
      var m = data.error_description || data.msg || data.message || data.error;
      if (m) return String(m);
    }
    return 'Request failed' + (res ? ' (' + res.status + ')' : '');
  };
  var readJson = function(res){
    return res.text().then(function(t){
      var data = null;
      try { data = t ? JSON.parse(t) : null; } catch (e) {}
      if (!res.ok) {
        var err = new Error(errorText(data, res));
        err.status = res.status;
        throw err;
      }
      return data;
    });
  };
  var authCall = function(path, body){
    return fetch(SB_URL + '/auth/v1/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SB_KEY },
      body: JSON.stringify(body || {})
    }).then(readJson);
  };

  var saveSession = function(d){
    var email = (d.user && (d.user.email || d.user.phone)) || (session && session.email) || '';
    session = {
      access_token: d.access_token,
      refresh_token: d.refresh_token,
      expires_at: Date.now() + Math.max(30, (d.expires_in || 3600) - 60) * 1000,
      email: email
    };
    try { localStorage.setItem(STORE, JSON.stringify(session)); } catch (e) {}
  };

  var refreshing = null;
  var ensureSession = function(){
    if (!session || !session.access_token) return Promise.reject(new Error('Sign in to continue.'));
    if (!session.expires_at || session.expires_at > Date.now()) return Promise.resolve();
    if (!session.refresh_token) return Promise.reject(new Error('Your session ended. Sign in again.'));
    if (!refreshing) {
      refreshing = authCall('token?grant_type=refresh_token', { refresh_token: session.refresh_token })
        .then(function(d){ saveSession(d); refreshing = null; })
        .catch(function(err){ refreshing = null; throw err; });
    }
    return refreshing;
  };

  var api = function(path, opts){
    opts = opts || {};
    return ensureSession().then(function(){
      var headers = { apikey: SB_KEY, Authorization: 'Bearer ' + session.access_token };
      if (opts.body) headers['Content-Type'] = 'application/json';
      headers.Prefer = opts.prefer || 'return=minimal';
      return fetch(SB_URL + path, {
        method: opts.method || 'GET',
        headers: headers,
        body: opts.body
      });
    }).then(readJson);
  };

  var signOut = function(message){
    var token = session && session.access_token;
    session = null;
    try { localStorage.removeItem(STORE); } catch (e) {}
    whoEl.hidden = true; whoEl.textContent = '';
    signoutEl.hidden = true;
    passEl.value = '';
    show(loginEl);
    loginErr.hidden = !message;
    loginErr.textContent = message || '';
    if (token) {
      fetch(SB_URL + '/auth/v1/logout', {
        method: 'POST',
        headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token }
      }).catch(function(){});
    }
    document.dispatchEvent(new CustomEvent('bb:signout'));
  };

  var fail = function(err, fallback){
    var msg = String((err && err.message) || '');
    if ((err && err.status === 401) || /jwt|token|expired|sign in/i.test(msg)) {
      signOut('Your session ended. Sign in again.');
      return;
    }
    boardErr.hidden = false;
    boardErr.textContent = msg ? fallback + ' ' + msg : fallback;
  };

  window.BBAdmin = {
    url: SB_URL,
    key: SB_KEY,
    token: function(){ return (session && session.access_token) || ''; },
    ensure: ensureSession,
    api: api,
    signedOut: signOut
  };

  var fmtDate = function(v){
    if (!v) return 'No date';
    var p = String(v).split('-');
    if (p.length !== 3) return String(v);
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    if (isNaN(d.getTime())) return String(v);
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };
  var fmtCreated = function(v){
    var d = new Date(v);
    if (!v || isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  };
  var digits = function(phone){
    var d = String(phone || '').replace(/\D/g, '');
    if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
    return d;
  };
  var fmtUSPhone = function(phone){
    var d = digits(phone);
    if (d.length === 10) return '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6);
    return String(phone || '—');
  };
  var telHref = function(phone){
    var d = digits(phone);
    return 'tel:' + (d.length === 10 ? '+1' + d : d);
  };
  var smsHref = function(row){
    var d = digits(row.phone);
    var color = row.hair_color ? ' (' + row.hair_color + ')' : '';
    var msg = 'Beauty Bar: about your ' + (row.service || 'appointment') + color + ' request on ' + fmtDate(row.preferred_date) + ' at ' + (row.preferred_time || '') + '.';
    return 'sms:' + (d.length === 10 ? '+1' + d : d) + '?body=' + encodeURIComponent(msg);
  };
  var mailtoHref = function(row){
    var sub = 'Beauty Bar: ' + (row.service || 'Appointment') + ' request for ' + fmtDate(row.preferred_date);
    return 'mailto:' + encodeURIComponent(row.email || '') + '?subject=' + encodeURIComponent(sub);
  };

  var rows = [];
  var filter = 'all';

  var node = function(tag, cls, text){
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };
  var makeStat = function(n, label, hot){
    var d = node('div', 'stat' + (hot ? ' hot' : ''));
    d.appendChild(node('b', '', String(n)));
    d.appendChild(node('span', '', label));
    return d;
  };
  var kv = function(label, value){
    var w = node('div', 'kv');
    w.appendChild(node('dt', '', label));
    var dd = node('dd');
    dd.appendChild(value);
    w.appendChild(dd);
    return w;
  };
  var statusSelect = function(row){
    var sel = document.createElement('select');
    sel.setAttribute('aria-label', 'Status for ' + (row.customer_name || 'request'));
    STATUS.forEach(function(s){
      var o = document.createElement('option');
      o.value = s;
      o.textContent = LABEL[s];
      sel.appendChild(o);
    });
    sel.value = STATUS.indexOf(row.status) >= 0 ? row.status : 'new';
    sel.addEventListener('change', function(){
      var next = sel.value;
      sel.disabled = true;
      api('/rest/v1/bookings?id=eq.' + encodeURIComponent(row.id), {
        method: 'PATCH',
        body: JSON.stringify({ status: next })
      }).then(function(){
        row.status = next;
        render();
      }).catch(function(err){
        sel.value = row.status;
        sel.disabled = false;
        fail(err, 'Could not update that request.');
      });
    });
    return sel;
  };
  var approve = function(row, btn){
    btn.disabled = true;
    btn.textContent = 'Approving…';
    api('/rest/v1/bookings?id=eq.' + encodeURIComponent(row.id), {
      method: 'PATCH',
      body: JSON.stringify({ status: 'confirmed' })
    }).then(function(){
      row.status = 'confirmed';
      render();
    }).catch(function(err){
      btn.disabled = false;
      btn.textContent = 'Approve';
      fail(err, 'Could not approve that request.');
    });
  };

  var bookingCard = function(row){
    var li = node('li', 'booking' + (row.status === 'new' ? ' new' : ''));

    var top = node('div', 'booking-top');
    var when = node('div', 'when', fmtDate(row.preferred_date));
    when.appendChild(node('small', '', row.preferred_time || ''));
    top.appendChild(when);
    top.appendChild(node('span', 'badge ' + row.status, LABEL[row.status] || row.status || 'new'));

    var body = node('dl', 'booking-body');
    body.appendChild(kv('Service', node('span', '', row.service || '—')));
    if (row.hair_color) body.appendChild(kv('Color / Shade', node('span', '', row.hair_color)));
    body.appendChild(kv('Name', node('span', '', row.customer_name || '—')));
    var tel = document.createElement('a');
    tel.href = telHref(row.phone);
    tel.textContent = fmtUSPhone(row.phone);
    body.appendChild(kv('Phone', tel));
    if (row.email) {
      var mail = document.createElement('a');
      mail.href = mailtoHref(row);
      mail.textContent = row.email;
      body.appendChild(kv('Email', mail));
    }
    body.appendChild(kv('Requested', node('span', '', fmtCreated(row.created_at))));
    if (row.notes) body.appendChild(kv('Client Notes', node('span', '', row.notes)));

    var actions = node('div', 'booking-actions');
    actions.appendChild(statusSelect(row));
    if (row.status === 'new') {
      var yes = node('button', 'btn sm', 'Approve');
      yes.type = 'button';
      yes.addEventListener('click', function(){ approve(row, yes); });
      actions.appendChild(yes);
    }
    var call = node('a', 'btn ghost sm', 'Call');
    call.href = telHref(row.phone);
    var text = node('a', 'btn ghost sm', 'Text');
    text.href = smsHref(row);
    var del = node('button', 'btn danger', 'Delete');
    del.type = 'button';
    del.addEventListener('click', function(){
      if (!window.confirm('Delete the request from ' + (row.customer_name || 'this customer') + '? This cannot be undone.')) return;
      del.disabled = true;
      api('/rest/v1/bookings?id=eq.' + encodeURIComponent(row.id), { method: 'DELETE' })
        .then(function(){
          rows = rows.filter(function(r){ return r.id !== row.id; });
          render();
        })
        .catch(function(err){
          del.disabled = false;
          fail(err, 'Could not delete that request.');
        });
    });
    actions.appendChild(call);
    actions.appendChild(text);
    if (row.email) {
      var mailBtn = node('a', 'btn ghost sm', 'Email');
      mailBtn.href = mailtoHref(row);
      actions.appendChild(mailBtn);
    }
    actions.appendChild(node('span', 'grow'));
    actions.appendChild(del);

    li.appendChild(top);
    li.appendChild(body);
    li.appendChild(actions);
    return li;
  };

  var render = function(){
    var counts = { new: 0, confirmed: 0, completed: 0, cancelled: 0 };
    rows.forEach(function(r){ if (counts[r.status] != null) counts[r.status]++; });

    statsEl.textContent = '';
    statsEl.appendChild(makeStat(rows.length, 'Total'));
    statsEl.appendChild(makeStat(counts.new, 'New', counts.new > 0));
    statsEl.appendChild(makeStat(counts.confirmed, 'Confirmed'));
    statsEl.appendChild(makeStat(counts.completed, 'Completed'));
    statsEl.appendChild(makeStat(counts.cancelled, 'Cancelled'));

    var shown = filter === 'all' ? rows : rows.filter(function(r){ return r.status === filter; });
    listEl.textContent = '';
    shown.forEach(function(row){ listEl.appendChild(bookingCard(row)); });

    emptyEl.hidden = shown.length > 0;
    emptyEl.textContent = rows.length
      ? 'No ' + (LABEL[filter] || '').toLowerCase() + ' requests right now.'
      : 'No requests yet. Anything sent from the website booking form appears here.';
    countEl.textContent = shown.length + (shown.length === 1 ? ' shown' : ' shown') + (rows.length !== shown.length ? ' of ' + rows.length : '');
  };

  var load = function(){
    boardErr.hidden = true;
    if (refreshBtn) { refreshBtn.disabled = true; refreshBtn.textContent = 'Refreshing…'; }
    return api('/rest/v1/bookings?select=*&order=created_at.desc&limit=300')
      .then(function(data){
        rows = Array.isArray(data) ? data : [];
        render();
      })
      .catch(function(err){
        fail(err, 'Could not load booking requests.');
      })
      .then(function(){
        if (refreshBtn) { refreshBtn.disabled = false; refreshBtn.textContent = 'Refresh'; }
      });
  };

  var staffCheck = function(){
    return ensureSession().then(function(){
      return fetch(SB_URL + '/rest/v1/rpc/is_staff', {
        method: 'POST',
        headers: { apikey: SB_KEY, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
        body: '{}'
      });
    }).then(function(res){
      if (res.status === 404 || res.status === 400) return true;
      if (!res.ok) return false;
      return res.text().then(function(t){ return String(t).trim() === 'true'; });
    }).catch(function(){ return true; });
  };

  var start = function(){
    if (!session) { show(loginEl); return }
    signoutEl.hidden = false;
    whoEl.hidden = false;
    whoEl.textContent = session.email || 'Signed in';
    show(boardEl);
    staffCheck().then(function(ok){
      if (!ok) { signOut('That account is not authorized for the admin. Sign in with the salon account.'); return; }
      document.dispatchEvent(new CustomEvent('bb:start'));
      load();
    });
  };

  loginForm.addEventListener('submit', function(e){
    e.preventDefault();
    var email = emailEl.value.trim();
    var pass = passEl.value;
    loginErr.hidden = true;
    if (!email || !pass) {
      loginErr.hidden = false;
      loginErr.textContent = 'Enter your email and password.';
      (email ? passEl : emailEl).focus();
      return;
    }
    loginBtn.disabled = true;
    loginBtn.textContent = 'Signing in…';
    authCall('token?grant_type=password', { email: email, password: pass })
      .then(function(d){
        saveSession(d);
        passEl.value = '';
        start();
      })
      .catch(function(err){
        loginErr.hidden = false;
        loginErr.textContent = /invalid/i.test(err.message)
          ? 'That email and password did not match.'
          : err.message;
      })
      .then(function(){
        loginBtn.disabled = false;
        loginBtn.textContent = 'Sign in';
      });
  });

  signoutEl.addEventListener('click', function(){ signOut(''); });
  refreshBtn.addEventListener('click', function(){ load(); });
  filterEl.addEventListener('change', function(){ filter = filterEl.value; render(); });

  document.addEventListener('visibilitychange', function(){
    if (!document.hidden && session) load();
  });
  setInterval(function(){
    if (session && !document.hidden && boardErr.hidden) load();
  }, 60000);

  start();
})();
