// supabase.js – Phase 8: account (register / login / logout), cloud documents, safe sync
(function () {
  const $ = (s, r = document) => r.querySelector(s), F = () => window.QalamFiles, say = m => window.QalamUI && QalamUI.say(m);
  const C = window.QALAM_SUPABASE || {};
  const configured = !!(window.supabase && /^https:\/\//.test(C.url || '') && C.anonKey && !/YOUR_/.test(C.url + C.anonKey));
  let sb = null, user = null; const busy = new Set();
  const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  if (configured) {
    sb = window.supabase.createClient(C.url, C.anonKey);
    sb.auth.getSession().then(({ data }) => { user = data.session ? data.session.user : null; ui(); if (user) syncPending(); });
    sb.auth.onAuthStateChange((_e, s) => { user = s ? s.user : null; ui(); if (user) syncPending(); });
  }

  // ---- Account window ----
  function ui() { $('#cloudStat').textContent = !configured ? '☁ Cloud not set up' : user ? '☁ ' + user.email : '☁ Not signed in'; if (!$('#cloudModal').hidden) body(); }
  function openModal() { $('#cloudModal').hidden = false; body(); }
  function body() {
    const b = $('#cloudBody'); b.textContent = '';
    if (!configured) { b.append(el('p', '', 'Cloud is not set up yet. Open js/supabase-config.js, paste your Supabase project URL and anon key, then reload this page. The steps are in README.md.'));
      if (!window.supabase) b.append(el('p', 'hint', 'The Supabase library did not load. Check your internet connection.')); return; }
    if (user) {
      b.append(el('p', '', 'Signed in as ' + user.email), el('p', 'hint', 'Cloud documents are also kept on this computer, so you can work offline. They sync when you are back online.'));
      const o = el('button', 'btn', 'Sign out'), s = el('button', 'btn', 'Sync now');
      o.onclick = async () => { await sb.auth.signOut(); say('Signed out. Your documents stay on this computer.'); }; s.onclick = () => syncPending().then(() => say('Sync finished'));
      b.append(o, ' ', s); return;
    }
    const em = el('input'), pw = el('input'), msg = el('p', 'hint'); em.type = 'email'; em.placeholder = 'Email'; em.autocomplete = 'email'; pw.type = 'password'; pw.placeholder = 'Password (8+ characters)'; pw.autocomplete = 'current-password';
    const si = el('button', 'btn', 'Sign in'), su = el('button', 'btn', 'Create account');
    si.onclick = async () => { const { error } = await sb.auth.signInWithPassword({ email: em.value.trim(), password: pw.value }); msg.textContent = error ? error.message : ''; };
    su.onclick = async () => {
      if (pw.value.length < 8) return (msg.textContent = 'Please use a password with at least 8 characters.');
      const { data, error } = await sb.auth.signUp({ email: em.value.trim(), password: pw.value });
      msg.textContent = error ? error.message : data.session ? '' : 'Account created. Check your email to confirm it, then sign in.';
    };
    b.append(em, pw, el('br'), si, ' ', su, msg);
  }
  function needUser() { if (configured && user) return true; openModal(); if (configured) say('Please sign in first'); return false; }

  // ---- Local record helpers (every cloud document also lives in IndexedDB) ----
  async function mark(id, patch, baseModified) {
    const f = await QalamStore.get('docs', id); if (!f) return;
    Object.assign(f, patch); if (patch.pending === false && baseModified != null && f.modified !== baseModified) f.pending = true;   // edited meanwhile
    await QalamStore.put('docs', f);
  }

  // ---- Save to cloud (first time) ----
  async function saveToCloud() {
    if (!needUser()) return; const f = F(); let cur = f.getCur(), title = cur.title;
    if (!cur.id) { title = (prompt('Name for this document:', cur.title) || '').trim().slice(0, 120); if (!title) return; }
    try { await f.saveRec(title, cur.folder, false); } catch (e) { return alert('Could not save on this computer first.'); }
    const rec = await QalamStore.get('docs', f.getCur().id); if (rec.cloudId) return;      // already linked: saveRec has pushed it
    if (rec.html.length > 4e6) return alert('This document is larger than 4 MB, which is too big for cloud storage. Remove large images or keep it on this computer.');
    const { data, error } = await sb.from('documents').insert({ title: rec.title, html: rec.html, page: rec.page, version: 1 }).select('id,version').single();
    if (error) return alert('Could not save to the cloud: ' + error.message);
    await mark(rec.id, { cloudId: data.id, cloudVersion: data.version, pending: false, conflict: false }, rec.modified); say('Saved to the cloud ☁'); F().markClean();
  }

  // ---- Push local changes. The cloud only accepts them if its version is still the one we last saw. ----
  async function push(id, silent) {
    if (!configured || !user) return; if (busy.has(id)) return mark(id, { pending: true });
    const rec = await QalamStore.get('docs', id); if (!rec || !rec.cloudId) return;
    if (rec.conflict) return silent ? null : resolve(rec);
    if (!navigator.onLine) { await mark(id, { pending: true }); return silent || say('Offline: saved on this computer, will sync when you are online'); }
    if (rec.html.length > 4e6) { await mark(id, { pending: true }); return silent || alert('This document is now larger than 4 MB, so it was saved only on this computer.'); }
    busy.add(id);
    try {
      const { data, error } = await sb.from('documents').update({ title: rec.title, html: rec.html, page: rec.page, version: rec.cloudVersion + 1, updated_at: new Date().toISOString() })
        .eq('id', rec.cloudId).eq('version', rec.cloudVersion).select('version');
      if (error) throw error;
      if (!data.length) { await mark(id, { conflict: true }); say('⚠ This document changed in the cloud. Nothing was overwritten.'); if (!silent) await resolve(Object.assign(rec, { conflict: true })); return; }
      await mark(id, { cloudVersion: data[0].version, pending: false }, rec.modified); if (!silent) say('Synced to the cloud ☁');
    } catch (e) { await mark(id, { pending: true }); if (!silent) say('Could not reach the cloud. Saved on this computer; it will sync later.'); }
    finally { busy.delete(id); }
  }

  // ---- Conflict: never overwrite silently. Keep both, or take the cloud version on purpose. ----
  async function resolve(rec) {
    if (confirm('This document was changed in the cloud (maybe on another device) after you last synced.\n\nOK = keep BOTH: save your version as a new cloud copy.\nCancel = see other choices.')) {
      const { data, error } = await sb.from('documents').insert({ title: (rec.title + ' (my copy)').slice(0, 120), html: rec.html, page: rec.page, version: 1 }).select('id,version').single();
      if (error) return alert('Could not create the copy: ' + error.message);
      await mark(rec.id, { cloudId: data.id, cloudVersion: data.version, conflict: false, pending: false }); return say('Saved your version as a new cloud copy ☁');
    }
    if (confirm('Replace the version on this computer with the cloud version?\n\nYour changes here will be lost. (Cancel to decide later. You can also use File → Save a Copy to Computer first.)')) {
      const { data } = await sb.from('documents').select('*').eq('id', rec.cloudId).maybeSingle();
      if (!data) { await mark(rec.id, { cloudId: null, cloudVersion: 0, conflict: false, pending: false }); return alert('The cloud copy no longer exists. This document is now kept on this computer only.'); }
      const fresh = Object.assign(await QalamStore.get('docs', rec.id), { title: data.title, html: data.html, page: data.page, cloudVersion: data.version, conflict: false, pending: false, modified: Date.now() });
      await QalamStore.put('docs', fresh); if (F().getCur().id === rec.id) F().openDoc(fresh);
    }
  }
  async function syncPending() {
    if (!configured || !user || !navigator.onLine) return;
    const docs = (await QalamStore.all('docs')).filter(d => d.cloudId);
    for (const d of docs.filter(d => d.pending && !d.conflict)) await push(d.id, true);
    const n = docs.filter(d => d.conflict).length; if (n) say(`⚠ ${n} document(s) have a cloud conflict. Open it and press Save to choose what to do.`);
  }

  // ---- Cloud list inside the Document Manager ----
  async function renderList(box, q) {
    if (!configured) return box.append(el('p', 'hint', 'Cloud is not set up yet. Use File → Cloud Account for the steps.'));
    if (!user) { box.append(el('p', 'hint', 'Sign in to see your cloud documents.')); const b = el('button', 'btn', 'Sign in…'); b.onclick = openModal; return box.append(b); }
    box.append(el('p', 'hint', 'Loading…'));
    const { data, error } = await sb.from('documents').select('id,title,version,updated_at').order('updated_at', { ascending: false }).limit(100);
    box.textContent = ''; if (error) return box.append(el('p', 'hint', 'Could not load cloud documents: ' + error.message));
    const local = new Set((await QalamStore.all('docs')).map(d => d.cloudId).filter(Boolean));
    const rows = data.filter(d => d.title.toLowerCase().includes(q || ''));
    if (!rows.length) box.append(el('p', 'hint', 'No cloud documents yet. Use File → Save to Cloud.'));
    rows.forEach(d => {
      const r = el('div', 'mrow'), t = el('div', 'mt'); t.append(el('b', '', d.title), el('div', 'hint', `☁ Cloud · updated ${new Date(d.updated_at).toLocaleString()}${local.has(d.id) ? ' · also on this computer' : ''}`));
      const op = el('button', '', 'Open'), dl = el('button', '', 'Delete'); op.onclick = t.onclick = () => openFromCloud(d.id);
      dl.onclick = async () => {
        if (!confirm(`Delete “${d.title}” from the cloud? (A copy on this computer, if any, is kept.)`)) return;
        const { error: e2 } = await sb.from('documents').delete().eq('id', d.id); if (e2) return alert(e2.message);
        for (const x of (await QalamStore.all('docs')).filter(x => x.cloudId === d.id)) await QalamStore.put('docs', Object.assign(x, { cloudId: null, cloudVersion: 0, pending: false, conflict: false }));
        $('#mgrList').textContent = ''; renderList($('#mgrList'), q);
      };
      r.append(t, op, dl); box.appendChild(r);
    });
  }
  async function openFromCloud(id) {
    const { data, error } = await sb.from('documents').select('*').eq('id', id).single(); if (error || !data) return alert('Could not open it: ' + (error ? error.message : 'not found'));
    let rec = (await QalamStore.all('docs')).find(d => d.cloudId === id);
    if (rec && (rec.pending || rec.conflict) && !confirm('This document has changes on this computer that are not synced. Opening the cloud version replaces them. Continue?')) return;
    rec = Object.assign(rec || { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), created: Date.parse(data.created_at) || Date.now(), folder: null },
      { title: data.title, html: data.html, page: data.page, modified: Date.now(), size: data.html.length, cloudId: id, cloudVersion: data.version, pending: false, conflict: false });
    await QalamStore.put('docs', rec); F().openDoc(rec);
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cloud]'); if (!b) return;
    ({ account: openModal, save: saveToCloud, open: () => needUser() && F().openMgr('open', 'cloud'), sync: () => needUser() && syncPending().then(() => say('Sync finished')) })[b.dataset.cloud]();
  });
  addEventListener('online', syncPending); setInterval(syncPending, 60000);
  window.QalamCloud = { push, renderList, syncPending };
  ui();
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['supabase.js'] = 1; }   // lets selfcheck.js know this file loaded without errors
