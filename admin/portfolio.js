/* Beauty Bar admin — Works / Portfolio uploader (1 to 10 slides per work). */
(function(){
  'use strict';

  var CORE = window.BBAdmin;
  if (!CORE) return;

  var $ = function(s, r){ return (r || document).querySelector(s); };
  var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var PHOTO = CORE.url + '/storage/v1/object/public/work-photos/';
  var MAX_SLIDES = 10;
  var MAX_BYTES = 10 * 1024 * 1024;
  var ROLES = [
    { value: 'gallery', label: 'Slide photo' },
    { value: 'before', label: 'Before (comparison slider)' },
    { value: 'after', label: 'After (comparison slider)' }
  ];

  var tabs = $$('.tab');
  var views = { bookings: $('#view-bookings'), work: $('#view-work') };
  var listEl = $('#projects'), emptyEl = $('#work-empty'), errEl = $('#work-error'), okEl = $('#work-success');
  var editorEl = $('#editor'), editorTitle = $('#editor-title'), editorErr = $('#editor-error');
  var titleEl = $('#p-title'), catEl = $('#p-category'), descEl = $('#p-desc');
  var filesEl = $('#p-files'), dropEl = $('#drop'), dropTitle = $('#drop-title'), dropSub = $('#drop-sub');
  var shotsEl = $('#shots'), shotCountEl = $('#shot-count');
  var saveBtn = $('#p-save'), publishBtn = $('#p-publish'), previewBtn = $('#p-preview');
  var progressEl = $('#p-progress');
  var pvDlg = $('#preview-dlg'), pvClose = $('#pv-close'), pvMeta = $('#pv-meta'), pvTitle = $('#pv-title'), pvDesc = $('#pv-desc');
  var pvCompare = $('#pv-compare'), pvBefore = $('#pv-before'), pvAfter = $('#pv-after'), pvGrid = $('#pv-grid');
  var pvCarousel = $('#pv-carousel'), pvMainImg = $('#pv-main-img'), pvPrev = $('#pv-prev'), pvNext = $('#pv-next');
  var pvSlideCap = $('#pv-slide-cap'), pvSlideCount = $('#pv-slide-count');
  var newBtn = $('#new-project'), cancelBtn = $('#editor-cancel');

  var seedBtn = $('#seed-starter');
  var projects = [];
  var editing = null;
  var busy = false;
  var hasCategoryCol = true;
  var pvSlides = [], pvIdx = 0;

  var STARTER_WORKS = [
    {
      title: 'Lived-In Dimensional Balayage',
      category: 'Partial Balayage',
      description: 'Soft, hand-painted ribbons melted seamlessly from a natural brunette base into creamy blonde ends inside Suite #400.',
      published: true,
      sort_order: 0,
      slides: [
        { storage_path: '/assets/aistudio/IMG_0264_277c6878.jpeg', caption: 'Finished dimensional balayage & glossy waves in Beauty Bar Suite #400', role: 'gallery' },
        { storage_path: '/assets/aistudio/IMG_0270_94bd876f.jpeg', caption: 'Seamless brunette-to-blonde blend from the back', role: 'gallery' },
        { storage_path: '/assets/aistudio/IMG_0269_fe3ac2d3.jpeg', caption: 'Sunlit face-framing ribbons and soft ends', role: 'gallery' },
        { storage_path: '/assets/aistudio/IMG_0268_780f56ef.jpeg', caption: 'Rich tonal contrast sculpted in soft waves', role: 'gallery' }
      ]
    },
    {
      title: 'Cool Ash Babylights & Shadow Root',
      category: 'Full Babylight',
      description: 'Ultra-fine neutral ash babylights with soft depth at the root for effortless movement and cool shine.',
      published: true,
      sort_order: 1,
      slides: [
        { storage_path: '/assets/aistudio/IMG_0267_6bd66347.jpeg', caption: 'Cool dimensional ash waves finished in-studio', role: 'gallery' },
        { storage_path: '/assets/aistudio/IMG_0266_fd20372a.jpeg', caption: 'Seamless shadow root melting into neutral blonde movement', role: 'gallery' }
      ]
    }
  ];

  var node = function(tag, cls, text){
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };
  var isExternalOrBundled = function(path){ return /^(https?:\/\/|\/)/i.test(String(path || '')); };
  var photoURL = function(path, bust){
    var raw = String(path || '');
    if (isExternalOrBundled(raw)) return raw;
    var clean = raw.split('/').map(encodeURIComponent).join('/');
    return PHOTO + clean + (bust ? '?v=' + encodeURIComponent(bust) : '');
  };
  var stamp = function(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  var extOf = function(file){
    var m = /\.([a-z0-9]+)$/i.exec(file.name || '');
    if (m) return m[1].toLowerCase();
    var t = String(file.type || '').split('/')[1] || 'jpg';
    return t === 'jpeg' ? 'jpg' : t.replace(/[^a-z0-9]/g, '') || 'jpg';
  };
  var showError = function(msg){
    if (!msg) { errEl.hidden = true; errEl.textContent = ''; return; }
    errEl.hidden = false;
    errEl.textContent = msg;
    if (okEl) { okEl.hidden = true; okEl.textContent = ''; }
  };
  var showSuccess = function(msg, showLink){
    if (!okEl) return;
    if (!msg) { okEl.hidden = true; okEl.textContent = ''; return; }
    okEl.hidden = false;
    okEl.textContent = '';
    okEl.appendChild(document.createTextNode(msg));
    if (showLink) {
      okEl.appendChild(document.createTextNode(' '));
      var a = document.createElement('a');
      a.href = '/#works-anchor';
      a.textContent = 'View live on website \u2192';
      okEl.appendChild(a);
    }
  };
  var editorError = function(msg){
    if (!msg) { editorErr.hidden = true; editorErr.textContent = ''; return; }
    editorErr.hidden = false;
    editorErr.textContent = msg;
  };
  var setProgress = function(msg){
    if (!progressEl) return;
    progressEl.hidden = !msg;
    progressEl.textContent = msg || '';
  };
  var handleError = function(err, fallback){
    if (err && err.status === 401) { CORE.signedOut('Your session ended. Sign in again.'); return; }
    var detail = (err && err.message) ? String(err.message) : '';
    showError(detail ? fallback + ' ' + detail : fallback);
  };

  var setTab = function(name){
    tabs.forEach(function(t){
      var on = t.getAttribute('data-tab') === name;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    Object.keys(views).forEach(function(k){ if (views[k]) views[k].hidden = k !== name; });
    if (name === 'work') load();
  };
  tabs.forEach(function(t){
    t.addEventListener('click', function(){ setTab(t.getAttribute('data-tab')); });
  });

  var fetchList = function(withCat){
    var cols = withCat
      ? 'id,title,category,description,published,sort_order,updated_at,project_images(id,storage_path,caption,role,sort_order)'
      : 'id,title,description,published,sort_order,updated_at,project_images(id,storage_path,caption,role,sort_order)';
    return CORE.api('/rest/v1/projects?select=' + cols + '&order=sort_order.asc,created_at.desc');
  };

  var load = function(){
    if (!CORE.token()) return;
    showError('');
    listEl.innerHTML = '<li class="loading">Loading works\u2026</li>';
    emptyEl.hidden = true;
    return fetchList(hasCategoryCol).catch(function(err){
      if (hasCategoryCol && err && err.status === 400) {
        hasCategoryCol = false;
        return fetchList(false);
      }
      throw err;
    }).then(function(data){
      projects = (Array.isArray(data) ? data : []).map(function(p){
        p.project_images = (p.project_images || []).slice().sort(function(a, b){
          return (a.sort_order || 0) - (b.sort_order || 0);
        });
        return p;
      });
      renderList();
    }).catch(function(err){
      listEl.innerHTML = '';
      if (err && err.status === 401) { CORE.signedOut('Your session ended. Sign in again.'); return; }
      showError('Could not load your works. ' + ((err && err.message) || ''));
      emptyEl.hidden = true;
    });
  };

  var cover = function(p){
    var imgs = p.project_images || [];
    return imgs[0] || null;
  };

  var patch = function(id, body){
    return CORE.api('/rest/v1/projects?id=eq.' + encodeURIComponent(id), {
      method: 'PATCH',
      body: JSON.stringify(body),
      prefer: 'return=minimal'
    });
  };

  var moveProject = function(p, dir){
    var sorted = projects.slice().sort(function(a, b){ return (a.sort_order || 0) - (b.sort_order || 0); });
    var i = sorted.indexOf(p);
    var j = i + dir;
    if (i < 0 || j < 0 || j >= sorted.length) return;
    var other = sorted[j];
    var a = p.sort_order || 0, b = other.sort_order || 0;
    if (a === b) { a = i; b = j; }
    busy = true;
    Promise.all([patch(p.id, { sort_order: b }), patch(other.id, { sort_order: a })])
      .then(function(){ busy = false; load(); })
      .catch(function(err){ busy = false; handleError(err, 'Could not reorder that work.'); });
  };

  var removeProject = function(p){
    var n = (p.project_images || []).length;
    if (!window.confirm('Delete \u201c' + p.title + '\u201d' + (n ? ' and its ' + n + (n === 1 ? ' photo' : ' slides') : '') + '? This cannot be undone.')) return;
    var paths = (p.project_images || [])
      .map(function(i){ return i.storage_path; })
      .filter(function(path){ return path && !isExternalOrBundled(path); });
    busy = true;
    CORE.api('/rest/v1/projects?id=eq.' + encodeURIComponent(p.id), { method: 'DELETE' })
      .then(function(){
        busy = false;
        if (paths.length) {
          CORE.api('/storage/v1/object/work-photos', {
            method: 'DELETE',
            body: JSON.stringify({ prefixes: paths })
          }).catch(function(){});
        }
        showSuccess('Deleted \u201c' + p.title + '\u201d.', false);
        load();
      })
      .catch(function(err){ busy = false; handleError(err, 'Could not delete that work.'); });
  };

  var projectCard = function(p, idx){
    var li = node('li', 'project');
    var thumb = node('div', 'p-thumb');
    var c = cover(p);
    if (c) {
      var img = document.createElement('img');
      img.src = photoURL(c.storage_path);
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      thumb.appendChild(img);
    } else {
      thumb.appendChild(node('span', 'p-thumb-empty', 'No slides'));
    }

    var main = node('div', 'p-main');
    var top = node('div', 'p-top');
    var pos = (idx + 1 < 10 ? '0' : '') + (idx + 1);
    top.appendChild(node('h3', '', p.title || 'Untitled work'));
    top.appendChild(node('span', 'badge ' + (p.published ? 'live' : 'draft'), p.published ? 'Live \u00b7 #' + pos : 'Draft'));
    main.appendChild(top);

    if (p.description) main.appendChild(node('p', 'p-desc', p.description));

    var n = (p.project_images || []).length;
    var metaParts = ['Position #' + pos, n ? n + ' / ' + MAX_SLIDES + (n === 1 ? ' slide' : ' slides') : 'No slides yet'];
    if (p.category) metaParts.push(p.category);
    main.appendChild(node('p', 'p-meta', metaParts.join(' \u00b7 ')));

    var actions = node('div', 'p-actions');
    var edit = node('button', 'btn ghost sm', n < MAX_SLIDES ? 'Edit / add slides' : 'Edit');
    edit.type = 'button';
    edit.addEventListener('click', function(){ openEditor(p); });

    var live = node('button', 'btn sm ' + (p.published ? 'ghost' : 'primary flush'), p.published ? 'Unpublish' : 'Publish');
    live.type = 'button';
    live.addEventListener('click', function(){
      if (!p.published && !n) { showError('Add at least one photo before publishing.'); return; }
      live.disabled = true;
      live.textContent = p.published ? 'Unpublishing\u2026' : 'Publishing\u2026';
      showError('');
      patch(p.id, { published: !p.published })
        .then(function(){
          showSuccess(p.published ? 'Moved back to drafts.' : 'Published! \u201c' + p.title + '\u201d is now live.', !p.published);
          load();
        })
        .catch(function(err){
          live.disabled = false;
          live.textContent = p.published ? 'Unpublish' : 'Publish';
          handleError(err, 'Could not update that work.');
        });
    });

    var up = node('button', 'icon-btn', '\u2191');
    up.type = 'button';
    up.setAttribute('aria-label', 'Move ' + p.title + ' up');
    up.addEventListener('click', function(){ if (!busy) moveProject(p, -1); });

    var down = node('button', 'icon-btn', '\u2193');
    down.type = 'button';
    down.setAttribute('aria-label', 'Move ' + p.title + ' down');
    down.addEventListener('click', function(){ if (!busy) moveProject(p, 1); });

    var del = node('button', 'btn danger', 'Delete');
    del.type = 'button';
    del.addEventListener('click', function(){ if (!busy) removeProject(p); });

    actions.appendChild(edit);
    actions.appendChild(live);
    actions.appendChild(up);
    actions.appendChild(down);
    actions.appendChild(node('span', 'grow'));
    actions.appendChild(del);
    main.appendChild(actions);

    li.appendChild(thumb);
    li.appendChild(main);
    return li;
  };

  var renderList = function(){
    listEl.textContent = '';
    if (!projects.length) { emptyEl.hidden = false; return; }
    emptyEl.hidden = true;
    projects.forEach(function(p, idx){ listEl.appendChild(projectCard(p, idx)); });
  };

  var shotRow = function(shot, index, total){
    var isCover = index === 0;
    var li = node('li', 'shot' + (isCover ? ' is-cover' : ''));
    var frame = node('div', 'shot-img');
    var img = document.createElement('img');
    img.src = shot.url;
    img.alt = '';
    img.loading = 'lazy';
    frame.appendChild(img);
    li.appendChild(frame);

    var fields = node('div', 'shot-fields');
    var metaParts = ['Slide ' + (index + 1) + ' of ' + total];
    if (isCover) metaParts.push('Cover');
    if (shot.file) metaParts.push('New upload');
    fields.appendChild(node('span', 'shot-tag', metaParts.join(' \u00b7 ')));

    var cap = document.createElement('input');
    cap.type = 'text';
    cap.className = 'shot-cap';
    cap.maxLength = 400;
    cap.placeholder = 'Slide caption (optional)';
    cap.value = shot.caption || '';
    cap.setAttribute('aria-label', 'Caption for slide ' + (index + 1));
    cap.addEventListener('input', function(){ shot.caption = cap.value; });
    fields.appendChild(cap);

    var role = document.createElement('select');
    role.className = 'shot-role';
    role.setAttribute('aria-label', 'Role for slide ' + (index + 1));
    ROLES.forEach(function(r){
      var o = document.createElement('option');
      o.value = r.value;
      o.textContent = r.label;
      role.appendChild(o);
    });
    role.value = shot.role || 'gallery';
    role.addEventListener('change', function(){ shot.role = role.value; });
    fields.appendChild(role);
    li.appendChild(fields);

    var tools = node('div', 'shot-tools');
    if (!isCover) {
      var makeCov = node('button', 'icon-btn', 'Set cover');
      makeCov.type = 'button';
      makeCov.addEventListener('click', function(){ makeCoverShot(index); });
      tools.appendChild(makeCov);
    }
    var up = node('button', 'icon-btn', '\u2191');
    up.type = 'button';
    up.setAttribute('aria-label', 'Move slide ' + (index + 1) + ' earlier');
    up.disabled = index === 0;
    up.addEventListener('click', function(){ swapShots(index, -1); });
    var down = node('button', 'icon-btn', '\u2193');
    down.type = 'button';
    down.setAttribute('aria-label', 'Move slide ' + (index + 1) + ' later');
    down.disabled = index === total - 1;
    down.addEventListener('click', function(){ swapShots(index, 1); });
    var rm = node('button', 'icon-btn danger', '\u00d7');
    rm.type = 'button';
    rm.setAttribute('aria-label', 'Remove slide ' + (index + 1));
    rm.addEventListener('click', function(){ removeShot(shot); });
    tools.appendChild(up);
    tools.appendChild(down);
    tools.appendChild(rm);
    li.appendChild(tools);
    return li;
  };

  var renderShots = function(){
    shotsEl.textContent = '';
    var shots = editing.shots;
    var left = Math.max(0, MAX_SLIDES - shots.length);
    shots.forEach(function(shot, i){ shotsEl.appendChild(shotRow(shot, i, shots.length)); });

    if (shots.length) {
      shotCountEl.textContent = shots.length + ' / ' + MAX_SLIDES + ' slides saved' +
        (left ? ' \u00b7 You can add up to ' + left + ' more (or save now with ' + shots.length + ')' : ' \u00b7 Maximum 10 slides reached');
    } else {
      shotCountEl.textContent = '0 / ' + MAX_SLIDES + ' slides added \u00b7 Upload anywhere from 1 to 10 images.';
    }

    if (dropEl) dropEl.classList.toggle('is-full', left === 0);
    if (filesEl) filesEl.disabled = left === 0;
    if (dropTitle) {
      dropTitle.textContent = left === 0
        ? '10 / 10 slides added'
        : (shots.length ? 'Add up to ' + left + ' more ' + (left === 1 ? 'photo' : 'photos') : 'Choose 1 to 10 photos');
    }
    if (dropSub) {
      dropSub.textContent = left === 0
        ? 'Remove a slide below if you want to swap one out.'
        : 'or drag & drop them here \u00b7 JPG, PNG, WebP, or AVIF \u00b7 up to 10 MB each';
    }
  };

  var makeCoverShot = function(i){
    var shots = editing.shots;
    if (i <= 0 || i >= shots.length) return;
    shots.unshift(shots.splice(i, 1)[0]);
    renderShots();
  };

  var swapShots = function(i, dir){
    var shots = editing.shots, j = i + dir;
    if (j < 0 || j >= shots.length) return;
    var t = shots[i]; shots[i] = shots[j]; shots[j] = t;
    renderShots();
  };

  var removeShot = function(shot){
    editing.shots = editing.shots.filter(function(s){ return s !== shot; });
    if (shot.id) editing.removed.push({ id: shot.id, path: shot.storage_path });
    if (shot.file && shot.url) URL.revokeObjectURL(shot.url);
    editorError('');
    renderShots();
  };

  var addFiles = function(files){
    var list = Array.prototype.slice.call(files || []);
    if (!list.length || !editing) return;
    editorError('');
    var invalid = 0, overCap = 0;
    list.forEach(function(file){
      if (!/^image\//.test(file.type || '') || file.size > MAX_BYTES) { invalid++; return; }
      if (editing.shots.length >= MAX_SLIDES) { overCap++; return; }
      editing.shots.push({
        file: file,
        url: URL.createObjectURL(file),
        caption: '',
        role: 'gallery'
      });
    });
    renderShots();
    var msgs = [];
    if (overCap) msgs.push('Maximum ' + MAX_SLIDES + ' slides per work (' + overCap + ' extra ' + (overCap === 1 ? 'file was' : 'files were') + ' skipped).');
    if (invalid) msgs.push(invalid + (invalid === 1 ? ' photo was' : ' photos were') + ' skipped (use JPG, PNG, WebP, or AVIF under 10 MB).');
    if (msgs.length) editorError(msgs.join(' '));
  };

  var openEditor = function(project){
    var p = project || null;
    showSuccess('', false);
    editing = {
      id: p ? p.id : null,
      published: !!(p && p.published),
      shots: p ? (p.project_images || []).slice(0, MAX_SLIDES).map(function(i){
        return { id: i.id, storage_path: i.storage_path, url: photoURL(i.storage_path), caption: i.caption || '', role: i.role || 'gallery' };
      }) : [],
      removed: []
    };
    editorTitle.textContent = p ? 'Edit work' : 'New work';
    titleEl.value = p ? (p.title || '') : '';
    if (catEl) catEl.value = p && p.category ? p.category : '';
    descEl.value = p ? (p.description || '') : '';
    filesEl.value = '';
    editorError('');
    saveBtn.textContent = p && p.published ? 'Save changes' : 'Save as draft';
    publishBtn.textContent = p && p.published ? 'Save & keep live' : 'Save & publish to site';
    renderShots();
    editorEl.hidden = false;
    editorEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    titleEl.focus({ preventScroll: true });
  };

  var closeEditor = function(){
    if (editing) {
      editing.shots.forEach(function(s){ if (s.file && s.url) URL.revokeObjectURL(s.url); });
    }
    editing = null;
    editorEl.hidden = true;
    editorEl.reset();
    editorError('');
    shotsEl.textContent = '';
    shotCountEl.textContent = '';
  };

  var upload = function(projectId, file){
    var path = projectId + '/' + stamp() + '.' + extOf(file);
    return CORE.ensure().then(function(){
      return fetch(CORE.url + '/storage/v1/object/work-photos/' + path.split('/').map(encodeURIComponent).join('/'), {
        method: 'POST',
        headers: {
          apikey: CORE.key,
          Authorization: 'Bearer ' + CORE.token(),
          'Content-Type': file.type || 'application/octet-stream',
          'cache-control': 'max-age=31536000',
          'x-upsert': 'false'
        },
        body: file
      });
    }).then(function(res){
      return res.text().then(function(t){
        if (!res.ok) {
          var data = null;
          try { data = t ? JSON.parse(t) : null; } catch (e) {}
          var msg = (data && (data.message || data.error)) || ('Upload failed (' + res.status + ')');
          var err = new Error(msg);
          err.status = res.status;
          throw err;
        }
        return path;
      });
    });
  };

  var save = function(publish){
    if (!editing || busy) return;
    var title = titleEl.value.trim();
    var category = catEl ? catEl.value.trim() : '';
    var description = descEl.value.trim();
    if (!title) { editorError('Give this work a title first.'); titleEl.focus(); return; }
    if (!editing.shots.length) { editorError('Add at least 1 photo (up to 10).'); return; }
    if (editing.shots.length > MAX_SLIDES) { editorError('Keep each work to at most 10 photos.'); return; }

    busy = true;
    saveBtn.disabled = true;
    publishBtn.disabled = true;
    var prevSaveText = saveBtn.textContent;
    var prevPubText = publishBtn.textContent;
    if (publish) publishBtn.textContent = 'Publishing\u2026';
    else saveBtn.textContent = 'Saving\u2026';
    editorError('');

    var done = function(){
      busy = false;
      saveBtn.disabled = false;
      publishBtn.disabled = false;
      saveBtn.textContent = prevSaveText;
      publishBtn.textContent = prevPubText;
      setProgress('');
    };
    var fail = function(err){
      done();
      if (err && err.status === 401) { CORE.signedOut('Your session ended. Sign in again.'); return; }
      editorError('Could not save this work. ' + ((err && err.message) || 'Try again.'));
    };

    var projectId = editing.id;
    var finalPublished = publish || editing.published;
    var slideCount = editing.shots.length;

    var buildBody = function(includeCat){
      var b = { title: title, description: description || null, published: finalPublished };
      if (includeCat) b.category = category || null;
      return b;
    };

    var writeProject = function(includeCat){
      setProgress('Saving work details\u2026');
      var body = buildBody(includeCat);
      var req;
      if (projectId) {
        req = CORE.api('/rest/v1/projects?id=eq.' + encodeURIComponent(projectId), {
          method: 'PATCH', body: JSON.stringify(body), prefer: 'return=minimal'
        }).then(function(){ return projectId; });
      } else {
        body.sort_order = projects.length ? Math.min.apply(null, projects.map(function(p){ return p.sort_order || 0; })) - 1 : 0;
        req = CORE.api('/rest/v1/projects', {
          method: 'POST', body: JSON.stringify(body), prefer: 'return=representation'
        }).then(function(rows){
          var row = Array.isArray(rows) ? rows[0] : rows;
          if (!row || !row.id) throw new Error('The work could not be created.');
          projectId = row.id;
          return projectId;
        });
      }
      return req.catch(function(err){
        if (includeCat && err && err.status === 400) {
          hasCategoryCol = false;
          return writeProject(false);
        }
        throw err;
      });
    };

    writeProject(hasCategoryCol).then(function(id){
      /* Remove deleted slides first so the 10-photo DB trigger allows swaps cleanly */
      var removed = editing.removed || [];
      if (!removed.length) return id;
      setProgress('Removing deleted slides\u2026');
      var ids = removed.map(function(r){ return encodeURIComponent(r.id); }).join(',');
      var paths = removed
        .map(function(r){ return r.path; })
        .filter(function(path){ return path && !isExternalOrBundled(path); });
      editing.removed = [];
      return CORE.api('/rest/v1/project_images?id=in.(' + ids + ')', { method: 'DELETE' }).then(function(){
        if (paths.length) {
          return CORE.api('/storage/v1/object/work-photos', {
            method: 'DELETE',
            body: JSON.stringify({ prefixes: paths })
          }).catch(function(){});
        }
      }).then(function(){ return id; });
    }).then(function(id){
      var queue = editing.shots.slice();
      var toUpload = queue.filter(function(s){ return !!s.file; }).length;
      var uploaded = 0;
      var index = 0;
      var step = function(){
        if (index >= queue.length) return Promise.resolve();
        var shot = queue[index++];
        if (!shot.file) return step();
        uploaded++;
        setProgress('Uploading slide ' + uploaded + ' of ' + toUpload + '\u2026');
        return upload(id, shot.file).then(function(path){
          return CORE.api('/rest/v1/project_images', {
            method: 'POST',
            body: JSON.stringify([{
              project_id: id,
              storage_path: path,
              caption: (shot.caption || '').trim() || null,
              role: shot.role || 'gallery',
              sort_order: index - 1
            }]),
            prefer: 'return=representation'
          }).then(function(rows){
            var row = Array.isArray(rows) ? rows[0] : rows;
            if (row && row.id) { shot.id = row.id; shot.storage_path = path; shot.file = null; }
            return step();
          });
        });
      };
      return step();
    }).then(function(){
      setProgress('Saving slide order & captions\u2026');
      var updates = [];
      editing.shots.forEach(function(shot, i){
        if (!shot.id) return;
        updates.push(CORE.api('/rest/v1/project_images?id=eq.' + encodeURIComponent(shot.id), {
          method: 'PATCH',
          body: JSON.stringify({
            caption: (shot.caption || '').trim() || null,
            role: shot.role || 'gallery',
            sort_order: i
          }),
          prefer: 'return=minimal'
        }));
      });
      return Promise.all(updates);
    }).then(function(){
      closeEditor();
      return load();
    }).then(function(){
      done();
      showSuccess(
        finalPublished
          ? 'Published \u201c' + title + '\u201d with ' + slideCount + (slideCount === 1 ? ' photo' : ' slides') + '!'
          : 'Saved \u201c' + title + '\u201d (' + slideCount + (slideCount === 1 ? ' photo' : ' slides') + ') as a draft.',
        finalPublished
      );
    }).catch(fail);
  };

  newBtn.addEventListener('click', function(){ openEditor(null); });
  cancelBtn.addEventListener('click', function(){ closeEditor(); });
  filesEl.addEventListener('change', function(){ addFiles(filesEl.files); filesEl.value = ''; });

  ['dragenter', 'dragover'].forEach(function(type){
    dropEl.addEventListener(type, function(e){ e.preventDefault(); dropEl.classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function(type){
    dropEl.addEventListener(type, function(e){ e.preventDefault(); dropEl.classList.remove('over'); });
  });
  dropEl.addEventListener('drop', function(e){
    if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
  });

  editorEl.addEventListener('submit', function(e){ e.preventDefault(); save(false); });
  publishBtn.addEventListener('click', function(){ save(true); });

  /* Multi-Slide Interactive Preview inside Admin */
  if (previewBtn && pvDlg) {
    var paintPreview = function(){
      if (!pvSlides.length || !pvMainImg) return;
      var s = pvSlides[pvIdx];
      pvMainImg.src = s.url;
      pvMainImg.alt = s.caption || ('Slide ' + (pvIdx + 1));
      if (pvSlideCap) pvSlideCap.textContent = s.caption || 'Slide ' + (pvIdx + 1);
      if (pvSlideCount) pvSlideCount.textContent = (pvIdx + 1) + ' / ' + pvSlides.length;
      if (pvPrev) pvPrev.hidden = pvSlides.length < 2;
      if (pvNext) pvNext.hidden = pvSlides.length < 2;
    };
    var closePreview = function(){
      if (typeof pvDlg.close === 'function' && pvDlg.hasAttribute('open')) pvDlg.close();
      else pvDlg.removeAttribute('open');
    };
    if (pvPrev) pvPrev.addEventListener('click', function(){ pvIdx = (pvIdx - 1 + pvSlides.length) % pvSlides.length; paintPreview(); });
    if (pvNext) pvNext.addEventListener('click', function(){ pvIdx = (pvIdx + 1) % pvSlides.length; paintPreview(); });

    previewBtn.addEventListener('click', function(){
      if (!editing) return;
      var cat = catEl && catEl.value ? catEl.value + ' \u00b7 ' : '';
      if (pvMeta) pvMeta.textContent = cat + editing.shots.length + ' / ' + MAX_SLIDES + ' slides';
      pvTitle.textContent = titleEl.value.trim() || 'Untitled work';
      var d = descEl.value.trim();
      pvDesc.textContent = d;
      pvDesc.hidden = !d;

      var before = null, after = null;
      editing.shots.forEach(function(s){
        if (s.role === 'before' && !before) before = s;
        if (s.role === 'after' && !after) after = s;
      });
      var hasPair = !!(before && after);
      pvCompare.hidden = !hasPair;
      if (hasPair) { pvBefore.src = before.url; pvAfter.src = after.url; }

      pvSlides = editing.shots.slice();
      pvIdx = 0;
      if (pvCarousel) pvCarousel.hidden = pvSlides.length === 0;
      paintPreview();

      pvGrid.textContent = '';
      pvSlides.forEach(function(s, i){
        var fig = document.createElement('figure');
        fig.style.cursor = 'pointer';
        var im = document.createElement('img');
        im.src = s.url;
        im.alt = s.caption || ('Slide ' + (i + 1));
        fig.appendChild(im);
        fig.addEventListener('click', function(){ pvIdx = i; paintPreview(); });
        pvGrid.appendChild(fig);
      });

      if (typeof pvDlg.showModal === 'function') pvDlg.showModal();
      else pvDlg.setAttribute('open', '');
    });
    if (pvClose) pvClose.addEventListener('click', closePreview);
    pvDlg.addEventListener('click', function(e){ if (e.target === pvDlg) closePreview(); });
  }

  if (seedBtn) {
    seedBtn.addEventListener('click', function(){
      if (busy) return;
      busy = true;
      seedBtn.disabled = true;
      seedBtn.textContent = 'Loading starter works\u2026';
      showError('');

      var insertOne = function(item){
        var body = {
          title: item.title,
          description: item.description,
          published: item.published,
          sort_order: item.sort_order
        };
        if (hasCategoryCol) body.category = item.category;
        return CORE.api('/rest/v1/projects', {
          method: 'POST',
          body: JSON.stringify(body),
          prefer: 'return=representation'
        }).catch(function(err){
          if (hasCategoryCol && err && err.status === 400) {
            hasCategoryCol = false;
            delete body.category;
            return CORE.api('/rest/v1/projects', {
              method: 'POST',
              body: JSON.stringify(body),
              prefer: 'return=representation'
            });
          }
          throw err;
        }).then(function(rows){
          var row = Array.isArray(rows) ? rows[0] : rows;
          if (!row || !row.id) throw new Error('Starter project could not be created.');
          var slidesPayload = item.slides.map(function(s, idx){
            return {
              project_id: row.id,
              storage_path: s.storage_path,
              caption: s.caption,
              role: s.role || 'gallery',
              sort_order: idx
            };
          });
          return CORE.api('/rest/v1/project_images', {
            method: 'POST',
            body: JSON.stringify(slidesPayload),
            prefer: 'return=minimal'
          });
        });
      };

      STARTER_WORKS.reduce(function(chain, item){
        return chain.then(function(){ return insertOne(item); });
      }, Promise.resolve()).then(function(){
        busy = false;
        seedBtn.disabled = false;
        seedBtn.textContent = 'Load starter Balayage works';
        showSuccess('Loaded 2 starter Balayage works into your database. Edit, reorder, or delete anytime!', true);
        load();
      }).catch(function(err){
        busy = false;
        seedBtn.disabled = false;
        seedBtn.textContent = 'Load starter Balayage works';
        handleError(err, 'Could not load starter works.');
      });
    });
  }

  document.addEventListener('bb:start', function(){ setTab('bookings'); });
  document.addEventListener('bb:signout', function(){
    projects = [];
    listEl.textContent = '';
    emptyEl.hidden = true;
    closeEditor();
    showError('');
    showSuccess('', false);
    setTab('bookings');
  });
})();
