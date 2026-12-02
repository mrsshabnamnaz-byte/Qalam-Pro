// docx-export.js – turns the editor's HTML into a Word (.docx) document using the "docx" library (passed in as D).
// Handles paragraphs, bold/italic/underline/strike/sub/superscript, font name, size, colour, highlight, alignment, RTL, lists (basic),
// tables, images, page breaks, page size/orientation/margins, columns, header/footer with page numbers, page border.
const DocxExport = (function () {
  const TW = 56.6929, RTL = /[\u0590-\u08FF\uFB50-\uFEFF]/;
  const hex = c => { if (!c) return null; c = c.trim(); let m = /^#([0-9a-f]{6})$/i.exec(c); if (m) return m[1].toUpperCase(); m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(c); if (m) return (m[1] + m[1] + m[2] + m[2] + m[3] + m[3]).toUpperCase();
    const r = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c); return r ? [r[1], r[2], r[3]].map(n => (+n).toString(16).padStart(2, '0')).join('').toUpperCase() : null; };
  const isRtl = el => { const d = (el.getAttribute('dir') || 'auto').toLowerCase(); if (d === 'rtl') return true; if (d === 'ltr') return false;
    const m = /[A-Za-z\u0590-\u08FF]/.exec(el.textContent || ''); return !!m && RTL.test(m[0]); };

  // Width/height of a PNG, GIF or JPEG read straight from its bytes (so "keep shape" pictures keep their shape in Word)
  function imgSize(u, t) {
    try {
      if (t === 'png') return { w: ((u[16] << 24) | (u[17] << 16) | (u[18] << 8) | u[19]) >>> 0, h: ((u[20] << 24) | (u[21] << 16) | (u[22] << 8) | u[23]) >>> 0 };
      if (t === 'gif') return { w: u[6] | (u[7] << 8), h: u[8] | (u[9] << 8) };
      if (t === 'jpeg') for (let i = 2; i + 9 < u.length;) { if (u[i] !== 0xFF) { i++; continue; } const mk = u[i + 1]; if (mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) return { h: (u[i + 5] << 8) | u[i + 6], w: (u[i + 7] << 8) | u[i + 8] }; i += 2 + ((u[i + 2] << 8) | u[i + 3]); }
    } catch (e) {}
    return null;
  }
  function build(D, root, st) {
    const warn = new Set(), AT = D.AlignmentType;
    function runs(node, fmt, out) {
      node.childNodes.forEach(n => {
        if (n.nodeType === 3) { const t = n.nodeValue; if (!t) return; const rtl = RTL.test(t);
          out.push(new D.TextRun(Object.assign({ text: t }, fmt, rtl ? { rightToLeft: true, boldComplexScript: fmt.bold, italicsComplexScript: fmt.italics, sizeComplexScript: fmt.size } : {}))); return; }
        if (n.nodeType !== 1) return;
        const tag = n.tagName; if (tag === 'BR') return void out.push(new D.TextRun({ break: 1 }));
        if (tag === 'IMG') {
          const m = /^data:image\/(png|jpeg|gif);base64,(.+)$/.exec(n.getAttribute('src') || '');
          if (!m) { warn.add('An image that is not PNG/JPEG/GIF (or not embedded) was skipped.'); return; }
          const bin = atob(m[2]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
          const dim = imgSize(u, m[1]), nw = dim ? dim.w : n.naturalWidth || 0, nh = dim ? dim.h : n.naturalHeight || 0;
          let w = parseFloat(n.getAttribute('width')) || nw || 300, h = parseFloat(n.getAttribute('height')) || nh || 200;
          const sw = parseFloat(n.style && n.style.width), sh = parseFloat(n.style && n.style.height);          // size chosen with the Picture tab
          if (sw) { h = sh || (nw ? sw * nh / nw : sw * 0.667); w = sw; }
          if (w > 480) { h = h * 480 / w; w = 480; }
          out.push(new D.ImageRun({ data: u, type: m[1] === 'jpeg' ? 'jpg' : m[1], transformation: { width: Math.round(w), height: Math.round(h) } })); return;
        }
        const f = Object.assign({}, fmt), s = n.style || {};
        if (/^(B|STRONG)$/.test(tag)) f.bold = true; if (/^(I|EM)$/.test(tag)) f.italics = true; if (tag === 'U') f.underline = {};
        if (/^(S|STRIKE|DEL)$/.test(tag)) f.strike = true; if (tag === 'SUP') f.superScript = true; if (tag === 'SUB') f.subScript = true;
        if (s.fontFamily) f.font = s.fontFamily.replace(/["']/g, '').split(',')[0].trim();
        if (s.fontSize) { const m = /([\d.]+)(pt|px)/.exec(s.fontSize); if (m) f.size = Math.round((m[2] === 'pt' ? +m[1] : +m[1] * 0.75) * 2); }
        if (s.color && hex(s.color)) f.color = hex(s.color);
        if (s.backgroundColor && hex(s.backgroundColor)) f.shading = { type: D.ShadingType.CLEAR, fill: hex(s.backgroundColor), color: 'auto' };
        if (s.fontWeight === 'bold' || +s.fontWeight >= 600) f.bold = true; if (s.fontStyle === 'italic') f.italics = true;
        const td = s.textDecoration || s.textDecorationLine || ''; if (/underline/.test(td)) f.underline = {}; if (/line-through/.test(td)) f.strike = true;
        runs(n, f, out);
      });
    }
    function para(el, extra) {
      const kids = []; runs(el, {}, kids); const ta = (el.style && el.style.textAlign) || '', lh = parseFloat(el.style && el.style.lineHeight);
      return new D.Paragraph(Object.assign({ children: kids.length ? kids : [new D.TextRun('')], bidirectional: isRtl(el),
        alignment: { center: AT.CENTER, right: AT.RIGHT, left: AT.LEFT, justify: AT.JUSTIFIED }[ta], spacing: lh ? { line: Math.round(lh * 240) } : undefined }, extra));
    }
    function cellBorder(td) {                     // the cell's inline border, else the normal thin line
      const st = td.getAttribute('style') || '', m = /(?:^|;)\s*border\s*:\s*([^;]+)/i.exec(st);
      if (!m) return { style: D.BorderStyle.SINGLE, size: 6, color: '333333' };
      const v = m[1].trim(), w = /([\d.]+)(pt|px)/.exec(v); if (/^none|^0(\s|$)/i.test(v) || (w && +w[1] === 0)) return { style: D.BorderStyle.NONE, size: 0, color: 'auto' };
      const pt = w ? (w[2] === 'pt' ? +w[1] : +w[1] * 0.75) : 0.75, kind = (/(solid|dashed|dotted|double)/.exec(v) || [, 'solid'])[1];
      const c = hex((/(#[0-9a-f]{3,6}|rgba?\([^)]*\))/i.exec(v) || [])[1]) || '333333';
      return { style: { solid: D.BorderStyle.SINGLE, dashed: D.BorderStyle.DASHED, dotted: D.BorderStyle.DOTTED, double: D.BorderStyle.DOUBLE }[kind], size: Math.min(96, Math.max(2, Math.round(pt * 8))), color: c };
    }
    function cell(td) {
      const blocks = [...td.children].filter(c => /^(P|DIV)$/.test(c.tagName)), b = cellBorder(td), bg = hex(((/background(?:-color)?\s*:\s*([^;]+)/i.exec(td.getAttribute('style') || '')) || [])[1]);
      return new D.TableCell({ borders: { top: b, bottom: b, left: b, right: b }, shading: bg ? { type: D.ShadingType.CLEAR, fill: bg, color: 'auto' } : undefined, children: blocks.length ? blocks.map(b => para(b)) : [para(td)], width: { size: 100 / Math.max(1, td.parentNode.children.length), type: D.WidthType.PERCENTAGE } });
    }
    const kids = [];
    [...root.children].forEach(el => {
      const tag = el.tagName;
      if (el.classList.contains('qpb')) return void kids.push(new D.Paragraph({ children: [new D.PageBreak()] }));
      if (tag === 'TABLE') { kids.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, rows: [...el.rows].map(r => new D.TableRow({ children: [...r.cells].map(cell) })) })); kids.push(new D.Paragraph('')); return; }
      if (tag === 'UL' || tag === 'OL') { [...el.children].forEach((li, n) => kids.push(para(li, tag === 'UL' ? { bullet: { level: 0 } } : {}))); if (tag === 'OL') warn.add('Numbered lists were exported as bullets.'); return; }
      kids.push(para(el));
    });
    if (st.cols > 1) warn.add('Newspaper-style headings that span all columns (column-span) are not kept.');
    const land = st.orient === 'landscape', m = st.m, num = (pos, side) => st.num === pos + '-' + side;
    const cur = D.PageNumber.CURRENT, tot = D.PageNumber.TOTAL_PAGES;
    const numRun = () => new D.TextRun({ children: st.numFmt === 'page' ? ['Page ', cur] : st.numFmt === 'of' ? ['Page ', cur, ' of ', tot] : [cur] });
    function hf(text, zone) {
      const ps = [];
      if (text) ps.push(new D.Paragraph({ alignment: AT.CENTER, bidirectional: RTL.test(text), children: text.split(/(\{pages?\})/).map(x => x === '{page}' ? new D.TextRun({ children: [cur] }) : x === '{pages}' ? new D.TextRun({ children: [tot] }) : new D.TextRun({ text: x, rightToLeft: RTL.test(x) })) }));
      ['left', 'center', 'right'].forEach(side => { if (num(zone, side)) ps.push(new D.Paragraph({ alignment: { left: AT.LEFT, center: AT.CENTER, right: AT.RIGHT }[side], children: [numRun()] })); });
      return ps;
    }
    if (st.numFmt === 'ur' && st.num !== 'none') warn.add('Urdu-digit page numbers were exported as normal numbers.');
    const props = { page: { size: { width: Math.round(st.w * TW), height: Math.round(st.h * TW), orientation: land ? D.PageOrientation.LANDSCAPE : D.PageOrientation.PORTRAIT },
      margin: { top: Math.round(m.t * TW), bottom: Math.round(m.b * TW), left: Math.round(m.l * TW), right: Math.round(m.r * TW) } } };
    if (st.cols > 1) props.column = { count: st.cols, space: Math.round(10 * TW) };
    if (st.border && st.border.style !== 'none') {
      const b = { style: { solid: D.BorderStyle.SINGLE, double: D.BorderStyle.DOUBLE, dashed: D.BorderStyle.DASHED }[st.border.style], size: 12, color: (hex(st.border.color) || '000000'), space: 24 };
      props.page.borders = { pageBorderTop: b, pageBorderRight: b, pageBorderBottom: b, pageBorderLeft: b };
    }
    const sec = { properties: props, children: kids.length ? kids : [new D.Paragraph('')] };
    const hh = hf(st.hdr, 'header'), ff = hf(st.ftr, 'footer'); if (hh.length) sec.headers = { default: new D.Header({ children: hh }) }; if (ff.length) sec.footers = { default: new D.Footer({ children: ff }) };
    return { doc: new D.Document({ sections: [sec] }), warnings: [...warn] };
  }
  return { build };
})();
if (typeof module !== 'undefined') module.exports = DocxExport;
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['docx-export.js'] = 4; }   // lets selfcheck.js know this file loaded without errors
