// selfcheck.js – makes problems VISIBLE instead of silent:
//  1) files that are missing, old, or crashed while loading;  2) any error that happens while you use Qalam Pro.
(function () {
  const EXPECTED = {'cfb-reader.js': 1, 'document-import.js': 3, 'docx-export.js': 4, 'editor.js': 1, 'files.js': 5, 'font-meta.js': 2, 'fonts.js': 3, 'inpage-import.js': 2, 'keyboard.js': 1, 'language.js': 2, 'layouts.js': 1, 'page-layout.js': 3, 'pdf-export.js': 2, 'phonetic.js': 1, 'qalam-format.js': 3, 'rtf-import.js': 1, 'script.js': 2, 'settings.js': 1, 'storage.js': 1, 'supabase-config.js': 1, 'supabase.js': 1, 'templates.js': 2, 'prefs.js': 1, 'table-tools.js': 1, 'picture-tools.js': 1, 'mobile.js': 1, 'inpage-decoder.js': 2};  // file name -> version it should report
  const bar = document.createElement('div'); bar.id = 'errBar'; bar.hidden = true; document.body.appendChild(bar);
  let shown = new Set();
  function show(title, lines) {
    const key = title + lines.join('|'); if (shown.has(key)) return; shown.add(key); bar.hidden = false; bar.textContent = '';
    const b = document.createElement('b'); b.textContent = '⚠ ' + title; bar.appendChild(b);
    lines.forEach(l => { const d = document.createElement('div'); d.textContent = l; bar.appendChild(d); });
    const x = document.createElement('button'); x.textContent = '✕'; x.title = 'Hide'; x.onclick = () => { bar.hidden = true; }; bar.appendChild(x);
  }
  addEventListener('error', e => { if (e.message && !/ResizeObserver/.test(e.message)) show('Qalam Pro hit an error', [e.message + (e.filename ? '  (' + e.filename.split('/').pop() + ':' + e.lineno + ')' : ''), 'Please send this line to your helper.']); });
  document.addEventListener('securitypolicyviolation', e => {      // something was blocked by the page's security rules
    if (e.blockedURI === 'inline' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;   // Live Server's own refresh script
    show('Blocked by the security policy', [e.blockedURI + '  (' + e.violatedDirective + ')', 'If a feature does not work, please send me this line.']);
  });
  addEventListener('unhandledrejection', e => show('Qalam Pro hit an error', [String((e.reason && e.reason.message) || e.reason), 'Please send this line to your helper.']));
  addEventListener('load', () => setTimeout(() => {
    const have = window.QALAM_FILES || {}, bad = Object.keys(EXPECTED).filter(f => have[f] !== EXPECTED[f]).map(f => 'js/' + f);
    const probe = document.createElement('div'); probe.className = 'sheet'; document.body.appendChild(probe);
    const cssOld = getComputedStyle(probe).position !== 'absolute' || getComputedStyle(document.getElementById('printArea') || probe).display !== 'none'; probe.remove();
    if (cssOld) bad.push('css/style.css');
    [['jszip.min.js', 'JSZip'], ['mammoth.browser.min.js', 'mammoth'], ['docx.umd.js', 'docx'], ['supabase.js', 'supabase']].forEach(([f, g]) => { if (!window[g]) bad.push('js/vendor/' + f); });
    if (!document.querySelector('.zwrap') || !document.getElementById('impInput') || !document.getElementById('pfLang') || !document.getElementById('tbWidth') || !document.getElementById('pcW') || !document.getElementById('menuToggle') || !document.querySelector('[data-file="close"]')) bad.push('index.html');
    if (bad.length) show('Some Qalam Pro files are missing, old, or have an error', [bad.join(',  '), 'Fix: download the latest version of each file listed. Put .js files in the "js" folder, .css in the "css" folder and index.html in the main Qalam-Pro folder. Save, then press Ctrl + F5.', 'If a file is listed but you already replaced it, open the browser console (F12) and send me the first red error.']);
  }, 1800));
})();
