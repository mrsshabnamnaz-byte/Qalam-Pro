// language.js – Phase 3: language selector, paragraph direction, phonetic typing at the cursor
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const page = $('#page1'), E = window.QalamEditor;
  const say = m => window.QalamUI && QalamUI.say(m);
  const NAMES = { en: 'English', ur: 'Urdu', sd: 'Sindhi' };
  const PUNCT_MAP = { '?': '؟', ',': '،', ';': '؛' };         // Arabic-script punctuation (Urdu & Sindhi)
  const END_KEYS = ' .,?;:!)"-';                               // typing these finishes a word
  let lang = 'en', phonetic = false, popup = null, popTimer = null, last = null, kdHandled = false;

  // Corrections the user chose are remembered on this computer
  const loadUD = () => { try { return JSON.parse(localStorage.getItem('qalam-userdict')) || {}; } catch (e) { return {}; } };
  const saveUD = ud => { try { localStorage.setItem('qalam-userdict', JSON.stringify(ud)); } catch (e) {} };

  function status() {
    $('#langStatus').textContent = NAMES[lang] + (lang === 'en' ? '' : ' • Phonetic ' + (phonetic ? 'ON' : 'OFF'));
    $('#phoneticBtn').classList.toggle('active', phonetic);
    $('#langSelect').value = lang;
    document.dispatchEvent(new CustomEvent('qalam-lang', { detail: lang })); // tells the keyboard
  }
  function topBlock() {
    const r = E.getSaved(); if (!r) return null;
    let n = r.startContainer; while (n && n.parentNode !== page) n = n.parentNode;
    return n && /^(P|DIV|H[1-6])$/.test(n.nodeName) ? n : null;
  }
  const blocks = () => { const r = E.getSaved(); return [...page.children].filter(b => !r || r.intersectsNode(b)); };

  // Paragraph direction: only the chosen paragraphs change; text itself is never reversed
  function setDir(d) { E.restore(); blocks().forEach(b => b.setAttribute('dir', d)); E.afterEdit(); }

  function setLang(l) {
    lang = l; phonetic = l !== 'en'; status(); E.restore();
    const b = topBlock();                       // an empty paragraph also gets the language's direction
    if (b && !b.textContent.trim()) { b.setAttribute('lang', l); b.setAttribute('dir', l === 'en' ? 'ltr' : 'rtl'); }
  }
  function togglePhonetic() {
    if (lang === 'en') return say('Choose Urdu or Sindhi first');
    phonetic = !phonetic; status(); say('Phonetic typing ' + (phonetic ? 'ON' : 'OFF'));
  }

  // Convert the Roman word just before the caret. Uses insertText so Undo and formatting keep working.
  function convertPending(showChoices, sepLen) {
    const sel = getSelection();
    if (!sel.rangeCount || !sel.isCollapsed || sel.anchorNode.nodeType !== 3 || !page.contains(sel.anchorNode)) return null;
    const n = sel.anchorNode, o = sel.anchorOffset;
    const m = /[A-Za-z]+$/.exec(n.data.slice(0, o)); if (!m) return null;
    const latin = m[0], cands = Phonetic.candidates(lang, latin, loadUD());
    const r = document.createRange(); r.setStart(n, o - latin.length); r.setEnd(n, o);
    sel.removeAllRanges(); sel.addRange(r);
    document.execCommand('insertText', false, cands[0]);
    last = { latin, conv: cands[0], cands, lang, sepLen };
    return last;
  }

  // ---- Correction popup ----
  function hidePop() { clearTimeout(popTimer); if (popup) { popup.remove(); popup = null; } }
  function showPop() {
    hidePop(); const sel = getSelection(); if (!sel.rangeCount || !last) return;
    let rect = sel.getRangeAt(0).getBoundingClientRect();
    if (!rect.width && !rect.height) { const el = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement; rect = el.getBoundingClientRect(); }
    popup = document.createElement('div'); popup.className = 'phon-pop';
    last.cands.concat([last.latin]).forEach((c, i) => {
      const b = document.createElement('button'); b.textContent = c; b.dataset.w = c;
      if (i === 0) b.classList.add('cur'); if (c === last.latin) b.classList.add('lat');
      popup.appendChild(b);
    });
    popup.style.left = Math.max(8, Math.min(rect.left, innerWidth - 280)) + 'px'; popup.style.top = rect.bottom + 6 + 'px';
    popup.addEventListener('mousedown', e => e.preventDefault());
    popup.addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b) replaceWord(b.dataset.w); });
    document.body.appendChild(popup); popTimer = setTimeout(hidePop, 9000);
  }
  function replaceWord(txt) {
    const sel = getSelection(), n = sel.anchorNode, o = sel.anchorOffset;
    if (!last || !n || n.nodeType !== 3 || !page.contains(n)) return hidePop();
    const end = o - last.sepLen, start = end - last.conv.length;
    if (start < 0 || n.data.slice(start, end) !== last.conv) { hidePop(); return say('Too late to change this word. Use Undo (Ctrl+Z).'); }
    const sep = n.data.slice(end, o), r = document.createRange();
    r.setStart(n, start); r.setEnd(n, o); sel.removeAllRanges(); sel.addRange(r);
    document.execCommand('insertText', false, txt + sep);
    if (txt !== last.latin && txt !== last.cands[0]) { const ud = loadUD(); (ud[last.lang] = ud[last.lang] || {})[last.latin.toLowerCase()] = txt; saveUD(ud); }
    hidePop(); E.afterEdit();
  }

  // ---- Physical keyboard ----
  page.addEventListener('keydown', e => {
    hidePop();
    if (e.ctrlKey && e.code === 'Space') { e.preventDefault(); return togglePhonetic(); }
    if (lang === 'en' || !phonetic || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.key.length > 1 && e.key !== 'Enter') return;
    const k = e.key;
    if (k !== 'Enter' && !(k.length === 1 && END_KEYS.includes(k))) return;     // letters just type normally
    const done = convertPending(k !== 'Enter', 1); kdHandled = true; setTimeout(() => { kdHandled = false; }, 0);   // tells the phone-keyboard handler below not to repeat this
    if (PUNCT_MAP[k]) { e.preventDefault(); document.execCommand('insertText', false, PUNCT_MAP[k]); }
    else if (k === '.' && lang === 'ur') { e.preventDefault(); document.execCommand('insertText', false, '۔'); }
    if (done && k !== 'Enter') setTimeout(showPop, 0); else last = null;
  });
  // Phone keyboards do not send normal key events, so also listen for the text they insert (experimental: needs testing on a real phone)
  page.addEventListener('beforeinput', e => {
    if (kdHandled || lang === 'en' || !phonetic) return;
    const enter = e.inputType === 'insertParagraph', ch = e.inputType === 'insertText' && e.data && e.data.length === 1 && END_KEYS.includes(e.data);
    if (!enter && !ch) return;
    const k = enter ? 'Enter' : e.data, done = convertPending(!enter, 1);
    if (PUNCT_MAP[k]) { e.preventDefault(); document.execCommand('insertText', false, PUNCT_MAP[k]); }
    else if (k === '.' && lang === 'ur') { e.preventDefault(); document.execCommand('insertText', false, '۔'); }
    if (done && !enter) setTimeout(showPop, 0); else last = null;
  });
  document.addEventListener('mousedown', e => { if (popup && !popup.contains(e.target)) hidePop(); });

  // ---- Buttons and menus (mousedown cancelled so the cursor stays in the page) ----
  document.addEventListener('mousedown', e => { if (e.target.closest('[data-dir],[data-lang],[data-phonetic],#phoneticBtn')) e.preventDefault(); });
  document.addEventListener('click', e => {
    const d = e.target.closest('[data-dir]'); if (d) return setDir(d.dataset.dir);
    const l = e.target.closest('[data-lang]'); if (l) return setLang(l.dataset.lang);
    if (e.target.closest('[data-phonetic],#phoneticBtn')) togglePhonetic();
  });
  $('#langSelect').onchange = e => setLang(e.target.value);
  window.QalamLang = { setLang, getLang: () => lang };
  status();
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['language.js'] = 2; }   // lets selfcheck.js know this file loaded without errors
