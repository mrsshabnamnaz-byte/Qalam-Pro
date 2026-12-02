// picture-tools.js – Phase 10c-1: click a picture to resize it (drag the gold corner, or type millimetres), align it, delete it.
// Size is stored as width/height on the <img> itself, so it is saved in .qalam, shown in Print/PDF and exported to Word.
(function () {
  const $ = (s, r = document) => r.querySelector(s), page = $('#page1'), box = $('#zoomBox'), MM = 96 / 25.4, say = m => window.QalamUI && QalamUI.say(m);
  try { document.execCommand('enableObjectResizing', false, false); } catch (e) {}      // we draw our own handle (Firefox has its own one)
  let sel = null;
  const ov = document.createElement('div'); ov.id = 'imgBox'; ov.hidden = true; ov.innerHTML = '<i id="imgHandle" title="Drag to resize"></i>'; box.appendChild(ov);
  const zoom = () => QalamPage.getState().zoom || 1, locked = () => $('#pcLock').checked, changed = () => page.dispatchEvent(new Event('input', { bubbles: true }));
  const ratio = () => (sel.naturalWidth ? sel.naturalHeight / sel.naturalWidth : sel.offsetHeight / Math.max(1, sel.offsetWidth));

  // The widest the picture may be: the text width of the page (or one column, or one table cell)
  function maxW() {
    const g = QalamPage.getGeo(), s = QalamPage.getState(); let w = g.W - (s.m.l + s.m.r) * MM; if (s.cols > 1) w = (w - (s.cols - 1) * 10 * MM) / s.cols;
    const td = sel && sel.closest('td,th'); if (td && td.clientWidth) w = Math.min(w, td.clientWidth - 14); return Math.max(40, w);
  }
  function place() {                       // draw the gold frame around the picture and refresh the number boxes
    if (!sel || !page.contains(sel)) return hide();
    const b = box.getBoundingClientRect(), r = sel.getBoundingClientRect(); ov.hidden = false;
    Object.assign(ov.style, { left: r.left - b.left + 'px', top: r.top - b.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    const a = document.activeElement; if (a !== $('#pcW')) $('#pcW').value = (sel.offsetWidth / MM).toFixed(1); if (a !== $('#pcH')) $('#pcH').value = (sel.offsetHeight / MM).toFixed(1);
  }
  function hide() { sel = null; ov.hidden = true; }
  function setSize(w, h) {
    w = Math.min(maxW(), Math.max(20, w)); sel.removeAttribute('width'); sel.removeAttribute('height'); sel.style.width = w + 'px';
    sel.style.height = locked() ? 'auto' : Math.max(20, h == null ? sel.offsetHeight : h) + 'px';      // "keep shape" = height follows width
    place(); changed();
  }
  function select(im) { sel = im; place(); const t = document.querySelector('[data-tab="picture"]'); if (t && !t.classList.contains('active')) t.click(); }
  page.addEventListener('click', e => { const im = e.target.closest && e.target.closest('img'); if (im && page.contains(im)) select(im); else hide(); });
  setInterval(() => { if (sel) place(); }, 300);

  // ---- Drag the corner handle (mouse, pen and touch) ----
  const hd = $('#imgHandle', ov); let drag = null;
  hd.addEventListener('pointerdown', e => { if (!sel) return; e.preventDefault(); e.stopPropagation(); if (hd.setPointerCapture) hd.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, w: sel.offsetWidth, h: sel.offsetHeight }; });
  hd.addEventListener('pointermove', e => { if (!drag) return; const z = zoom(), w = drag.w + (e.clientX - drag.x) / z; locked() ? setSize(w) : setSize(w, drag.h + (e.clientY - drag.y) / z); });
  hd.addEventListener('pointerup', () => { drag = null; });

  // ---- Picture tab ----
  const need = () => (sel ? true : (say('Click a picture on the page first'), false));
  $('#pcW').onchange = () => { if (need()) setSize(parseFloat($('#pcW').value) * MM, sel.offsetHeight); };
  $('#pcH').onchange = () => { if (!need()) return; const h = parseFloat($('#pcH').value) * MM; locked() ? setSize(h / (ratio() || 1)) : setSize(sel.offsetWidth, h); };
  function align(how) {
    let p = sel.parentElement; while (p && p !== page && !/^(P|DIV|LI|TD|TH|H[1-6])$/.test(p.tagName)) p = p.parentElement;
    if (!p || p === page) { p = document.createElement('p'); p.setAttribute('dir', 'auto'); sel.replaceWith(p); p.appendChild(sel); }
    p.style.textAlign = how; place(); changed();
  }
  document.addEventListener('mousedown', e => { if (e.target.closest('[data-pc]')) e.preventDefault(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-pc]'); if (!b || !need()) return; const k = b.dataset.pc;
    if (/^\d+$/.test(k)) setSize(maxW() * (+k) / 100); else if (k === 'orig') setSize(sel.naturalWidth || sel.offsetWidth);
    else if (k === 'del') { sel.remove(); hide(); if (!page.children.length) page.innerHTML = '<p dir="auto"><br></p>'; changed(); } else align(k);
  });
  window.QalamPicture = { setSize, select, hide, maxW };
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['picture-tools.js'] = 1; }   // lets selfcheck.js know this file loaded without errors
