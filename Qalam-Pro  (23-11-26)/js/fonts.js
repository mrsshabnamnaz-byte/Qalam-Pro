// fonts.js – Font Library: built-in list, real availability + Sindhi-glyph checks, uploads, favourites, recents, pairings
(function () {
  const $ = (s, r = document) => r.querySelector(s), E = window.QalamEditor, say = m => window.QalamUI && QalamUI.say(m);
  const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const ls = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const lset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const SD = 'ٻڄڏڳڱڻ'.split(''), REFS = ['Noto Sans Arabic', 'Lateef'];
  const SAMPLE_AR = 'اردو زبان ۔ سنڌي ٻولي: ٻ ڄ ڏ ڳ ڱ ڻ', SAMPLE_EN = 'The quick brown fox 123';
  const f = (name, cat, src) => ({ name, cat, src });
  const LIB = [f('Jameel Noori Nastaleeq', 'Urdu', 'sys'), f('Noto Nastaliq Urdu', 'Urdu', 'google'), f('Mehr Nastaliq Web', 'Urdu', 'sys'), f('Alvi Nastaleeq', 'Urdu', 'sys'),
    f('Gulzar', 'Urdu', 'google'), f('Noto Naskh Arabic', 'Urdu', 'google'), f('Noto Sans Arabic', 'Urdu', 'google'), f('Lateef', 'Urdu', 'google'),
    f('Nafees Nastaleeq', 'Urdu', 'sys'), f('Nafees Web Naskh', 'Urdu', 'sys'),
    ...['Arial', 'Times New Roman', 'Calibri', 'Aptos', 'Cambria', 'Georgia', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Garamond'].map(n => f(n, 'English', 'sys')),
    ...['Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Poppins', 'Playfair Display', 'Merriweather'].map(n => f(n, 'English', 'google'))];
  const PAIRS = [['Playfair Display', 'Merriweather'], ['Montserrat', 'Open Sans'], ['Poppins', 'Lato'], ['Noto Nastaliq Urdu', 'Noto Naskh Arabic'], ['Gulzar', 'Lateef'], ['Noto Sans Arabic', 'Roboto']];
  const TABS = ['All', 'Urdu', 'Sindhi', 'English', 'Uploaded', '★ Favorites', 'Recent', 'Pairing'];
  let tab = 'All', q = '', fav = ls('qalam-fav', []), recent = ls('qalam-recent', []), uploaded = [], info = {}, faces = {}, checking = false;
  const allFonts = () => LIB.concat(uploaded);

  // ---- Is the font really there? Compare text width against three plain fallback fonts. ----
  const cv = document.createElement('canvas').getContext('2d');
  const wid = (font, s) => { cv.font = '60px ' + font; return cv.measureText(s).width; };
  function installed(name) {
    const s = 'mmmmmmmmlli مممممم ٻڄڏ';
    return ['monospace', 'serif', 'sans-serif'].some(g => Math.abs(wid(`"${name}",${g}`, s) - wid(g, s)) > 0.01);
  }
  // Does it have the Sindhi letters? Put two DIFFERENT reference fonts behind it: if the glyph is missing, the two results differ.
  async function coverage(name) {
    await Promise.all(REFS.map(r => document.fonts.load('48px "' + r + '"', 'ٻ').catch(() => 0)));
    if (Math.abs(wid('"Noto Sans Arabic"', 'ٻ') - wid('"Lateef"', 'ٻ')) < 0.01) return null;     // references not loaded (offline?) → unknown
    return SD.filter(ch => Math.abs(wid(`"${name}","Noto Sans Arabic"`, ch) - wid(`"${name}","Lateef"`, ch)) > 0.01);
  }
  async function check(ft) {
    try { await document.fonts.load('40px "' + ft.name + '"', 'abc اردو ٻڄڏڳڱڻ'); } catch (e) {}
    const ok = installed(ft.name); return (info[ft.name] = { ok, miss: ok ? await coverage(ft.name) : null });
  }
  let raf = 0; const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (!$('#fontModal').hidden) render(); }); };
  async function checkAll() {
    if (checking) return; checking = true;
    for (const ft of allFonts()) { if (!info[ft.name]) { await check(ft); later(); } }
    checking = false; rebuildSelect(); later();
  }

  // ---- The ribbon font box only lists fonts that are really available ----
  function rebuildSelect() {
    const s = $('#fontFamily'), keep = s.value, ok = n => info[n] && info[n].ok;
    const names = [...new Set(fav.concat(recent, allFonts().map(x => x.name)))].filter(ok); if (!names.length) return;
    s.textContent = ''; names.forEach(n => s.add(new Option((fav.includes(n) ? '★ ' : '') + n, n))); s.value = names.includes(keep) ? keep : names[0];
  }
  function use(name) { recent = [name, ...recent.filter(x => x !== name)].slice(0, 8); lset('qalam-recent', recent); }
  $('#fontFamily').addEventListener('change', e => use(e.target.value));

  // ---- Upload ----
  async function addFont(file) {
    const ext = (file.name.match(/\.(ttf|otf|woff2?)$/i) || [])[1];
    if (!ext) return alert('Please choose a TTF, OTF, WOFF or WOFF2 font file.');
    if (file.size > 15 * 1024 * 1024) return alert('This font file is larger than 15 MB.');
    const buf = await file.arrayBuffer(), fs = await FontMeta.readFsType(buf);
    if (fs !== null && (fs & 2)) return alert('This font’s licence is marked “Restricted: no embedding”, so Qalam Pro will not use it. Please use a font whose licence allows it.');
    let fam = file.name.replace(/\.[^.]+$/, '').replace(/[^\w\u0600-\u06FF \-]+/g, ' ').trim().slice(0, 50) || 'Uploaded font', n = 2; const base = fam;
    while (allFonts().some(x => x.name === fam)) fam = `${base} (${n++})`;
    const face = new FontFace(fam, buf.slice(0));
    try { await face.load(); } catch (e) { return alert('This does not look like a valid font file.'); }
    document.fonts.add(face); faces[fam] = face;
    const rec = { id: 'f' + Date.now().toString(36), family: fam, data: buf, ext: ext.toLowerCase(), size: file.size, fsType: fs, added: Date.now() };
    try { await QalamStore.put('fonts', rec); } catch (e) { document.fonts.delete(face); return alert('Could not store this font: browser storage is full or blocked.'); }
    uploaded.push({ name: fam, cat: 'Uploaded', src: 'up', id: rec.id, fsType: fs }); delete info[fam]; await check(uploaded[uploaded.length - 1]); rebuildSelect(); render();
    const m = info[fam].miss;
    say(`Added “${fam}”` + (m && m.length ? ` — missing Sindhi letters: ${m.join(' ')}` : m ? ' — all 6 Sindhi letters present' : ''));
    if (fs === null) alert('Added. The font’s embedding permission could not be read from this file type. Please make sure its licence allows your use.');
    else if (fs & 4) alert('Note: this font’s licence allows “preview and print” only. Use it for your own printing, and do not share documents with it embedded.');
  }
  $('#fontInput').onchange = e => { const x = e.target.files[0]; e.target.value = ''; if (x) addFont(x); };
  $('#fontUpload').onclick = () => $('#fontInput').click();

  // ---- Library window ----
  const useFont = name => { E.exec('fontName', name); use(name); rebuildSelect(); $('#fontModal').hidden = true; say('Font: ' + name); };
  function badges(ft) {
    const i = info[ft.name], box = el('div', 'fbadges'); const b = (c, t) => box.appendChild(el('span', 'fbadge ' + c, t));
    b('', ft.session ? 'From a .qalam file (this session only)' : ft.src === 'google' ? 'Google Fonts (needs internet)' : ft.src === 'up' ? 'Uploaded' : 'Your computer');
    if (!i) b('unk', 'checking…'); else if (!i.ok) b('bad', '✗ Not available'); else {
      b('ok', '✓ Available'); if (i.miss === null) b('unk', 'Sindhi: unknown'); else if (!i.miss.length) b('ok', 'Sindhi ✓'); else b('bad', 'Sindhi ✗ missing ' + i.miss.join(' '));
    } return box;
  }
  function render() {
    const bar = $('#fontCats'), list = $('#fontList'); bar.textContent = ''; list.textContent = '';
    TABS.forEach(n => { const b = el('button', n === tab ? 'on' : '', n); b.onclick = () => { tab = n; render(); }; bar.appendChild(b); });
    if (tab === 'Pairing') {
      list.appendChild(el('p', 'hint', 'A heading font and a body font that look good together. “Apply” sets the first paragraph to the heading font and the rest of the document to the body font.'));
      PAIRS.forEach(([h, b]) => {
        const ok = n => info[n] && info[n].ok, r = el('div', 'mrow'), t = el('div', 'mt');
        const hp = el('div', 'fprev', h + ' — ' + (/Urdu|Gulzar|Arabic/.test(h) ? 'اردو سرخی' : 'Heading')), bp = el('div', 'fprev', b + ' — ' + (/Naskh|Lateef/.test(b) ? 'یہ متن کا نمونہ ہے' : 'Body text sample'));
        hp.style.fontFamily = `"${h}",serif`; hp.style.fontWeight = 'bold'; bp.style.fontFamily = `"${b}",serif`; bp.style.fontSize = '16px'; t.append(hp, bp);
        const ap = el('button', '', ok(h) && ok(b) ? 'Apply' : 'Not available');
        ap.onclick = () => { if (!(ok(h) && ok(b))) return say('One of these fonts is not available on this computer'); const bl = [...$('#page1').children];
          bl.forEach((x, i) => { x.style.fontFamily = `"${i ? b : h}"`; }); use(h); use(b); rebuildSelect(); $('#fontModal').hidden = true; say('Pairing applied'); };
        r.append(t, ap); list.appendChild(r);
      }); return;
    }
    const shown = allFonts().filter(ft => {
      const i = info[ft.name];
      const inTab = tab === 'All' || tab === ft.cat || (tab === 'Sindhi' && i && i.ok && i.miss && !i.miss.length) || (tab === '★ Favorites' && fav.includes(ft.name)) || (tab === 'Recent' && recent.includes(ft.name));
      return inTab && ft.name.toLowerCase().includes(q);
    });
    if (tab === 'Recent') shown.sort((a, b) => recent.indexOf(a.name) - recent.indexOf(b.name));
    if (tab === 'Sindhi') list.appendChild(el('p', 'hint', 'Only fonts that are installed AND contain all six Sindhi letters ٻ ڄ ڏ ڳ ڱ ڻ (checked on this computer) are listed here.'));
    if (!shown.length) list.appendChild(el('p', 'hint', tab === 'Uploaded' ? 'No uploaded fonts yet. Use “Upload font” below.' : tab === 'Sindhi' && checking ? 'Checking fonts…' : 'No fonts to show.'));
    shown.forEach(ft => {
      const i = info[ft.name], ok = i && i.ok, r = el('div', 'mrow' + (i && !ok ? ' off' : '')), t = el('div', 'mt');
      const nm = el('b', '', ft.name), pv = el('div', 'fprev', ft.cat === 'English' ? SAMPLE_EN : SAMPLE_AR); pv.dir = 'auto'; if (ok) pv.style.fontFamily = `"${ft.name}",serif`;
      t.append(nm, pv, badges(ft));
      if (i && !ok && ft.src !== 'up') t.append(el('div', 'hint', ft.src === 'google' ? 'This Google font could not load (check your internet).' : 'Not installed on this computer. Install it from its official source, or use “Upload font” if its licence allows.'));
      const u = el('button', '', 'Use'), st = el('button', '', fav.includes(ft.name) ? '★' : '☆'); st.title = 'Favorite';
      u.onclick = () => ok ? useFont(ft.name) : say('This font is not available, so it cannot be used');
      st.onclick = () => { fav = fav.includes(ft.name) ? fav.filter(x => x !== ft.name) : fav.concat(ft.name); lset('qalam-fav', fav); rebuildSelect(); render(); };
      r.append(t, u, st);
      if (ft.src === 'up') { const rm = el('button', '', '🗑'); rm.title = 'Remove this uploaded font';
        rm.onclick = async () => { if (!confirm(`Remove “${ft.name}” from Qalam Pro? Text already using it will fall back to another font.`)) return; await QalamStore.del('fonts', ft.id);
          if (faces[ft.name]) document.fonts.delete(faces[ft.name]); uploaded = uploaded.filter(x => x.name !== ft.name); delete info[ft.name]; rebuildSelect(); render(); }; r.appendChild(rm); }
      list.appendChild(r);
    });
  }
  function openLib() { $('#fontModal').hidden = false; render(); checkAll(); }
  $('#fontSearch').oninput = e => { q = e.target.value.trim().toLowerCase(); render(); };
  document.addEventListener('mousedown', e => { if (e.target.closest('[data-fonts]')) e.preventDefault(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-fonts]')) openLib(); });

  // ---- Fonts inside .qalam files (only fonts whose licence allows it; Google and installed fonts are never copied) ----
  const sessionData = {};                                   // family -> {data, ext, fsType} for fonts that came from an opened .qalam file
  function usedFamilies(html) {
    const box = document.createElement('template'); box.innerHTML = html; const set = new Set();
    box.content.querySelectorAll('[style*="font-family"], font[face]').forEach(n => { const v = (n.style && n.style.fontFamily) || n.getAttribute('face') || '', first = v.split(',')[0].replace(/["']/g, '').trim(); if (first) set.add(first); });
    return [...set];
  }
  async function collect(families) {
    let recs = []; try { recs = await QalamStore.all('fonts'); } catch (e) {}
    const out = { fonts: [], embedded: [], skipped: [] };
    for (const fam of families) {
      const r = recs.find(x => x.family === fam) || (sessionData[fam] && Object.assign({ family: fam }, sessionData[fam])); if (!r) continue;
      const c = FontMeta.canEmbed(r.fsType);
      if (c.ok || (c.unknown && confirm(`The licence permission of the font “${fam}” could not be read.\n\nEmbed it in the file anyway?\nOnly choose OK if you are sure its licence allows this.`))) { out.fonts.push({ family: fam, ext: r.ext, fsType: r.fsType, data: new Uint8Array(r.data) }); out.embedded.push(fam); }
      else out.skipped.push({ family: fam, reason: c.reason });
    }
    return out;
  }
  async function addSession(list) {                         // make fonts from an opened file usable (licence is re-read from the font itself)
    const res = { loaded: [], refused: [], have: [] };
    for (const f of list) {
      const b = f.data, buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), fs = await FontMeta.readFsType(buf);
      if (fs !== null && (fs & 2)) { res.refused.push(f.family + ' (its licence forbids embedding)'); continue; }
      if (allFonts().some(x => x.name === f.family)) { res.have.push(f.family); continue; }
      try { const face = new FontFace(f.family, buf.slice(0)); await face.load(); document.fonts.add(face); faces[f.family] = face; } catch (e) { res.refused.push(f.family + ' (not a valid font)'); continue; }
      sessionData[f.family] = { data: new Uint8Array(buf), ext: f.ext, fsType: fs };
      uploaded.push({ name: f.family, cat: 'Uploaded', src: 'up', id: 's' + Date.now().toString(36), fsType: fs, session: true }); delete info[f.family];
      res.loaded.push({ family: f.family, ext: f.ext, fsType: fs, data: new Uint8Array(buf) });
    }
    checkAll(); return res;
  }
  async function addToLibrary(f) {                          // keep a font from a file in YOUR library (stored in this browser)
    const buf = f.data.buffer.slice(f.data.byteOffset, f.data.byteOffset + f.data.byteLength);
    const rec = { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), family: f.family, data: buf, ext: f.ext, size: buf.byteLength, fsType: f.fsType, added: Date.now() };
    await QalamStore.put('fonts', rec); const u = uploaded.find(x => x.name === f.family); if (u) { u.id = rec.id; u.session = false; }
  }
  window.QalamFonts = { usedFamilies, collect, addSession, addToLibrary };

  // ---- Start: restore uploaded fonts, then verify everything once in the background ----
  (async () => {
    try { for (const r of await QalamStore.all('fonts')) { const face = new FontFace(r.family, r.data); try { await face.load(); document.fonts.add(face); faces[r.family] = face; uploaded.push({ name: r.family, cat: 'Uploaded', src: 'up', id: r.id, fsType: r.fsType }); } catch (e) {} } } catch (e) {}
    setTimeout(checkAll, 2500);
  })();
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['fonts.js'] = 3; }   // lets selfcheck.js know this file loaded without errors
