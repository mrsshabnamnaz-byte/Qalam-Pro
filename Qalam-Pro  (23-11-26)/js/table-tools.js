// table-tools.js – Phase 10c: table borders (thickness, style, colour), rows/columns, cell shading, delete table
// Everything is written as inline styles on the cells, so it is saved in .qalam files, shown in Print Preview/PDF and exported to Word.
(function () {
  const $ = (s, r = document) => r.querySelector(s), page = $('#page1'), E = window.QalamEditor, say = m => window.QalamUI && QalamUI.say(m);
  const EMPTY = '<p dir="auto"><br></p>';
  const cellOf = n => { const el = n && (n.nodeType === 1 ? n : n.parentElement), c = el && el.closest('td,th'); return c && page.contains(c) ? c : null; };
  const cellAtCaret = () => { const r = E.getSaved(); return r ? cellOf(r.startContainer) : null; };
  const changed = () => page.dispatchEvent(new Event('input', { bubbles: true }));    // re-measure pages, mark the document as changed
  const rowsOf = t => [...t.rows];

  // Which cells does the choice apply to?
  function targets(td, scope) {
    const tr = td.parentElement, table = tr.closest('table');
    if (scope === 'cell') return [td]; if (scope === 'row') return [...tr.cells];
    if (scope === 'col') return rowsOf(table).map(r => r.cells[td.cellIndex]).filter(Boolean);
    return rowsOf(table).flatMap(r => [...r.cells]);
  }
  function borderValue(w, st, col) { if (+parseFloat(w) === 0) return '0pt solid ' + col; /* 'no border' = zero width: works the same in every browser */ let wid = parseFloat(w); if (st === 'double' && wid < 3) wid = 3; return `${wid}pt ${st} ${col}`; }
  function applyBorder(td, scope, w, st, col) { const v = borderValue(w, st, col); targets(td, scope).forEach(c => { c.style.border = v; }); changed(); }
  function shade(td, scope, col) { targets(td, scope).forEach(c => { c.style.backgroundColor = col || ''; }); changed(); }
  const fresh = ref => { const c = ref.cloneNode(false); c.removeAttribute('colspan'); c.removeAttribute('rowspan'); c.innerHTML = '<br>'; return c; };   // keeps the border style of its neighbour
  function addRow(td, after) { const tr = td.parentElement, nr = tr.cloneNode(false); [...tr.cells].forEach(c => nr.appendChild(fresh(c))); tr.parentNode.insertBefore(nr, after ? tr.nextSibling : tr); changed(); return nr.cells[Math.min(td.cellIndex, nr.cells.length - 1)]; }
  function addCol(td, after) {
    const table = td.closest('table'), idx = td.cellIndex + (after ? 1 : 0); let focus = null;
    rowsOf(table).forEach(r => { const ref = r.cells[Math.min(td.cellIndex, r.cells.length - 1)]; if (!ref) return; const c = fresh(ref); r.insertBefore(c, r.cells[idx] || null); if (r === td.parentElement) focus = c; });
    changed(); return focus;
  }
  function delTable(td) { const t = td.closest('table'); t.remove(); if (!page.children.length) page.innerHTML = EMPTY; changed(); return null; }
  function delRow(td) { const tr = td.parentElement, t = tr.closest('table'); if (t.rows.length === 1) return delTable(td); const nx = tr.nextElementSibling || tr.previousElementSibling, i = Math.min(td.cellIndex, nx.cells.length - 1); tr.remove(); changed(); return nx.cells[i]; }
  function delCol(td) {
    const row = td.parentElement, t = row.closest('table'), i = td.cellIndex; if (row.cells.length === 1) return delTable(td);
    rowsOf(t).forEach(r => { if (r.cells[i]) r.cells[i].remove(); }); changed(); return row.cells[Math.min(i, row.cells.length - 1)];
  }
  window.QalamTable = { applyBorder, shade, addRow, addCol, delRow, delCol, delTable, borderValue };

  // ---- Buttons on the "Table" ribbon tab ----
  function setCaret(c) { if (!c) return; const r = document.createRange(), s = getSelection(); r.setStart(c, 0); r.collapse(true); s.removeAllRanges(); s.addRange(r); page.focus(); }
  function onCell(fn) { const td = cellAtCaret(); if (!td) return say('Click inside a table first, then use the Table tab'); setCaret(fn(td)); }
  const val = id => $(id).value;
  const borderNow = () => onCell(td => { applyBorder(td, val('#tbScope'), val('#tbWidth'), val('#tbStyle'), val('#tbColor')); return null; });
  const ACT = {
    rowAbove: td => addRow(td, false), rowBelow: td => addRow(td, true), rowDel: td => delRow(td), colLeft: td => addCol(td, false), colRight: td => addCol(td, true), colDel: td => delCol(td),
    shade: td => { shade(td, val('#tbScope'), val('#tbShade')); return null; }, unshade: td => { shade(td, val('#tbScope'), ''); return null; },
    del: td => (confirm('Delete this whole table?') ? delTable(td) : null)
  };
  document.addEventListener('mousedown', e => { if (e.target.closest('[data-tb]')) e.preventDefault(); });      // keep the cursor inside the table
  document.addEventListener('click', e => { const b = e.target.closest('[data-tb]'); if (b) { if (b.dataset.tb === 'border') borderNow(); else onCell(ACT[b.dataset.tb]); } });
  ['#tbWidth', '#tbStyle', '#tbColor'].forEach(id => $(id).addEventListener('change', borderNow));
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['table-tools.js'] = 1; }   // lets selfcheck.js know this file loaded without errors
