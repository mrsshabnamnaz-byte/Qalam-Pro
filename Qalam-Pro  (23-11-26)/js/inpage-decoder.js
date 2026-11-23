// inpage-decoder.js – reads the TEXT of an InPage (.inp) file.
// What this is based on: ONE real file (a school syllabus) read and checked by eye. So it is a careful first version, not a guarantee.
//  * The file is an OLE container with a stream "InPage100".
//  * Text is a chain of records: [type][4-byte length][data], data = pairs (prefix, code). Length counts the data bytes + 1. Byte 09 alone = Tab.
//  * Prefix 04 = Urdu (Noori Nastaliq) text: one code per LETTER (not per shape). Other prefixes (e.g. 05 = Arabic font) use other tables: NOT converted.
//  * Digits are stored in reverse order; the yeh codes and hamza need small rules (see below).
// Not read at all: fonts, sizes, bold/italic, alignment, tables, pictures, page set-up, headers/footers.
const InpageDecoder = (function () {
  const MAP = { 0x20: ' ', 0x81: 'ا', 0x82: 'ب', 0x83: 'پ', 0x84: 'ت', 0x85: 'ٹ', 0x86: 'ث', 0x87: 'ج', 0x88: 'چ', 0x89: 'ح', 0x8a: 'خ', 0x8b: 'د', 0x8c: 'ڈ', 0x8d: 'ذ', 0x8e: 'ر', 0x8f: 'ڑ',
    0x90: 'ز', 0x91: 'ژ', 0x92: 'س', 0x93: 'ش', 0x94: 'ص', 0x95: 'ض', 0x96: 'ط', 0x97: 'ظ', 0x98: 'ع', 0x99: 'غ', 0x9a: 'ف', 0x9b: 'ق', 0x9c: 'ک', 0x9d: 'گ', 0x9e: 'ل', 0x9f: 'م',
    0xa0: 'ن', 0xa1: 'ں', 0xa2: 'و', 0xa3: 'ء', 0xa4: 'ی', 0xa5: 'ے', 0xa6: 'ہ', 0xa7: 'ھ', 0xaa: '\u0650', 0xab: '\u064E', 0xac: '\u064F', 0xad: '\u0651', 0xae: '\u0611', 0xb1: '\u0652',
    0xb3: '\u0653', 0xb9: 'ۃ', 0xbf: '\u0654', 0xbd: '\u0670', 0xe1: '۔', 0xe2: '–', 0xe9: ':', 0xed: '،', 0xf3: ':', 0xf6: 'ﷺ', 0xfd: ')', 0xfe: '(', 0xf7: '', 0xff: ' ', 0x09: '\t' };
  for (let k = 0; k < 10; k++) MAP[0xd0 + k] = '۰۱۲۳۴۵۶۷۸۹'[k];
  const isDigit = c => c >= 0xd0 && c <= 0xd9, isYeh = c => c === 0xa4 || c === 0xa5;
  const BREAK = new Set([0x20, 0x09, 0xe1, 0xe2, 0xe9, 0xed, 0xf3, 0xfd, 0xfe, 0xff]);          // space, tab, punctuation: end of a word
  const u32 = (d, i) => (d[i] | (d[i + 1] << 8) | (d[i + 2] << 16) | (d[i + 3] << 24)) >>> 0;

  // data bytes of one record -> runs of {prefix, codes}. Returns null if it is not made of pairs/tabs.
  function tokens(data) {
    const runs = []; let cur = null;
    for (let j = 0; j < data.length;) {
      if (data[j] === 0x09) { if (!cur || cur.prefix !== 4) { cur = { prefix: 4, codes: [] }; runs.push(cur); } cur.codes.push(0x09); j++; continue; }
      const p = data[j], c = data[j + 1]; if (j + 1 >= data.length || p < 1 || p > 0x1f || c === undefined || c < 0x20) return null;
      if (!cur || cur.prefix !== p) { cur = { prefix: p, codes: [] }; runs.push(cur); } cur.codes.push(c); j += 2;
    }
    return runs;
  }
  // From offset `start`: [type][u32 length][length-1 data bytes] ... while it stays valid
  function chain(d, start) {
    const recs = []; let i = start;
    while (i + 5 <= d.length) {
      const t = d[i], n = u32(d, i + 1); if (t !== 0x0d && !(t === 0 && recs.length === 0)) break;
      const len = Math.max(n - 1, 0); if (i + 5 + len > d.length) break;
      const runs = tokens(d.subarray(i + 5, i + 5 + len)); if (!runs) break;
      recs.push(runs); i += 5 + len;
    }
    return recs;
  }
  function findText(d) {                                       // the longest valid chain of records in the stream
    let best = [], bestLetters = 0;
    for (let i = 0; i + 5 < d.length; i++) {
      if ((d[i] !== 0x0d && d[i] !== 0x00) || d[i + 3] !== 0 || d[i + 4] !== 0) continue;
      const recs = chain(d, i); if (recs.length < 3) continue;
      const letters = recs.reduce((a, r) => a + r.reduce((b, x) => b + x.codes.length, 0), 0);
      if (letters > bestLetters) { best = recs; bestLetters = letters; i += 4; }
    }
    return best;
  }

  // codes of one Urdu run -> text. Rules: digit runs reversed; ے in the middle of a word is ی; ء before a yeh is ئ.
  function urdu(codes, unknown) {
    const c = codes.slice(), out = [];
    for (let i = 0; i < c.length; i++) {                      // reverse each run of digits
      if (!isDigit(c[i])) continue; let j = i; while (j < c.length && isDigit(c[j])) j++; const seg = c.slice(i, j).reverse(); for (let k = 0; k < seg.length; k++) c[i + k] = seg[k]; i = j - 1;
    }
    for (let i = 0; i < c.length; i++) {
      let x = c[i]; const atEnd = i + 1 >= c.length || BREAK.has(c[i + 1]);
      if (x === 0xa5 && !atEnd) x = 0xa4;                     // ے only at the end of a word; inside a word it is ی
      if (x === 0xa3 && !atEnd && i > 0 && !BREAK.has(c[i - 1]) && !isDigit(c[i - 1])) { out.push('ئ'); continue; }      // ء inside a word is the yeh-with-hamza ئ (فائدہ، برائے، موبائل)
      if (MAP[x] !== undefined) out.push(MAP[x]); else { unknown[x] = (unknown[x] || 0) + 1; out.push('⟦' + x.toString(16) + '⟧'); }
    }
    return out.join('').replace(/\u06cc\u0654/g, '\u0626').normalize('NFC');                      // alif + madda mark -> آ, ی + hamza mark -> ئ
  }

  // Whole .inp stream -> paragraphs + a report of what could not be converted
  function decode(stream) {
    const recs = findText(stream), unknown = {}, notConverted = {}; let letters = 0;
    const paragraphs = recs.map(runs => runs.map(r => {
      if (r.prefix === 4) { letters += r.codes.length; return urdu(r.codes, unknown); }
      notConverted[r.prefix] = (notConverted[r.prefix] || 0) + r.codes.length; return '⟦other-font text: ' + r.codes.length + ' letters, not converted⟧';
    }).join(''));
    return { paragraphs, letters, unknown, notConverted };
  }
  // paragraphs -> HTML for the editor (Urdu paragraphs run right-to-left)
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function toHtml(paragraphs) {
    return paragraphs.map(t => {
      if (!t.trim()) return '<p dir="auto"><br></p>';
      const s = esc(t).replace(/\t/g, '\u00a0\u00a0\u00a0\u00a0').replace(/ {2,}/g, m => ' ' + '\u00a0'.repeat(m.length - 1));
      return `<p dir="${/[\u0600-\u06FF]/.test(t) ? 'rtl' : 'auto'}">${s}</p>`;
    }).join('');
  }
  return { decode, findText, toHtml, MAP };
})();
if (typeof module !== 'undefined') module.exports = InpageDecoder;
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['inpage-decoder.js'] = 2; }   // lets selfcheck.js know this file loaded without errors
