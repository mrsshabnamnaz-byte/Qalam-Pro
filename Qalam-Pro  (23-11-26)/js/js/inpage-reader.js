// inpage-reader.js – reads the TEXT out of an InPage (.inp) file, and learns the letter table from a test file.
// What was found by studying a real file: .inp = OLE container, stream "InPage100". Each letter is two bytes: a language byte (04 for Urdu) + a code.
// A paragraph ends with 0D + 4 bytes. The table "code -> letter" is NOT known in advance, so it is learned (calibration) from a test file.
const InpageReader = (function () {
  const hex2 = n => n.toString(16).padStart(2, '0');
  const keyOf = (h, l) => hex2(h) + hex2(l);

  // The text lives where long runs of  (language byte, code)  pairs appear. Returns paragraphs of units.
  function extract(d) {
    const runs = [], hs = new Set();
    for (let i = 0; i + 1 < d.length;) {
      const h = d[i];
      if (h >= 1 && h <= 15 && h !== 13 && h !== 10 && d[i + 1] >= 0x20) {
        let j = i, n = 0; while (j + 1 < d.length && d[j] === h && d[j + 1] >= 0x20) { j += 2; n++; }
        if (n >= 6) { runs.push({ h, start: i, end: j }); hs.add(h); }
        i = Math.max(j, i + 1);
      } else i++;
    }
    if (!runs.length) return { paragraphs: [], hs: [], region: null };
    const start = Math.min(...runs.map(r => r.start)), end = Math.max(...runs.map(r => r.end));
    const paras = []; let cur = [], i = start;
    while (i < end) {
      const a = d[i], b = d[i + 1];
      if (a === 0x0d && i + 5 <= end) { paras.push(cur); cur = []; i += 5; }
      else if (hs.has(a) && b >= 0x20) { cur.push({ h: a, l: b }); i += 2; }
      else if (a === 0 && b >= 0x20 && b < 0x7f && d[i + 2] === 0 && d[i + 3] >= 0x20 && d[i + 3] < 0x7f && d[i + 4] === 0 && d[i + 5] >= 0x20 && d[i + 5] < 0x7f) {   // English: needs a run of 3+ letters
        while (i + 1 < end && d[i] === 0 && d[i + 1] >= 0x20 && d[i + 1] < 0x7f) { cur.push({ h: 0, l: d[i + 1] }); i += 2; }
      } else i++;
    }
    if (cur.length) paras.push(cur);
    return { paragraphs: paras, hs: [...hs], region: [start, end] };
  }

  // Turn paragraphs into text using a table {"0481": "ا", ...}. Spaces and English are known without a table.
  function decode(paras, map) {
    const unknown = {}; let total = 0;
    const lines = paras.map(p => p.map(u => {
      total++; if (u.l === 0x20) return ' '; if (u.h === 0) return String.fromCharCode(u.l);
      const c = map[keyOf(u.h, u.l)]; if (c !== undefined) return c; const k = keyOf(u.h, u.l); unknown[k] = (unknown[k] || 0) + 1; return '\uFFFD';
    }).join(''));
    return { lines, unknown, total, unknownCount: Object.values(unknown).reduce((a, b) => a + b, 0) };
  }

  // The test the user types in InPage (one line = one paragraph, letters separated by spaces)
  const CAL = [
    { id: 'Urdu letters', tokens: 'ا آ ب پ ت ٹ ث ج چ ح خ د ڈ ذ ر ڑ ز ژ س ش ص ض ط ظ ع غ ف ق ک گ ل م ن ں و ہ ھ ء ی ے'.split(' ') },
    { id: 'Extra Urdu letters', tokens: 'ئ ؤ ۃ ۓ أ'.split(' ') },
    { id: 'Urdu digits', tokens: '۰ ۱ ۲ ۳ ۴ ۵ ۶ ۷ ۸ ۹'.split(' ') },
    { id: 'Urdu punctuation', tokens: '۔ ، ؟ ؛ ٪'.split(' ') },
    { id: 'Zer, zabar, pesh…', tokens: 'اَ اُ اِ اً اٌ اٍ اّ اْ اٰ'.split(' ') },
    { id: 'Sindhi letters (in the Sindhi font)', tokens: 'ٻ ڀ ٺ ٽ ٿ ڄ ڃ ڇ ڌ ڏ ڊ ڍ ڙ ڦ ڪ ڳ ڱ ڻ ۽ ۾'.split(' ') },
    { id: 'Check sentence', tokens: ['میرا', 'نام', 'پاکستان', 'ہے۔'], check: true }
  ];
  const CAL_TEXT = CAL.map(l => l.tokens.join(' '));

  // Compare what was typed (known) with the codes InPage stored, and build the table.
  function calibrate(paras) {
    const nonSpace = p => p.filter(u => u.l !== 0x20), res = { map: {}, used: [], errors: [], conflicts: [], sentence: null };
    const k0 = paras.findIndex(p => nonSpace(p).length === [].concat(...CAL[0].tokens.map(t => [...t])).length);
    if (k0 < 0) { res.errors.push('The first line (40 Urdu letters) was not found. Letter counts per paragraph in this file: ' + paras.slice(0, 12).map(p => nonSpace(p).length).join(', ')); return res; }
    CAL.forEach((line, j) => {
      const p = paras[k0 + j], chars = [].concat(...line.tokens.map(t => [...t]));
      if (!p) { res.errors.push(`Line ${j + 1} (${line.id}) is missing.`); return; }
      const us = nonSpace(p);
      if (line.check) return void (res.sentence = { p, expected: line.tokens.join(' ') });
      if (us.length !== chars.length) { res.errors.push(`Line ${j + 1} (${line.id}): expected ${chars.length} letters, the file has ${us.length}. This line was skipped.`); return; }
      const local = {}; let bad = false;
      us.forEach((u, i) => { const k = keyOf(u.h, u.l); if (local[k] && local[k] !== chars[i]) bad = true; local[k] = chars[i]; });
      for (const k in local) if (res.map[k] && res.map[k] !== local[k]) { res.conflicts.push(`${k}: ${res.map[k]} / ${local[k]}`); bad = true; }
      if (bad) { res.errors.push(`Line ${j + 1} (${line.id}) gave a code that means two different letters. This line was skipped.`); return; }
      Object.assign(res.map, local); res.used.push(line.id);
    });
    if (res.sentence) { const got = decode([res.sentence.p], res.map); res.sentence.got = got.lines[0].trim(); res.sentence.ok = got.unknownCount === 0 && got.lines[0].trim() === res.sentence.expected; }
    return res;
  }
  return { extract, decode, calibrate, CAL, CAL_TEXT, keyOf };
})();
if (typeof module !== 'undefined') module.exports = InpageReader;
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['inpage-reader.js'] = 1; }   // lets selfcheck.js know this file loaded without errors
