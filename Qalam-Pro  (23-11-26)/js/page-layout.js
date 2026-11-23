// page-layout.js – Phase 5: page size, margins, rulers, header/footer, borders, columns, zoom, real page thumbnails
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const page = $('#page1'), canvas = $('#canvas'), box = $('#zoomBox'), wrap = $('#zoomWrap'), sheets = $('#sheets'),
        hf = $('#hfLayer'), vr = $('#vRuler'), hr = $('#hRuler'), list = $('#thumbList'), E = window.QalamEditor;
  const say = m => window.QalamUI && QalamUI.say(m);
  const MM = 96 / 25.4, GAP = 24, EMPTY = '<p dir="auto"><br></p>';
  const SIZES = { A4: [210, 297], A5: [148, 210], Legal: [216, 356] };
  const st = { size: 'A4', w: 210, h: 297, orient: 'portrait', m: { t: 25, b: 25, l: 25, r: 25 }, cols: 1, zoom: 1, rulers: true,
    hdr: '', ftr: '', num: 'footer-center', numFmt: '1', border: { style: 'none', color: '#000000', inset: 10, width: 2 } };
  let pages = 1, cur = 0, t1 = null, t2 = null;

  // Page size in pixels. Landscape swaps width and height. "S" = distance from one page top to the next.
  function geo() {
    const [w, h] = st.orient === 'landscape' ? [st.h, st.w] : [st.w, st.h], gap = st.cols > 1 ? 0 : GAP;
    return { W: w * MM, H: h * MM, gap, S: h * MM + gap };
  }

  // ---- Pagination: push any paragraph that would cross a page bottom onto the next page ----
  function paginate() {
    const g = geo(), m = st.m, mt = m.t * MM, mb = m.b * MM, C = g.H - mt - mb, blocks = [...page.children];
    blocks.forEach(b => { if (b.dataset.pg) { b.style.marginTop = ''; delete b.dataset.pg; } });
    wrap.style.width = g.W + 'px';
    Object.assign(page.style, { paddingTop: mt + 'px', paddingBottom: mb + 'px', paddingLeft: m.l * MM + 'px', paddingRight: m.r * MM + 'px',
      columnCount: st.cols > 1 ? st.cols : 'auto', columnGap: '10mm', minHeight: '0px' });
    if (st.cols > 1) pages = Math.max(1, Math.ceil(page.scrollHeight / g.H));   // columns mode: simple flow, no push
    else {
      blocks.forEach(b => {
        const top = b.offsetTop, k = Math.floor(top / g.S), prev = b.previousElementSibling;
        const forced = prev && prev.classList.contains('qpb') && Math.floor(prev.offsetTop / g.S) === k;
        const overflow = top + b.offsetHeight > k * g.S + g.H - mb && b.offsetHeight <= C;
        if (forced || overflow) {
          const pm = prev ? parseFloat(getComputedStyle(prev).marginBottom) || 0 : 0;
          b.style.marginTop = ((k + 1) * g.S + mt - top + pm) + 'px'; b.dataset.pg = 1;
        }
      });
      const last = blocks[blocks.length - 1], end = last ? last.offsetTop + last.offsetHeight : 0;
      pages = Math.max(1, Math.floor(Math.max(end - 1, 0) / g.S) + 1);
    }
    page.style.minHeight = pages * g.H + (pages - 1) * g.gap + 'px';
  }

  // ---- Drawing: sheets, header/footer, numbers, borders, rulers ----
  const el = (tag, cls, css, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; };
  function numText(n) {
    const f = st.numFmt, u = String(n).replace(/\d/g, c => '۰۱۲۳۴۵۶۷۸۹'[c]);
    return f === 'page' ? 'Page ' + n : f === 'of' ? `Page ${n} of ${pages}` : f === 'ur' ? u : String(n);
  }
  const tok = (t, n) => t.replace(/\{page\}/g, n).replace(/\{pages\}/g, pages);
  function draw() {
    const g = geo(), m = st.m; sheets.textContent = ''; hf.textContent = '';
    for (let k = 0; k < pages; k++) {
      sheets.appendChild(el('div', 'sheet', `top:${k * g.S}px;width:${g.W}px;height:${g.H}px`));
      const slots = { head: { L: '', C: tok(st.hdr, k + 1), R: '' }, foot: { L: '', C: tok(st.ftr, k + 1), R: '' } };
      if (st.num !== 'none') {
        const [z, side] = st.num.split('-'), s = { left: 'L', center: 'C', right: 'R' }[side], zone = slots[z === 'header' ? 'head' : 'foot'];
        zone[s] += (zone[s] ? '  —  ' : '') + numText(k + 1);
      }
      [['head', k * g.S, m.t * MM], ['foot', k * g.S + g.H - m.b * MM, m.b * MM]].forEach(([z, top, h]) => {
        const row = el('div', 'hfrow', `top:${top}px;height:${h}px;padding:0 ${m.r * MM}px 0 ${m.l * MM}px`);
        ['L', 'C', 'R'].forEach(s => { const c = el('span', 'hf' + s, '', slots[z][s]); c.dir = 'auto'; row.appendChild(c); });
        hf.appendChild(row);
      });
      const b = st.border;
      if (b.style !== 'none') hf.appendChild(el('div', 'pgb', `left:${b.inset * MM}px;top:${k * g.S + b.inset * MM}px;width:${g.W - 2 * b.inset * MM}px;height:${g.H - 2 * b.inset * MM}px;border:${b.style === 'double' ? Math.max(3, b.width) : b.width}px ${b.style} ${b.color}`));
    }
    drawVRuler(g); sizeBox(g); drawHRuler();
  }
  function sizeBox(g) {
    g = g || geo(); const total = Math.max(pages * g.H + (pages - 1) * g.gap, page.offsetHeight);
    wrap.style.transform = `scale(${st.zoom})`; box.style.width = g.W * st.zoom + 'px'; box.style.height = total * st.zoom + 'px';
    document.body.classList.toggle('no-rulers', !st.rulers); $('#sizeStat').textContent = `${st.size} ${st.orient === 'portrait' ? 'Portrait' : 'Landscape'}`;
  }
  function drawVRuler(g) {
    vr.textContent = ''; const cm = 10 * MM;
    for (let k = 0; k < pages; k++) {
      vr.appendChild(el('b', 'vm', `top:${k * g.S}px;height:${st.m.t * MM}px`));
      vr.appendChild(el('b', 'vm', `top:${k * g.S + g.H - st.m.b * MM}px;height:${st.m.b * MM}px`));
      for (let y = 0; y * cm < g.H; y++) vr.appendChild(el('i', 'vt', `top:${k * g.S + y * cm}px`, y ? y : ''));
    }
  }
  function drawHRuler() {                                   // fixed bar above the canvas; follows the page when zoomed or scrolled
    const g = geo(), z = st.zoom, left = box.getBoundingClientRect().left - hr.getBoundingClientRect().left, cm = 10 * MM * z;
    hr.textContent = '';
    hr.appendChild(el('b', 'hm', `left:${left}px;width:${st.m.l * MM * z}px`));
    hr.appendChild(el('b', 'hm', `left:${left + (g.W - st.m.r * MM) * z}px;width:${st.m.r * MM * z}px`));
    for (let x = 0; x * cm < g.W * z; x++) hr.appendChild(el('i', 'ht', `left:${left + x * cm}px`, x ? x : ''));
  }

  // ---- Real thumbnails: each is a scaled copy of the actual document, showing that page ----
  function thumbs() {
    const g = geo(), tw = 96, s = tw / g.W, cap = Math.min(pages, 40); list.textContent = '';      // big documents: only the first 40 thumbnails
    for (let k = 0; k < cap; k++) {
      const t = el('div', 'thumb' + (k === cur ? ' active' : '')), win = el('div', 'thumb-page', `width:${tw}px;height:${g.H * s}px`);
      const c = wrap.cloneNode(true);
      [c, ...c.querySelectorAll('[id]')].forEach(n => n.removeAttribute('id'));      // avoid duplicate ids
      c.querySelectorAll('[contenteditable]').forEach(n => n.removeAttribute('contenteditable'));
      const v = c.querySelector('.vr'); if (v) v.remove();
      c.style.cssText = `position:absolute;left:0;top:0;width:${g.W}px;transform-origin:0 0;transform:scale(${s}) translateY(${-k * g.S}px)`;
      win.appendChild(c); t.appendChild(win); t.appendChild(el('span', '', '', 'Page ' + (k + 1)));
      t.dataset.p = k; t.onclick = () => goTo(k); list.appendChild(t);
    }
    if (pages > cap) list.appendChild(el('p', 'hint', `Thumbnails are shown for the first ${cap} of ${pages} pages.`));
  }
  function goTo(k) { const g = geo(); canvas.scrollTo({ top: box.offsetTop + k * g.S * st.zoom - 8, behavior: 'smooth' }); }
  function updateCur() {
    const g = geo(), y = (canvas.scrollTop + canvas.clientHeight / 3 - box.offsetTop) / st.zoom;
    cur = Math.min(pages - 1, Math.max(0, Math.floor(y / g.S)));
    $('#pageStat').textContent = `Page ${cur + 1} of ${pages}`;
    $$('.thumb').forEach(t => t.classList.toggle('active', +t.dataset.p === cur)); drawHRuler();
  }
  const reflow = () => { paginate(); draw(); updateCur(); };
  const soon = () => { clearTimeout(t1); t1 = setTimeout(reflow, 120); clearTimeout(t2); t2 = setTimeout(thumbs, 500); };
  const now = () => { reflow(); thumbs(); };

  // ---- Page operations ----
  function setCaret(p) { const r = document.createRange(), s = getSelection(); r.setStart(p, 0); r.collapse(true); s.removeAllRanges(); s.addRange(r); page.focus(); }
  function pageBreak() {
    E.restore(); const r = E.getSaved(); let b = r ? r.startContainer : null;
    while (b && b.parentNode !== page) b = b.parentNode;
    b = b || page.lastElementChild; b.insertAdjacentHTML('afterend', '<p class="qpb"><br></p>' + EMPTY);
    setCaret(b.nextElementSibling.nextElementSibling); now();
  }
  // Remove the page break at/next to the cursor
  const isBrk = n => n && n.classList && n.classList.contains('qpb');
  const topOf = n => { while (n && n.parentNode !== page) n = n.parentNode; return n; };
  function dropBreak(q) {
    const keep = q.nextElementSibling || q.previousElementSibling; q.remove();
    if (!page.children.length) page.innerHTML = EMPTY; else if (keep) setCaret(keep);
    now();
  }
  function removeBreak() {
    E.restore(); const r = E.getSaved(), b = r ? topOf(r.startContainer) : null;
    const q = isBrk(b) ? b : b && isBrk(b.previousElementSibling) ? b.previousElementSibling : b && isBrk(b.nextElementSibling) ? b.nextElementSibling : null;
    if (!q) return say('Put the cursor on the first line after the page break (or on the line just before it)');
    dropBreak(q);
  }
  // Backspace at the start of a paragraph (or Delete at its end) removes the break next to it
  page.addEventListener('keydown', e => {
    if (e.key !== 'Backspace' && e.key !== 'Delete') return;
    const s = getSelection(); if (!s.rangeCount || !s.isCollapsed) return;
    const b = topOf(s.anchorNode); if (!b) return;
    if (isBrk(b)) { e.preventDefault(); return dropBreak(b); }
    const r = document.createRange(); r.selectNodeContents(b);
    if (e.key === 'Backspace') { r.setEnd(s.anchorNode, s.anchorOffset); if (!r.toString() && isBrk(b.previousElementSibling)) { e.preventDefault(); dropBreak(b.previousElementSibling); } }
    else { r.setStart(s.anchorNode, s.anchorOffset); if (!r.toString() && isBrk(b.nextElementSibling)) { e.preventDefault(); dropBreak(b.nextElementSibling); } }
  });
  function addPage() { page.insertAdjacentHTML('beforeend', '<p class="qpb"><br></p>' + EMPTY); setCaret(page.lastElementChild); now(); goTo(pages - 1); }
  function delPage() {
    const g = geo(), bl = [...page.children].filter(b => Math.floor(b.offsetTop / g.S) === cur);
    if (!bl.length) return say('Nothing to delete on this page');
    if (!confirm(`Delete page ${cur + 1} and everything on it?`)) return;
    bl.forEach(b => b.remove()); if (!page.children.length) page.innerHTML = EMPTY; now();
  }
  function setZoom(z) {
    st.zoom = Math.min(2, Math.max(0.25, z)); const zs = $('#zoomSel');
    if (![...zs.options].some(o => +o.value === st.zoom)) zs.add(new Option(Math.round(st.zoom * 100) + '%', st.zoom));
    zs.value = st.zoom; sizeBox(); drawHRuler();
  }
  function fitWidth() { const g = geo(); setZoom((canvas.clientWidth - 24) / g.W); }       // page exactly as wide as the screen
  function fit(multi) { const g = geo(); setZoom(multi ? 0.5 : Math.min((canvas.clientWidth - 56) / g.W, (canvas.clientHeight - 40) / g.H)); }

  // ---- Controls ----
  const num = (id, d) => { const v = parseFloat($(id).value); return isNaN(v) ? d : v; };
  function applySize(v) {
    st.size = v; if (SIZES[v]) [st.w, st.h] = SIZES[v];
    if (v === 'Custom') { $('#setupModal').hidden = false; fillSetup(); }
    now();
  }
  $('#pgSize').onchange = e => applySize(e.target.value);
  $('#pgOrient').onchange = e => { st.orient = e.target.value; now(); };
  $('#pgCols').onchange = e => { st.cols = +e.target.value; now(); };
  $('#zoomSel').onchange = e => setZoom(+e.target.value);
  function fillSetup() {
    $('#mT').value = st.m.t; $('#mB').value = st.m.b; $('#mL').value = st.m.l; $('#mR').value = st.m.r;
    $('#cW').value = st.w; $('#cH').value = st.h; $('#bStyle').value = st.border.style; $('#bColor').value = st.border.color; $('#bInset').value = st.border.inset;
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-open="setupModal"]')) fillSetup();
    if (e.target.closest('[data-open="hfModal"]')) { $('#hText').value = st.hdr; $('#fText').value = st.ftr; $('#numPos').value = st.num; $('#numFmt').value = st.numFmt; } });
  $('#setupApply').onclick = () => {
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    st.m = { t: clamp(num('#mT', 25), 0, 100), b: clamp(num('#mB', 25), 0, 100), l: clamp(num('#mL', 25), 0, 100), r: clamp(num('#mR', 25), 0, 100) };
    if (st.size === 'Custom') { st.w = clamp(num('#cW', 210), 50, 1000); st.h = clamp(num('#cH', 297), 50, 1000); }
    const g = geo(); if (st.m.t + st.m.b > g.H / MM - 20 || st.m.l + st.m.r > g.W / MM - 20) { st.m = { t: 25, b: 25, l: 25, r: 25 }; say('Margins were too big for this page, so they were reset'); }
    st.border = { style: $('#bStyle').value, color: $('#bColor').value, inset: clamp(num('#bInset', 10), 2, 40), width: 2 };
    $('#setupModal').hidden = true; now();
  };
  $('#hfApply').onclick = () => { st.hdr = $('#hText').value; st.ftr = $('#fText').value; st.num = $('#numPos').value; st.numFmt = $('#numFmt').value; $('#hfModal').hidden = true; now(); };
  document.addEventListener('mousedown', e => { if (e.target.closest('[data-pl]')) e.preventDefault(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-pl]'); if (!b) return;
    ({ fitwidth: fitWidth, pagebreak: pageBreak, rmbreak: removeBreak, addpage: addPage, delpage: delPage, single: () => fit(false), multi: () => fit(true),
       rulers: () => { st.rulers = !st.rulers; sizeBox(); drawHRuler(); },
       portrait: () => { st.orient = 'portrait'; $('#pgOrient').value = 'portrait'; now(); },
       landscape: () => { st.orient = 'landscape'; $('#pgOrient').value = 'landscape'; now(); } })[b.dataset.pl]();
  });
  page.addEventListener('input', soon); page.addEventListener('load', soon, true);
  canvas.addEventListener('scroll', updateCur, { passive: true }); addEventListener('resize', drawHRuler);
  if (document.fonts) document.fonts.ready.then(soon);
  window.QalamPage = { setZoom, fitWidth, getGeo: () => Object.assign(geo(), { pages }), getState: () => JSON.parse(JSON.stringify(st)), setState: s => { Object.assign(st, s); now(); } };
  now();
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['page-layout.js'] = 3; }   // lets selfcheck.js know this file loaded without errors
