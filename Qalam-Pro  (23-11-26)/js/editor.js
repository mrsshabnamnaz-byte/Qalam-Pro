// editor.js – Phase 2: rich-text editing on the A4 page (contenteditable + execCommand)
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const page = $('#page1');
  const say = m => window.QalamUI && QalamUI.say(m);
  let saved = null; // last selection/caret inside the page (so toolbar clicks don't lose it)

  document.execCommand('defaultParagraphSeparator', false, 'p');
  const EMPTY = '<p dir="auto"><br></p>'; // dir="auto": each paragraph picks RTL/LTR from its first letter
  page.innerHTML = EMPTY;

  // ---- Remember and restore the cursor/selection ----
  document.addEventListener('selectionchange', () => {
    const s = getSelection();
    if (s.rangeCount && page.contains(s.anchorNode)) { saved = s.getRangeAt(0).cloneRange(); updateState(); }
  });
  function restore() {
    page.focus();
    document.execCommand('styleWithCSS', false, true);
    if (saved) { const s = getSelection(); s.removeAllRanges(); s.addRange(saved); }
  }
  function afterEdit() { updateCounts(); }

  // Run a browser editing command at the saved selection
  function exec(cmd, val) { restore(); document.execCommand(cmd, false, val); afterEdit(); }

  // Apply a CSS property to the selected text only (size, letter-spacing).
  // Trick: ask the browser to wrap the selection, then rewrite the wrapper's style.
  function applyInline(prop, val) {
    restore();
    const s = getSelection();
    if (!s.rangeCount || s.isCollapsed) { say('Select some text first'); return; }
    document.execCommand('fontSize', false, '7');
    $$('font[size="7"],[style*="xxx-large"]', page).forEach(el => {
      el.removeAttribute('size'); el.style.fontSize = ''; el.style[prop] = val;
    });
    afterEdit();
  }

  // Set line spacing on every paragraph touched by the selection
  function setLineHeight(v) {
    restore();
    [...page.children].filter(b => !saved || saved.intersectsNode(b)).forEach(b => b.style.lineHeight = v);
  }

  // ---- Button commands (mousedown is cancelled so the selection is kept) ----
  document.addEventListener('mousedown', e => {
    if (e.target.closest('[data-cmd]') && !e.target.closest('input,select')) e.preventDefault();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cmd]'); if (!b) return;
    const c = b.dataset.cmd;
    if (c === 'paste') {
      navigator.clipboard.readText().then(t => exec('insertText', t)).catch(() => say('Browser blocked paste. Press Ctrl+V instead.'));
    } else if (c === 'image') $('#imgInput').click();
    else exec(c);
  });

  // ---- Selects / inputs ----
  $('#fontFamily').onchange = e => exec('fontName', e.target.value);
  $('#fontSize').onchange = e => {
    const n = Math.min(96, Math.max(8, parseFloat(e.target.value) || 14));
    e.target.value = n; applyInline('fontSize', n + 'pt');
  };
  $('#charSpacing').onchange = e => applyInline('letterSpacing', e.target.value);
  $('#lineSpacing').onchange = e => setLineHeight(e.target.value);
  $('#textColor').oninput = e => exec('foreColor', e.target.value);
  $('#hiliteColor').oninput = e => exec('hiliteColor', e.target.value);

  // ---- Table ----
  $('#insertTableBtn').onclick = () => {
    const r = Math.min(30, +$('#tblRows').value || 2), c = Math.min(12, +$('#tblCols').value || 2);
    const html = '<table class="qtable"><tbody>' + ('<tr>' + '<td><br></td>'.repeat(c) + '</tr>').repeat(r) + '</tbody></table>' + EMPTY;
    exec('insertHTML', html); $('#tableModal').hidden = true;
  };

  // ---- Image (stored inside the document as embedded data) ----
  $('#imgInput').onchange = e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (!/^image\/(png|jpe?g|gif|webp)$/.test(f.type)) return say('Please choose a PNG, JPG, GIF or WebP image');
    if (f.size > 5 * 1024 * 1024) return say('Image is larger than 5 MB');
    const rd = new FileReader();
    rd.onload = () => exec('insertImage', rd.result);
    rd.readAsDataURL(f);
  };

  // ---- Symbols ----
  const SETS = {
    'General': '© ® ™ ° ± × ÷ € £ ¥ § ¶ • … — – “ ” ‘ ’ « » ½ ¼ ¾ ≤ ≥ ≠ ∞ √ π Ω ★ ☆ ✓ ✗ → ← ↑ ↓',
    'Urdu / Arabic script': '۔ ، ؛ ؟ ٪ ٭ ﷲ ﷺ ً ٌ ٍ َ ُ ِ ّ ْ ٰ ٔ ۰ ۱ ۲ ۳ ۴ ۵ ۶ ۷ ۸ ۹ ٹ ڈ ڑ ں ھ ہ ۃ ے ۓ',
    'Sindhi letters': 'ٻ ڀ ٺ ٽ ٿ ڄ ڃ ڇ ڌ ڏ ڊ ڍ ڙ ڦ ڪ ڳ ڱ ڻ ھ ءِ'
  };
  const grid = $('#symbolGrid');
  Object.entries(SETS).forEach(([name, chars]) => {
    const h = document.createElement('h4'); h.textContent = name; grid.appendChild(h);
    const box = document.createElement('div'); box.className = 'symbols';
    chars.split(' ').forEach(ch => {
      const b = document.createElement('button'); b.textContent = ch; b.dataset.sym = ch; box.appendChild(b);
    }); grid.appendChild(box);
  });
  grid.onclick = e => { const b = e.target.closest('[data-sym]'); if (b) exec('insertText', b.dataset.sym); };

  // ---- Toolbar highlight (Bold button lit when caret is in bold text) ----
  const STATES = ['bold', 'italic', 'underline', 'strikeThrough', 'subscript', 'superscript',
    'justifyLeft', 'justifyCenter', 'justifyRight', 'justifyFull', 'insertUnorderedList', 'insertOrderedList'];
  function updateState() {
    STATES.forEach(c => {
      let on = false; try { on = document.queryCommandState(c); } catch (e) {}
      $$(`.ribbon [data-cmd="${c}"]`).forEach(b => b.classList.toggle('active', on));
    });
  }

  // ---- Word count, and never let the page become empty ----
  function updateCounts() {
    const t = page.innerText.trim();
    $('#wordCount').textContent = `Words: ${t ? t.split(/\s+/).length : 0}  Characters: ${t.length}`;
  }
  page.addEventListener('input', () => { if (!page.innerText.trim() && !page.querySelector('img,table')) page.innerHTML = EMPTY; updateCounts(); });
  window.QalamEditor = { restore, exec, afterEdit, getSaved: () => saved }; // used by language.js
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['editor.js'] = 1; }   // lets selfcheck.js know this file loaded without errors
