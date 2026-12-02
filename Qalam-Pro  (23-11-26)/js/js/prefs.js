// prefs.js – Phase 10b: your personal defaults (kept in this browser). Used for new documents and at start-up.
window.QalamPrefs = (function () {
  const KEY = 'qalam-prefs', SZ = { A4: [210, 297], A5: [148, 210], Legal: [216, 356] };
  const DEF = { lang: 'en', font: 'Noto Naskh Arabic', size: 14, page: 'A4', orient: 'portrait', m: { t: 25, b: 25, l: 25, r: 25 }, autosave: true, autosaveSec: 30, kbOpen: false, kbPhys: false };
  const clamp = (v, a, b, d) => { v = +v; return isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
  const $ = id => document.getElementById(id), say = m => window.QalamUI && QalamUI.say(m);
  function load() {                 // never trust stored values: check every one
    let s = {}; try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    if (!Object.keys(s).length) { try { if (localStorage.getItem('qalam-autosave') === 'off') s.autosave = false; } catch (e) {} }   // keep the old AutoSave choice
    const m = s.m || {};
    return { lang: ['en', 'ur', 'sd'].includes(s.lang) ? s.lang : DEF.lang, font: typeof s.font === 'string' && /^[\w \-\u0600-\u06FF()]{1,60}$/.test(s.font) ? s.font : DEF.font,
      size: clamp(s.size, 8, 96, 14), page: SZ[s.page] ? s.page : 'A4', orient: s.orient === 'landscape' ? 'landscape' : 'portrait',
      m: { t: clamp(m.t, 0, 100, 25), b: clamp(m.b, 0, 100, 25), l: clamp(m.l, 0, 100, 25), r: clamp(m.r, 0, 100, 25) },
      autosave: s.autosave !== false, autosaveSec: [15, 30, 60, 120].includes(+s.autosaveSec) ? +s.autosaveSec : 30, kbOpen: !!s.kbOpen, kbPhys: !!s.kbPhys };
  }
  let cur = load();
  const get = () => cur, save = () => { try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch (e) {} };
  const pageDefaults = () => ({ size: cur.page, w: SZ[cur.page][0], h: SZ[cur.page][1], orient: cur.orient, m: Object.assign({}, cur.m) });

  // Default font/size apply to text that has no font of its own; language sets direction of the empty paragraph.
  function applyDefaults() {
    const pg = $('page1'); pg.style.fontFamily = `"${cur.font}", "Noto Naskh Arabic", serif`; pg.style.fontSize = cur.size + 'pt';
    if ($('fontSize')) $('fontSize').value = cur.size; const ff = $('fontFamily'); if (ff && [...ff.options].some(o => o.value === cur.font)) ff.value = cur.font;
    if (window.QalamLang) QalamLang.setLang(cur.lang);
    if (window.QalamPage) QalamPage.setState({});
  }
  function applyPage() {
    if (!window.QalamPage) return; QalamPage.setState(pageDefaults()); const s = QalamPage.getState();
    $('pgSize').value = s.size; $('pgOrient').value = s.orient; $('pgCols').value = s.cols;
  }

  // ---- Settings window ----
  function fill() {
    const ff = $('fontFamily'), names = [...new Set([...ff.options].map(o => o.value).concat(cur.font))]; $('pfFont').textContent = '';
    names.forEach(n => $('pfFont').add(new Option(n, n))); $('pfFont').value = cur.font;
    $('pfLang').value = cur.lang; $('pfSize').value = cur.size; $('pfPage').value = cur.page; $('pfOrient').value = cur.orient;
    $('pfMT').value = cur.m.t; $('pfMB').value = cur.m.b; $('pfML').value = cur.m.l; $('pfMR').value = cur.m.r;
    $('setAuto').checked = cur.autosave; $('pfAutoSec').value = cur.autosaveSec; $('pfKbOpen').checked = cur.kbOpen; $('pfKbPhys').checked = cur.kbPhys;
  }
  function read() {
    cur = Object.assign(cur, { lang: $('pfLang').value, font: $('pfFont').value, size: clamp($('pfSize').value, 8, 96, 14), page: $('pfPage').value, orient: $('pfOrient').value,
      m: { t: clamp($('pfMT').value, 0, 100, 25), b: clamp($('pfMB').value, 0, 100, 25), l: clamp($('pfML').value, 0, 100, 25), r: clamp($('pfMR').value, 0, 100, 25) },
      autosave: $('setAuto').checked, autosaveSec: +$('pfAutoSec').value, kbOpen: $('pfKbOpen').checked, kbPhys: $('pfKbPhys').checked });
    save();
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-open="settingsModal"]')) fill(); if (e.target.closest('#cloudFromSettings')) { $('settingsModal').hidden = true; $('cloudModal').hidden = false; } });
  ['pfLang', 'pfFont', 'pfSize', 'pfPage', 'pfOrient', 'pfMT', 'pfMB', 'pfML', 'pfMR', 'setAuto', 'pfAutoSec', 'pfKbOpen', 'pfKbPhys'].forEach(id => $(id).addEventListener('change', () => {
    read(); if (id === 'pfFont' || id === 'pfSize') applyDefaults();
    if (id === 'pfKbPhys' && $('vkbPhys')) { $('vkbPhys').checked = cur.kbPhys; $('vkbPhys').dispatchEvent(new Event('change')); }
    say('Setting saved. New documents will use your defaults.');
  }));
  $('pfReset').onclick = () => { if (!confirm('Reset all settings to the original values?')) return; cur = JSON.parse(JSON.stringify(DEF)); save(); fill(); applyDefaults(); say('Settings reset'); };

  // ---- At start-up (after everything has loaded and the splash screen is gone) ----
  addEventListener('load', () => {
    const iv = setInterval(() => {
      if ($('app').hidden) return; clearInterval(iv); applyPage(); applyDefaults();
      if (cur.kbOpen && $('vkb') && $('vkb').hidden) document.querySelector('[data-kb]').click();
      if (cur.kbPhys && $('vkbPhys')) { $('vkbPhys').checked = true; $('vkbPhys').dispatchEvent(new Event('change')); }
    }, 300);
  });
  return { get, pageDefaults, applyDefaults, applyPage };
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['prefs.js'] = 1; }   // lets selfcheck.js know this file loaded without errors
