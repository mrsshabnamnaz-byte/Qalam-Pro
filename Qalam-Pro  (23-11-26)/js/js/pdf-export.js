// pdf-export.js – Print Preview, Print / Save as PDF (browser engine = correct Urdu/Sindhi shaping), TXT and DOCX export
(function () {
  const $ = (s, r = document) => r.querySelector(s), say = m => window.QalamUI && QalamUI.say(m);
  const QF = () => window.QalamFiles, area = $('#printArea'), bar = $('#printBar'), MM = 96 / 25.4;
  const safe = () => (QF().getCur().title.replace(/[\\\/:*?"<>|]+/g, '_').trim() || 'document');
  function download(blob, name) { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); say('Downloaded ' + name); }

  // "1-3,5" -> [0,1,2,4] (zero-based); null if it is not a valid range
  function parseRange(s, n) {
    s = s.trim(); if (!s || /^all$/i.test(s)) return [...Array(n).keys()]; const set = new Set();
    for (const part of s.split(',')) { const m = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(part); if (!m) return null; const a = +m[1], b = m[2] ? +m[2] : a; if (a < 1 || b < a || b > n) return null; for (let k = a; k <= b; k++) set.add(k - 1); }
    return [...set].sort((x, y) => x - y);
  }
  // Every printed page is a window onto a copy of the real document (same fonts, text shaping, header, footer, border).
  function build() {
    const g = QalamPage.getGeo(), r = parseRange($('#prRange').value, g.pages);
    if (!r) { say('Page range must look like 1-3,5 and stay between 1 and ' + g.pages); return false; }
    area.textContent = ''; $('#pageRule').textContent = `@page{size:${(g.W / MM).toFixed(2)}mm ${(g.H / MM).toFixed(2)}mm;margin:0}`;
    r.forEach(k => {
      const pp = document.createElement('div'); pp.className = 'pp'; pp.style.cssText = `width:${g.W}px;height:${g.H}px`;
      const c = $('#zoomWrap').cloneNode(true); [c, ...c.querySelectorAll('[id]')].forEach(n => n.removeAttribute('id'));
      c.querySelectorAll('[contenteditable]').forEach(n => n.removeAttribute('contenteditable')); const v = c.querySelector('.vr'); if (v) v.remove();
      c.style.cssText = `position:absolute;left:0;top:${-k * g.S}px;width:${g.W}px;transform:none`; pp.appendChild(c); area.appendChild(pp);
    });
    $('#prInfo').textContent = r.length + ' page(s)'; return true;
  }
  async function openPreview(hint) {
    await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);   // never wait forever for slow fonts
    $('#prRange').value = ''; if (!build()) return;
    $('#prHint').textContent = hint; area.classList.add('show'); bar.hidden = false; area.style.paddingTop = bar.offsetHeight + 16 + 'px';     // pages start below the top bar (it is taller on phones)
  }
  function closePreview() { area.classList.remove('show'); bar.hidden = true; area.textContent = ''; }
  let oldTitle = document.title;
  $('#prPrint').onclick = () => { oldTitle = document.title; document.title = safe(); window.print(); };   // the PDF file name comes from the title
  addEventListener('afterprint', () => { document.title = oldTitle; });
  $('#prRange').onchange = build; $('#prClose').onclick = closePreview;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !bar.hidden) closePreview(); });

  async function exportDocx() {
    if (!window.docx) return alert('The Word library could not be loaded (it needs internet). Reload the page and try again.');
    const tpl = document.createElement('template'); tpl.innerHTML = QF().capture().html; const box = tpl.content;     // inert copy: nothing in it can run
    const { doc, warnings } = DocxExport.build(window.docx, box, QalamPage.getState());
    download(await window.docx.Packer.toBlob(doc), safe() + '.docx');
    QalamImport.report({ title: 'Export to Word (.docx)', ok: ['Text with bold, italic, underline, strikethrough, font names, sizes, colours and highlight', 'Urdu/Sindhi right-to-left paragraphs and alignment', 'Tables, images (PNG/JPEG/GIF), page breaks, bullet lists',
      'Page size, orientation, margins, columns, page border, header, footer and page numbers'], warn: warnings.concat(['Fonts are not embedded: the computer that opens the file needs the same fonts.', 'Line breaks and spacing can differ slightly from Qalam Pro.']),
      note: 'This file was checked by reading its Word XML, but I have not opened it in Microsoft Word. Please open it and tell me if anything looks wrong.' });
  }
  function exportTxt() {
    const t = $('#page1').innerText.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    download(new Blob(['\uFEFF' + t], { type: 'text/plain;charset=utf-8' }), safe() + '.txt');   // UTF-8 with BOM so Notepad shows Urdu correctly
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-out]'); if (!b) return;
    ({ print: () => openPreview('Check the pages, then click “Print / Save as PDF”.'), preview: () => openPreview('This is how the pages will print.'),
       pdf: () => openPreview('To make a PDF: click “Print / Save as PDF”, then choose “Save as PDF” as the printer.'), docx: exportDocx, txt: exportTxt })[b.dataset.out]();
  });
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['pdf-export.js'] = 3; }   // lets selfcheck.js know this file loaded without errors
