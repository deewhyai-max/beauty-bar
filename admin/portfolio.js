/* Beauty Bar admin — portfolio: projects, photo uploads and publishing. */
(function(){
  'use strict';

  var CORE = window.BBAdmin;
  if (!CORE) return;

  var $ = function(s, r){ return (r || document).querySelector(s); };
  var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var PHOTO = CORE.url + '/storage/v1/object/public/work-photos/';
  var MAX = 10;
  var MAX_BYTES = 10 * 1024 * 1024;
  var ROLES = [
    { value: 'gallery', label: 'Gallery photo' },
    { value: 'before', label: 'Before' },
    { value: 'after', label: 'After' }
  ];

  var boardEl = $('#board');
  var tabs = $$('.tab');
  var views = { bookings: $('#view-bookings'), work: $('#view-work') };
  var listEl = $('#projects'), emptyEl = $('#work-empty'), errEl = $('#work-error');
  var editorEl = $('#editor'), editorTitle = $('#editor-title'), editorErr = $('#editor-error');
  var titleEl = $('#p-title'), descEl = $('#p-desc'), filesEl = $('#p-files'), dropEl = $('#drop');
  var shotsEl = $('#shots'), shotCountEl = $('#shot-count');
  var saveBtn = $('#p-save'), publishBtn = $('#p-publish');
  var newBtn = $('#new-project'), cancelBtn = $('#editor-cancel');

  var projects = [];
  var editing = null;
  var busy = false;

  var node = function(tag, cls, text){
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };
  var photoURL = function(path, bust){
    var clean = String(path || '').split('/').map(encodeURIComponent).join('/');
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
  };
  var editorError = function(msg){
    if (!msg) { editorErr.hidden = true; editorErr.textContent = ''; return; }
    editorErr.hidden = false;
    editorErr.textContent = msg;
  };
  var handleError = function(err, fallback){
    if (err && err.status === 401) { CORE.signedOut('Your session ended. Sign in again.'); return; }
    editorError(((err && err.message) ? fallback + ' ' : fallback));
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

  var load = function(){
    if (!CORE.token()) return;
    showError('');
    listEl.innerHTML = '<li class="loading">Loading projects…</li>';
    emptyEl.hidden = true;
    return CORE.api('/rest/v1/projects?select=id,title,description,published,sort_order,updated_at,project_images(id,storage_path,caption,role,sort_order)&order=sort_order.asc,created_at.asc')
      .then(function(data){
        projects = (Array.isArray(data) ? data : []).map(function(p){
          p.project_images = (p.project_images || []).slice().sort(function(a, b){
            return (a.sort_order || 0) - (b.sort_order || 0);
          });
          return p;
        });
        renderList();
      })
      .catch(function(err){
        listEl.innerHTML = '';
        if (err && err.status === 401) { CORE.signedOut('Your session ended. Sign in again.'); return; }
        showError('Could not load your projects. ' + ((err && err.message) || ''));
        emptyEl.hidden = true;
      });
  };

  var cover = function(p){
    var imgs = p.project_images || [];
    var gallery = imgs.filter(function(i){ return i.role !== 'after' && i.role !== 'before'; });
    return gallery[0] || imgs[0] || null;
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
      .catch(function(err){ busy = false; handleError(err, 'Could not reorder that project.'); });
  };

  var removeProject = function(p){
    var n = (p.project_images || []).length;
    if (!window.confirm('Delete “' + p.title + '”' + (n ? ' and its ' + n + (n === 1 ? ' photo' : ' photos') : '') + '? This cannot be undone.')) return;
    var paths = (p.project_images || []).map(function(i){ return i.storage_path; });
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
        load();
      })
      .catch(function(err){ busy = false; handleError(err, 'Could not delete that project.'); });
  };

  var projectCard = function(p){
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
      thumb.appendChild(node('span', 'p-thumb-empty', 'No photos yet'));
    }

    var main = node('div', 'p-main');
    var top = node('div', 'p-top');
    top.appendChild(node('h3', '', p.title || 'Untitled project'));
    top.appendChild(node('span', 'badge ' + (p.published ? 'live' : 'draft'), p.published ? 'Published' : 'Draft'));
    main.appendChild(top);

    if (p.description) main.appendChild(node('p', 'p-desc', p.description));

    var n = (p.project_images || []).length;
    main.appendChild(node('p', 'p-meta', n ? n + (n === 1 ? ' photo' : ' photos') : 'No photos yet'));

    var actions = node('div', 'p-actions');
    var edit = node('button', 'btn ghost sm', 'Edit');
    edit.type = 'button';
    edit.addEventListener('click', function(){ openEditor(p); });

    var live = node('button', 'btn sm ' + (p.published ? 'ghost' : 'primary flush'), p.published ? 'Unpublish' : 'Publish');
    live.type = 'button';
    live.addEventListener('click', function(){
      if (!p.published && !n) { showError('Add at least one photo before publishing a project.'); return; }
      live.disabled = true;
      live.textContent = p.published ? 'Unpublishing…' : 'Publishing…';
      showError('');
      patch(p.id, { published: !p.published })
        .then(function(){ load(); })
        .catch(function(err){ live.disabled = false; live.textContent = p.published ? 'Unpublish' : 'Publish'; handleError(err, 'Could not change that project.'); });
    });

    var up = node('button', 'icon-btn', '↑');
    up.type = 'button';
    up.setAttribute('aria-label', 'Move ' + p.title + ' up');
    up.addEventListener('click', function(){ if (!busy) moveProject(p, -1); });

    var down = node('button', 'icon-btn', '↓');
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
    if (!projects.length) {
      emptyEl.hidden = false;
      return;
    }
    emptyEl.hidden = true;
    projects.forEach(function(p){ listEl.appendChild(projectCard(p)); });
  };

  var shotRow = function(shot, index, total){
    var li = node('li', 'shot');
    var frame = node('div', 'shot-img');
    var img = document.createElement('img');
    img.src = shot.url;
    img.alt = '';
    img.loading = 'lazy';
    frame.appendChild(img);
    if (shot.file) frame.appendChild(node('span', 'shot-new', 'New'));
    li.appendChild(frame);

    var fields = node('div', 'shot-fields');
    var cap = document.createElement('input');
    cap.type = 'text';
    cap.className = 'shot-cap';
    cap.maxLength = 400;
    cap.placeholder = 'Caption (optional)';
    cap.value = shot.caption || '';
    cap.setAttribute('aria-label', 'Caption for photo ' + (index + 1));
    cap.addEventListener('input', function(){ shot.caption = cap.value; });
    fields.appendChild(cap);

    var role = document.createElement('select');
    role.className = 'shot-role';
    role.setAttribute('aria-label', 'Type of photo ' + (index + 1));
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
    var up = node('button', 'icon-btn', '↑');
    up.type = 'button';
    up.setAttribute('aria-label', 'Move photo ' + (index + 1) + ' earlier');
    up.disabled = index === 0;
    up.addEventListener('click', function(){ swapShots(index, -1); });
    var down = node('button', 'icon-btn', '↓');
    down.type = 'button';
    down.setAttribute('aria-label', 'Move photo ' + (index + 1) + ' later');
    down.disabled = index === total - 1;
    down.addEventListener('click', function(){ swapShots(index, 1); });
    var rm = node('button', 'icon-btn danger', '×');
    rm.type = 'button';
    rm.setAttribute('aria-label', 'Remove photo ' + (index + 1));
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
    shots.forEach(function(shot, i){ shotsEl.appendChild(shotRow(shot, i, shots.length)); });
    shotCountEl.textContent = shots.length
      ? shots.length + (shots.length === 1 ? ' photo' : ' photos') + (shots.length > MAX ? ' · ten or fewer reads best' : '')
      : 'No photos added yet.';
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
    renderShots();
  };

  var addFiles = function(files){
    var list = Array.prototype.slice.call(files || []);
    if (!list.length) return;
    editorError('');
    var skipped = 0;
    list.forEach(function(file){
      if (!/^image\//.test(file.type || '')) { skipped++; return; }
      if (file.size > MAX_BYTES) { skipped++; return; }
      editing.shots.push({
        file: file,
        url: URL.createObjectURL(file),
        caption: '',
        role: 'gallery'
      });
    });
    renderShots();
    if (skipped) editorError(skipped + (skipped === 1 ? ' photo was' : ' photos were') + ' skipped. Use JPG, PNG or WebP under 10 MB.');
  };

  var openEditor = function(project){
    var p = project || null;
    editing = {
      id: p ? p.id : null,
      published: !!(p && p.published),
      shots: p ? (p.project_images || []).map(function(i){
        return { id: i.id, storage_path: i.storage_path, url: photoURL(i.storage_path), caption: i.caption || '', role: i.role || 'gallery' };
      }) : [],
      removed: []
    };
    editorTitle.textContent = p ? 'Edit project' : 'New project';
    titleEl.value = p ? (p.title || '') : '';
    descEl.value = p ? (p.description || '') : '';
    filesEl.value = '';
    editorError('');
    saveBtn.textContent = p && p.published ? 'Save changes' : 'Save draft';
    publishBtn.textContent = p && p.published ? 'Save and keep published' : 'Save and publish';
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
    var description = descEl.value.trim();
    if (!title) { editorError('Give the project a title first.'); titleEl.focus(); return; }
    if (!editing.shots.length) { editorError('Add at least one photo.'); return; }

    busy = true;
    saveBtn.disabled = true;
    publishBtn.disabled = true;
    var wasPublish = saveBtn.textContent;
    saveBtn.textContent = 'Saving…';
    editorError('');

    var done = function(){ busy = false; saveBtn.disabled = false; publishBtn.disabled = false; saveBtn.textContent = wasPublish; };
    var fail = function(err){
      done();
      if (err && err.status === 401) { CORE.signedOut('Your session ended. Sign in again.'); return; }
      editorError('Could not save this project. ' + ((err && err.message) || 'Try again.'));
    };

    var projectId = editing.id;
    var published = publish || editing.published;

    var writeProject = function(){
      var body = { title: title, description: description || null, published: published };
      if (projectId) {
        return CORE.api('/rest/v1/projects?id=eq.' + encodeURIComponent(projectId), {
          method: 'PATCH', body: JSON.stringify(body), prefer: 'return=minimal'
        }).then(function(){ return projectId; });
      }
      body.sort_order = projects.length ? Math.max.apply(null, projects.map(function(p){ return p.sort_order || 0; })) + 1 : 0;
      return CORE.api('/rest/v1/projects', {
        method: 'POST', body: JSON.stringify(body), prefer: 'return=representation'
      }).then(function(rows){
        var row = Array.isArray(rows) ? rows[0] : rows;
        if (!row || !row.id) throw new Error('The project could not be created.');
        projectId = row.id;
        return projectId;
      });
    };

    writeProject().then(function(id){
      var queue = editing.shots.slice();
      var index = 0;
      var step = function(){
        if (index >= queue.length) return Promise.resolve();
        var shot = queue[index++];
        if (!shot.file) return step();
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
            if (row && row.id) shot.id = row.id;
            return step();
          });
        });
      };
      return step();
    }).then(function(){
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
      var removed = editing.removed || [];
      if (!removed.length) return null;
      var ids = removed.map(function(r){ return encodeURIComponent(r.id); }).join(',');
      var paths = removed.map(function(r){ return r.path; }).filter(Boolean);
      return CORE.api('/rest/v1/project_images?id=in.(' + ids + ')', { method: 'DELETE' }).then(function(){
        if (!paths.length) return null;
        return CORE.api('/storage/v1/object/work-photos', {
          method: 'DELETE',
          body: JSON.stringify({ prefixes: paths })
        }).catch(function(){});
      });
    }).then(function(){
      closeEditor();
      return load();
    }).then(function(){
      done();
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

  editorEl.addEventListener('submit', function(e){
    e.preventDefault();
    save(false);
  });
  publishBtn.addEventListener('click', function(){ save(true); });

  document.addEventListener('bb:start', function(){ setTab('bookings'); });
  document.addEventListener('bb:signout', function(){
    projects = [];
    listEl.textContent = '';
    emptyEl.hidden = true;
    closeEditor();
    showError('');
    setTab('bookings');
  });
})();
