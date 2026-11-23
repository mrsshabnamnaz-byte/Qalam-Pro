// files.js – Phase 7: New / Open / Save / Save As, Document Manager, folders, AutoSave, .qalam download & open
(function () {
  const $ = (s, r = document) => r.querySelector(s), page = $('#page1');
  const say = m => window.QalamUI && QalamUI.say(m);
  const EMPTY = '<p dir="auto"><br></p>', DRAFT = '__draft__';
  let cur = { id: null, title: 'Untitled Document', folder: null, created: null }, lastSnap = '', mode = 'open', view = 'recent', lastAuto = Date.now();
  let touched = true, lastKey = '', lastFull = 0, lastDirty = false;       // used to avoid measuring a big document more often than needed
  const uid = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const hasContent = () => !!(page.innerText.trim() || page.querySelector('img,table'));
  const STORE_ERR = 'Could not save: browser storage is full or blocked. Use File → Save a Copy to Computer (.qalam) instead.';

  // ---- Current document <-> editor ----
  function capture() {           // the document as it is right now (without the temporary page-fitting margins)
    const cl = page.cloneNode(true); cl.querySelectorAll('[data-pg]').forEach(b => { b.style.marginTop = ''; b.removeAttribute('data-pg'); });
    const s = QalamPage.getState(); delete s.zoom; delete s.rulers; return { html: cl.innerHTML, page: s };
  }
  const snap = () => { const c = capture(); return c.html + JSON.stringify(c.page) + cur.title; };
  const isDirty = () => snap() !== lastSnap;
  function refreshTitle() { lastDirty = isDirty(); const t = cur.title + (lastDirty ? ' •' : ''); $('.doc-name').textContent = t; document.title = t + ' – Qalam Pro'; }
  const markClean = () => { lastSnap = snap(); refreshTitle(); };
  const num = (v, a, b, d) => { v = +v; return isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
  function cleanPage(p) {        // never trust page settings that came from a file
    p = p || (window.QalamPrefs ? QalamPrefs.pageDefaults() : {}); const m = p.m || {}, b = p.border || {};
    return { size: ['A4', 'A5', 'Legal', 'Custom'].includes(p.size) ? p.size : 'A4', w: num(p.w, 50, 1000, 210), h: num(p.h, 50, 1000, 297),
      orient: p.orient === 'landscape' ? 'landscape' : 'portrait', m: { t: num(m.t, 0, 100, 25), b: num(m.b, 0, 100, 25), l: num(m.l, 0, 100, 25), r: num(m.r, 0, 100, 25) },
      cols: [1, 2, 3].includes(+p.cols) ? +p.cols : 1, hdr: String(p.hdr || '').slice(0, 200), ftr: String(p.ftr || '').slice(0, 200),
      num: /^(none|(header|footer)-(left|center|right))$/.test(p.num) ? p.num : 'none', numFmt: ['1', 'page', 'of', 'ur'].includes(p.numFmt) ? p.numFmt : '1',
      border: { style: ['none', 'solid', 'double', 'dashed'].includes(b.style) ? b.style : 'none', color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#000000', inset: num(b.inset, 2, 40, 10), width: 2 } };
  }
  function apply(d) {
    page.innerHTML = QalamFormat.sanitize(d.html || '') || EMPTY; if (!page.firstElementChild) page.innerHTML = EMPTY;
    QalamPage.setState(cleanPage(d.page)); const st = QalamPage.getState();
    $('#pgSize').value = st.size; $('#pgOrient').value = st.orient; $('#pgCols').value = st.cols;
  }
  function importDoc(d) { if (!guard()) return false; apply(d); cur = { id: null, title: d.title, folder: null, created: null }; lastSnap = ''; refreshTitle(); return true; }
  const guard = () => !(isDirty() && hasContent()) || confirm('You have unsaved changes. Continue and discard them?');

  // ---- New / Save / Save As ----
  function blankDoc() {                                   // an empty document with your default settings
    if (window.QalamPicture) QalamPicture.hide();
    apply({ html: EMPTY }); cur = { id: null, title: 'Untitled Document', folder: null, created: null }; QalamStore.del('docs', DRAFT).catch(() => {});
    if (window.QalamPrefs) QalamPrefs.applyDefaults(); markClean(); page.focus();
  }
  function newDoc() { if (!guard()) return; blankDoc(); }
  // File → Close Document: asks what to do with unsaved changes, then leaves an empty document
  async function closeDoc() {
    if (isDirty() && hasContent()) {
      if (confirm('Save changes to “' + cur.title + '” before closing?\n\nOK = save, then close\nCancel = more choices')) {
        if (!cur.id) { openMgr('saveas'); return say('Choose a name and press Save. Then use Close Document again.'); }
        try { await saveRec(cur.title, cur.folder); } catch (e) { return alert(STORE_ERR); }
      } else if (!confirm('Close WITHOUT saving? Your changes will be lost.\n\nOK = close and throw the changes away\nCancel = keep the document open')) return;
    }
    const t = cur.title; blankDoc(); say('Closed “' + t + '”');
  }
  async function saveRec(title, folder, silent) {
    const c = capture(), now = Date.now(), old = cur.id ? await QalamStore.get('docs', cur.id).catch(() => null) : null;
    const rec = { id: cur.id || uid(), title, folder: folder || null, html: c.html, page: c.page, created: cur.created || now, modified: now, size: c.html.length,
      cloudId: old ? old.cloudId || null : null, cloudVersion: old ? old.cloudVersion || 0 : 0, conflict: !!(old && old.conflict), pending: !!(old && old.cloudId) };
    await QalamStore.put('docs', rec); cur = { id: rec.id, title, folder: rec.folder, created: rec.created };
    QalamStore.del('docs', DRAFT).catch(() => {}); markClean();
    if (rec.cloudId && window.QalamCloud) QalamCloud.push(rec.id, !!silent);       // cloud-linked: sync (never overwrites newer cloud versions)
  }
  async function save() { if (!cur.id) return openMgr('saveas'); try { await saveRec(cur.title, cur.folder); say('Saved “' + cur.title + '” (this browser)'); } catch (e) { alert(STORE_ERR); } }
  async function saveGo() {
    const name = $('#saveName').value.trim().slice(0, 120); if (!name) return say('Please type a document name');
    const folder = $('#saveFolder').value || null, docs = (await QalamStore.all('docs')).filter(d => d.id !== DRAFT);
    if (docs.some(d => d.title === name && d.folder === folder && d.id !== cur.id) && !confirm('A document with this name already exists in that folder. Save another one anyway?')) return;
    if (mode === 'saveas') { cur.id = cur.id && cur.title === name && cur.folder === folder ? cur.id : null; if (!cur.id) cur.created = null; }
    try { await saveRec(name, folder); $('#mgrModal').hidden = true; say('Saved “' + name + '” (this browser)'); } catch (e) { alert(STORE_ERR); }
  }

  // ---- Document Manager (Open / Save As) ----
  async function openMgr(m, v) {
    mode = m; view = v || (m === 'saveas' ? 'all' : 'recent'); $('#mgrModal').hidden = false;
    $('#mgrTitle').textContent = m === 'saveas' ? 'Save As' : 'Documents'; $('#mgrSaveRow').hidden = m !== 'saveas';
    if (m === 'saveas') $('#saveName').value = cur.title; await renderMgr();
  }
  async function renderMgr() {
    let docs, folders; try { docs = (await QalamStore.all('docs')).filter(d => d.id !== DRAFT); folders = await QalamStore.all('folders'); } catch (e) { return say('Browser storage is not available here.'); }
    folders.sort((a, b) => a.name.localeCompare(b.name)); const fname = id => (folders.find(f => f.id === id) || {}).name || 'No folder';
    const side = $('#mgrSide'); side.textContent = '';
    [['recent', 'Recent'], ['all', 'All Documents'], ['cloud', '☁ Cloud Documents']].concat(folders.map(f => [f.id, '📁 ' + f.name])).forEach(([id, label]) => {
      const row = el('div', 'mside' + (view === id ? ' on' : '')), b = el('button', '', label); b.onclick = () => { view = id; renderMgr(); }; row.appendChild(b);
      if (id !== 'recent' && id !== 'all') {
        const ed = el('button', 'tiny', '✎'), rm = el('button', 'tiny', '✕'); ed.title = 'Rename folder'; rm.title = 'Delete folder (documents are kept)';
        ed.onclick = async () => { const n = (prompt('Folder name:', label.slice(3)) || '').trim(); if (n) { await QalamStore.put('folders', { id, name: n }); renderMgr(); } };
        rm.onclick = async () => { if (!confirm('Delete this folder? Its documents are kept (moved out of the folder).')) return; for (const d of docs.filter(x => x.folder === id)) await QalamStore.put('docs', Object.assign(d, { folder: null })); await QalamStore.del('folders', id); if (view === id) view = 'all'; renderMgr(); };
        row.append(ed, rm);
      } side.appendChild(row);
    });
    const sf = $('#saveFolder'); sf.textContent = ''; sf.add(new Option('No folder', '')); folders.forEach(f => sf.add(new Option(f.name, f.id)));
    sf.value = folders.some(f => f.id === view) ? view : (cur.folder || '');
    const q = $('#mgrSearch').value.trim().toLowerCase();
    let list = docs.filter(d => d.title.toLowerCase().includes(q)).sort((a, b) => b.modified - a.modified);
    if (view === 'recent') list = list.slice(0, 10); else if (view !== 'all') list = list.filter(d => d.folder === view);
    const box = $('#mgrList'); box.textContent = ''; if (view === 'cloud') return QalamCloud.renderList(box, q);
    if (!list.length) box.appendChild(el('p', 'hint', 'No documents here yet. Use Save to store the current document in this browser.'));
    list.forEach(d => {
      const r = el('div', 'mrow'), t = el('div', 'mt'); t.appendChild(el('b', '', d.title));
      t.appendChild(el('div', 'hint', `Local (this browser)${d.cloudId ? ' ☁ ' + (d.conflict ? '⚠ conflict (press Save to resolve)' : d.pending ? '⏳ waiting to sync' : '✓ synced') : ''} · ${fname(d.folder)} · ${new Date(d.modified).toLocaleString()} · ${Math.max(1, Math.round(d.size / 1024))} KB`));
      const op = el('button', '', 'Open'), rn = el('button', '', 'Rename'), dl = el('button', '', 'Delete'), mv = el('select');
      mv.add(new Option('Move to…', '#')); mv.add(new Option('No folder', '')); folders.forEach(f => mv.add(new Option(f.name, f.id)));
      op.onclick = () => openDoc(d); t.onclick = () => mode === 'open' && openDoc(d);
      rn.onclick = async () => { const n = (prompt('New name:', d.title) || '').trim(); if (!n) return; await QalamStore.put('docs', Object.assign(d, { title: n.slice(0, 120) })); if (cur.id === d.id) { cur.title = d.title; lastSnap = ''; markClean(); } renderMgr(); };
      dl.onclick = async () => { if (!confirm(`Delete “${d.title}” permanently from this browser?${d.cloudId ? ' (Its cloud copy is kept.)' : ''}`)) return; await QalamStore.del('docs', d.id); if (cur.id === d.id) { cur.id = null; lastSnap = ''; refreshTitle(); } renderMgr(); };
      mv.onchange = async () => { if (mv.value !== '#') { await QalamStore.put('docs', Object.assign(d, { folder: mv.value || null })); if (cur.id === d.id) cur.folder = d.folder; renderMgr(); } };
      r.append(t, op, rn, dl, mv); box.appendChild(r);
    });
  }
  function openDoc(d) {
    if (!guard()) return; apply(d); cur = { id: d.id, title: d.title, folder: d.folder, created: d.created }; markClean(); $('#mgrModal').hidden = true; say('Opened “' + d.title + '”');
  }

  // ---- .qalam files on the computer ----
  const needZip = () => window.JSZip || (alert('The ZIP library could not be loaded. Connect to the internet and reload the page.'), false);
  async function download() {
    if (!needZip()) return; const c = capture(), now = Date.now();
    const fr = window.QalamFonts ? await QalamFonts.collect(QalamFonts.usedFamilies(c.html)) : { fonts: [], embedded: [], skipped: [] };   // only fonts whose licence allows it
    const blob = await QalamFormat.pack(JSZip, { title: cur.title, html: c.html, page: c.page, created: cur.created || now, modified: now, fonts: fr.fonts });
    const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = (cur.title.replace(/[\\\/:*?"<>|]+/g, '_').trim() || 'document') + '.qalam';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); say('Downloaded ' + a.download);
    if (fr.embedded.length || fr.skipped.length) QalamImport.report({ title: 'Fonts in this file', ok: fr.embedded.map(x => 'Embedded in the file: ' + x),
      warn: fr.skipped.map(s => 'NOT embedded: ' + s.family + ': ' + s.reason).concat(fr.skipped.length ? ['On another computer those fonts will be replaced by a similar font.'] : []),
      note: 'Google Fonts and fonts installed on your computer (Arial, Calibri…) are never copied into the file. The other computer needs them, or an internet connection for Google Fonts.' });
  }
  $('#qalamInput').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f || !needZip()) return;
    if (!/\.qalam$/i.test(f.name)) return alert('Please choose a .qalam file. (InPage .inp files are imported in Phase 9.)');
    if (f.size > 60 * 1024 * 1024) return alert('This file is larger than 60 MB and cannot be opened here.');
    try {
      const d = await QalamFormat.unpack(JSZip, await f.arrayBuffer()); if (!guard()) return;
      if (d.fonts && d.fonts.length && window.QalamFonts) {
        const r = await QalamFonts.addSession(d.fonts), keep = r.loaded.filter(f => FontMeta.canEmbed(f.fsType).ok);
        if (keep.length && confirm('This file contains ' + keep.length + ' font(s): ' + keep.map(f => f.family).join(', ') + '.\n\nAdd them to your Font Library so they stay available?\nOnly choose OK if the fonts’ licence allows you to use them.\n(Cancel = use them only until you close this page)')) for (const f of keep) await QalamFonts.addToLibrary(f);
        r.refused.forEach(x => d.warnings.push('Font not loaded: ' + x)); if (r.loaded.length) d.warnings.push('Embedded fonts were loaded: ' + r.loaded.map(f => f.family).join(', '));
      }
      apply(d); cur = { id: null, title: d.title, folder: null, created: null }; lastSnap = ''; refreshTitle(); $('#mgrModal').hidden = true;
      say('Opened “' + d.title + '”. Use Save to keep it in Qalam Pro. Your original file is untouched.');
      if (d.warnings.length) alert('Opened with warnings:\n\n' + d.warnings.join('\n'));
    } catch (err) { alert('Could not open this file.\n\n' + err.message); }
  };

  // ---- AutoSave, draft recovery, warnings ----
  const autoOn = () => (window.QalamPrefs ? QalamPrefs.get().autosave : true);
  setInterval(async () => {
    const key = JSON.stringify(QalamPage.getState());
    if (touched || key !== lastKey || Date.now() - lastFull > 20000) { touched = false; lastKey = key; lastFull = Date.now(); refreshTitle(); }   // only when something changed (and at least every 20 s)
    if (!autoOn() || Date.now() - lastAuto < (window.QalamPrefs ? QalamPrefs.get().autosaveSec : 30) * 1000 || !lastDirty) return; lastAuto = Date.now();
    try {
      if (cur.id) { await saveRec(cur.title, cur.folder, true); say('AutoSaved'); }
      else if (hasContent()) { const c = capture(); await QalamStore.put('docs', { id: DRAFT, title: cur.title, html: c.html, page: c.page, modified: Date.now(), size: c.html.length }); }
    } catch (e) {}
  }, 4000);
  async function recover() {
    try { const d = await QalamStore.get('docs', DRAFT); if (!d) return;
      if (!hasContent() && confirm('Qalam Pro found an unsaved document from your last session. Recover it?')) { apply(d); cur.title = 'Recovered document'; lastSnap = ''; refreshTitle(); }
      else if (hasContent() || true) await QalamStore.del('docs', DRAFT);
    } catch (e) {}
  }
  const iv = setInterval(() => { if (!$('#app').hidden) { clearInterval(iv); setTimeout(recover, 700); } }, 400);
  addEventListener('beforeunload', e => { if (isDirty() && hasContent()) { e.preventDefault(); e.returnValue = ''; } });

  // ---- Wiring ----
  $('#saveGo').onclick = saveGo; $('#mgrSearch').oninput = renderMgr; $('#mgrImport').onclick = () => $('#qalamInput').click();
  $('#mgrNewFolder').onclick = async () => { const n = (prompt('New folder name:') || '').trim(); if (n) { await QalamStore.put('folders', { id: uid(), name: n.slice(0, 60) }); renderMgr(); } };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-file]'); if (!b) return;
    ({ new: newDoc, close: closeDoc, open: () => openMgr('open'), recent: () => openMgr('open', 'recent'), save, saveas: () => openMgr('saveas'), download })[b.dataset.file]();
  });
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return; const k = e.key.toLowerCase();
    if (k === 's') { e.preventDefault(); e.shiftKey ? openMgr('saveas') : save(); } else if (k === 'o' && !e.shiftKey) { e.preventDefault(); openMgr('open'); }
  });
  page.addEventListener('input', () => { touched = true; clearTimeout(page._t); page._t = setTimeout(refreshTitle, 400); });
  window.QalamFiles = { importDoc, capture, getCur: () => cur, saveRec, openDoc, openMgr, markClean };   // used by supabase.js
  markClean();
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['files.js'] = 5; }   // lets selfcheck.js know this file loaded without errors
