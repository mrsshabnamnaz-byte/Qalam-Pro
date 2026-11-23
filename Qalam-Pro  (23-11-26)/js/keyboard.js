// keyboard.js – Phase 4: floating, draggable on-screen keyboards (Urdu, Sindhi, English)
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const E = window.QalamEditor, LNG = window.QalamLang, LAY = KB_LAYOUTS, page = $('#page1');
  const NAMES = { ur: 'Urdu', sd: 'Sindhi', en: 'English' };
  const ROWS = [
    ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'Backspace'],
    [...'QWERTYUIOP'].map(c => 'Key' + c).concat(['BracketLeft', 'BracketRight']),
    [...'ASDFGHJKL'].map(c => 'Key' + c).concat(['Semicolon', 'Quote', 'Enter']),
    ['ShiftLeft', ...[...'ZXCVBNM'].map(c => 'Key' + c), 'Comma', 'Period', 'Slash', 'ShiftRight'],
    ['Space']
  ];
  const SPECIAL = { Backspace: '⌫', Enter: '↵ Enter', ShiftLeft: '⇧ Shift', ShiftRight: '⇧ Shift', Space: 'Space' };
  const HINT = c => c.startsWith('Key') ? c[3] : c.startsWith('Digit') ? c[5] : '';
  const isMark = ch => /[\u064B-\u065F\u0670]/.test(ch);
  const cap = ch => (isMark(ch) ? '\u25CC' + ch : ch);   // show combining marks on a dotted circle
  let cur = LNG.getLang(), shift = false, physical = false;

  // ---- Build the keyboard window once ----
  const kb = document.createElement('div');
  kb.id = 'vkb'; kb.hidden = true; kb.setAttribute('aria-label', 'On-screen keyboard');
  kb.innerHTML = `<div class="vkb-head"><strong>⌨ Keyboard</strong>
    <span class="vkb-tabs"><button data-kl="ur">Urdu</button><button data-kl="sd">Sindhi</button><button data-kl="en">English</button></span>
    <label class="vkb-phys" title="Physical keys type the letters shown on this keyboard"><input type="checkbox" id="vkbPhys"> Use my keyboard</label>
    <button class="vkb-x" data-kclose title="Hide">✕</button></div>
    <div id="vkbBody"></div><div id="vkbExtra"></div>`;
  document.body.appendChild(kb);
  const body = $('#vkbBody', kb), extra = $('#vkbExtra', kb);

  function render() {
    const map = LAY[cur]; body.innerHTML = ''; extra.innerHTML = '';
    body.className = cur === 'en' ? '' : 'arabic';
    ROWS.forEach(row => {
      const r = document.createElement('div'); r.className = 'krow';
      row.forEach(code => {
        const b = document.createElement('button'); b.className = 'key k-' + code.replace(/[0-9]/g, ''); b.dataset.code = code;
        if (SPECIAL[code]) { b.textContent = SPECIAL[code]; b.classList.add('fn'); if (code.startsWith('Shift') && shift) b.classList.add('on'); }
        else if (map[code]) { b.innerHTML = `<i>${HINT(code)}</i>${cap(map[code][shift ? 1 : 0])}`; }
        else return;
        r.appendChild(b);
      }); body.appendChild(r);
    });
    LAY.extras[cur].forEach(ch => { const b = document.createElement('button'); b.className = 'key sp'; b.dataset.ch = ch; b.textContent = cap(ch); extra.appendChild(b); });
    kb.querySelectorAll('[data-kl]').forEach(t => t.classList.toggle('on', t.dataset.kl === cur));
  }

  // ---- Click a key: insert at the editor's cursor (selection is kept: mousedown is cancelled) ----
  kb.addEventListener('mousedown', e => { if (!e.target.closest('input')) e.preventDefault(); });
  kb.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.kclose !== undefined) return toggle(false);
    if (t.dataset.kl) { LNG.setLang(t.dataset.kl); return; }       // language switch also sets paragraph direction
    if (t.dataset.ch) return E.exec('insertText', t.dataset.ch);
    const code = t.dataset.code; if (!code) return;
    if (code.startsWith('Shift')) { shift = !shift; return render(); }
    if (code === 'Backspace') E.exec('delete');
    else if (code === 'Enter') E.exec('insertParagraph');
    else if (code === 'Space') E.exec('insertText', ' ');
    else E.exec('insertText', LAY[cur][code][shift ? 1 : 0]);
    if (shift) { shift = false; render(); }
  });
  $('#vkbPhys', kb).onchange = e => { physical = e.target.checked; QalamUI.say(physical ? 'Your keyboard now types ' + NAMES[cur] + ' letters' : 'Your keyboard works normally'); };

  // ---- Physical keyboard: light up keys; optionally type this layout's letters ----
  document.addEventListener('keydown', e => {
    const k = kb.hidden ? null : kb.querySelector(`[data-code="${e.code}"]`); if (k) k.classList.add('press');
    if (!physical || cur === 'en' || e.ctrlKey || e.metaKey || e.altKey || !page.contains(e.target)) return;
    const m = LAY[cur][e.code]; if (!m) return;
    e.preventDefault(); e.stopImmediatePropagation();               // stops phonetic typing from also reacting
    E.exec('insertText', m[e.shiftKey ? 1 : 0]);
  }, true);
  document.addEventListener('keyup', e => { const k = kb.querySelector(`[data-code="${e.code}"]`); if (k) k.classList.remove('press'); });

  // ---- Show / hide, keep in step with the language selector ----
  let placed = false;
  function toggle(on) {
    kb.hidden = on === undefined ? !kb.hidden : !on;
    if (!kb.hidden && !placed) { kb.style.left = Math.max(8, (innerWidth - kb.offsetWidth) / 2) + 'px'; kb.style.top = Math.max(60, innerHeight - kb.offsetHeight - 40) + 'px'; placed = true; }
  }
  document.addEventListener('mousedown', e => { if (e.target.closest('[data-kb]')) e.preventDefault(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-kb]')) toggle(); });
  document.addEventListener('qalam-lang', e => { cur = e.detail; shift = false; render(); });

  // ---- Drag the keyboard by its title bar, staying inside the window ----
  let drag = null; const head = $('.vkb-head', kb);
  head.addEventListener('pointerdown', e => {
    if (e.target.closest('button,input,label')) return;
    drag = { dx: e.clientX - kb.offsetLeft, dy: e.clientY - kb.offsetTop }; head.setPointerCapture(e.pointerId);
  });
  head.addEventListener('pointermove', e => {
    if (!drag) return;
    kb.style.left = Math.min(Math.max(0, e.clientX - drag.dx), innerWidth - kb.offsetWidth) + 'px';
    kb.style.top = Math.min(Math.max(0, e.clientY - drag.dy), innerHeight - 40) + 'px';
  });
  head.addEventListener('pointerup', () => { drag = null; });
  render();
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['keyboard.js'] = 1; }   // lets selfcheck.js know this file loaded without errors
