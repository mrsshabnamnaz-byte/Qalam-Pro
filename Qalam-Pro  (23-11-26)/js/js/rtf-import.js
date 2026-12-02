// rtf-import.js – reads RTF (text, paragraphs, bold/italic/underline, alignment, direction, \uN Unicode, \'hh with Windows-1252/1256).
// Pure code (no DOM) so it can be tested. Fonts, sizes, colours, tables and images are NOT imported (reported as warnings).
const RtfImport = (function () {
  const SKIP = /^\\\*|^\\(fonttbl|colortbl|stylesheet|info|pict|header|footer|headerl|headerr|footerl|footerr|footnote|generator|object|private|themedata|datastore|listtable|listoverridetable|rsidtbl)\b/;
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const dec = {}; const decoder = cp => dec[cp] || (dec[cp] = new TextDecoder(cp === 1256 ? 'windows-1256' : 'windows-1252'));

  // True when text looks like wrongly-decoded legacy text (mojibake) instead of a real language
  function looksCorrupted(t) {
    const arab = (t.match(/[\u0600-\u06FF]/g) || []).length, ext = (t.match(/[\u0080-\u00FF]/g) || []).length, bad = (t.match(/\uFFFD/g) || []).length;
    const flat = t.replace(/\s/g, ''), freq = {}; let top = 0; for (const c of flat) top = Math.max(top, freq[c] = (freq[c] || 0) + 1);
    return bad > 0 || (flat.length > 20 && (top > 0.35 * flat.length || (arab === 0 && ext > 0.3 * flat.length)));   // damaged: same letter repeated, or mostly Latin-1 symbols
  }
  // Is this really an RTF file? (it must start with {\rtf)
  const isRtf = s => /^\s*\{\\rtf/.test(s.slice(0, 64));
  // Does this look like binary data instead of text? (zero bytes, or many 0xFF / control bytes). UTF-16 text with a BOM is allowed.
  function isBinary(u) {
    const n = Math.min(u.length, 8192); if (!n) return false; if ((u[0] === 0xFF && u[1] === 0xFE) || (u[0] === 0xFE && u[1] === 0xFF)) return false;
    let bad = 0; for (let i = 0; i < n; i++) { const b = u[i]; if (b === 0 || b === 0xFF || (b < 9) || (b > 13 && b < 32)) bad++; }
    return bad > 0.005 * n;
  }

  function parse(src) {
    const warn = new Set(), paras = []; let cp = 1252, i = 0, st = { b: 0, i: 0, u: 0, skip: false, uc: 1 }, stack = [], skipN = 0, buf = '';
    let cur = { align: '', rtl: null, runs: [] };
    const flush = () => { if (buf) { cur.runs.push({ t: buf, b: st.b, i: st.i, u: st.u }); buf = ''; } };
    const endPara = () => { flush(); paras.push(cur); cur = { align: cur.align, rtl: cur.rtl, runs: [] }; };
    const byte = n => { if (cp !== 1252 && cp !== 1256) warn.add('This RTF uses code page ' + cp + ', which is not supported; letters may be wrong.'); return decoder(cp).decode(new Uint8Array([n])); };
    function control(w, v) {
      if (st.skip) return;
      switch (w) {
        case 'par': endPara(); break; case 'line': buf += '\u2028'; break; case 'tab': buf += '\u00a0\u00a0\u00a0\u00a0'; break;
        case 'u': buf += String.fromCharCode(v < 0 ? v + 65536 : v); skipN = st.uc; break; case 'uc': st.uc = v; break; case 'ansicpg': cp = v; break;
        case 'pard': cur.align = ''; cur.rtl = null; break; case 'qc': cur.align = 'center'; break; case 'qr': cur.align = 'right'; break; case 'ql': cur.align = 'left'; break; case 'qj': cur.align = 'justify'; break;
        case 'rtlpar': cur.rtl = true; break; case 'ltrpar': cur.rtl = false; break;
        case 'b': flush(); st.b = v === 0 ? 0 : 1; break; case 'i': flush(); st.i = v === 0 ? 0 : 1; break;
        case 'ul': flush(); st.u = v === 0 ? 0 : 1; break; case 'ulnone': flush(); st.u = 0; break; case 'plain': flush(); st.b = st.i = st.u = 0; break;
        case 'trowd': warn.add('Tables in the RTF were imported as plain paragraphs.'); break;
        case 'fs': case 'cf': case 'highlight': warn.add('Fonts, font sizes and colours are not imported from RTF.'); break;
      }
    }
    while (i < src.length) {
      const ch = src[i];
      if (ch === '{') { flush(); stack.push(Object.assign({}, st)); i++; const h = src.slice(i, i + 24); if (SKIP.test(h)) { st.skip = true; if (/^\\pict/.test(h)) warn.add('Pictures in the RTF were skipped.'); } continue; }
      if (ch === '}') { flush(); st = stack.pop() || st; i++; continue; }
      if (ch === '\\') {
        const n = src[i + 1];
        if (n === "'") { const hex = parseInt(src.substr(i + 2, 2), 16); i += 4; if (skipN) skipN--; else if (!st.skip) buf += byte(hex); continue; }
        if (n === '\\' || n === '{' || n === '}') { i += 2; if (!st.skip) buf += n; continue; }
        if (n === '~') { i += 2; if (!st.skip) buf += '\u00a0'; continue; }
        if (n === '*' || n === '-' || n === '_' || n === '|' || n === ':') { i += 2; continue; }
        const m = /^\\([a-zA-Z]+)(-?\d+)? ?/.exec(src.slice(i, i + 40)); if (!m) { i++; continue; }
        i += m[0].length; control(m[1], m[2] === undefined ? null : +m[2]); continue;
      }
      if (ch === '\r' || ch === '\n') { i++; continue; }
      if (skipN) { skipN--; i++; continue; }
      if (!st.skip) buf += ch; i++;
    }
    if (buf || cur.runs.length) endPara();
    const text = paras.map(p => p.runs.map(r => r.t).join('')).join('\n');
    const html = paras.map(p => {
      const inner = p.runs.map(r => { let s = esc(r.t).replace(/\u2028/g, '<br>'); if (r.u) s = `<u>${s}</u>`; if (r.i) s = `<i>${s}</i>`; if (r.b) s = `<b>${s}</b>`; return s; }).join('') || '<br>';
      return `<p dir="${p.rtl === null ? 'auto' : p.rtl ? 'rtl' : 'ltr'}"${p.align ? ` style="text-align:${p.align}"` : ''}>${inner}</p>`;
    }).join('');
    return { html, text, warnings: [...warn], corrupted: looksCorrupted(text), paragraphs: paras.length };
  }
  return { parse, looksCorrupted, isRtf, isBinary };
})();
if (typeof module !== 'undefined') module.exports = RtfImport;
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['rtf-import.js'] = 1; }   // lets selfcheck.js know this file loaded without errors
