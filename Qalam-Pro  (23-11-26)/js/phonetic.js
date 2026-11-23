// phonetic.js – Roman → Urdu / Sindhi transliteration (no DOM, so it can be tested alone).
// Two SEPARATE engines: Urdu (ی ک ہ ٹ ڈ ڑ) and Sindhi (ي ڪ ه ٻ ڀ ٽ ڄ ڏ ڳ ڱ ڻ ...).
// Method: 1) your own saved corrections, 2) built-in word list, 3) letter rules + alternatives.
const Phonetic = (function () {
  // consonants: key → [main, [alternatives]]
  const C_UR = {
    chh: ['چھ'], ch: ['چ', ['چھ']], kh: ['خ', ['کھ']], gh: ['غ', ['گھ']], sh: ['ش'], zh: ['ژ'],
    th: ['تھ'], bh: ['بھ'], ph: ['پھ'], jh: ['جھ'], dh: ['دھ'], Th: ['ٹھ'], Dh: ['ڈھ'], Rh: ['ڑھ'],
    b: ['ب'], p: ['پ'], t: ['ت', ['ٹ', 'ط']], T: ['ٹ'], s: ['س', ['ص', 'ث']], j: ['ج'], c: ['ک'],
    d: ['د', ['ڈ', 'ض']], D: ['ڈ'], r: ['ر', ['ڑ']], R: ['ڑ'], z: ['ز', ['ذ', 'ض', 'ظ']], f: ['ف'],
    q: ['ق'], k: ['ک', ['ق']], g: ['گ'], l: ['ل'], m: ['م'], n: ['ن', ['ں']], N: ['ں'],
    w: ['و'], v: ['و'], h: ['ہ', ['ح', 'ھ']], y: ['ی'], x: ['خ']
  };
  const C_SD = {
    tth: ['ٺ'], nn: ['ں'], chh: ['ڇ'], ch: ['چ'], kh: ['ک'], gh: ['گھ', ['غ']], sh: ['ش'], zh: ['ژ'],
    th: ['ٿ'], tt: ['ٽ'], bh: ['ڀ'], bb: ['ٻ'], ph: ['ڦ'], jh: ['جھ'], jj: ['ڄ'], dh: ['ڌ'], dd: ['ڏ'],
    Dh: ['ڍ'], ng: ['ڱ'], gg: ['ڳ'], ny: ['ڃ'], Th: ['ٺ'],
    b: ['ب'], p: ['پ'], t: ['ت', ['ط']], T: ['ٽ'], s: ['س', ['ص', 'ث']], j: ['ج'], c: ['ڪ'], d: ['د', ['ڏ']],
    D: ['ڊ'], r: ['ر', ['ڙ']], R: ['ڙ'], z: ['ز', ['ذ', 'ض', 'ظ']], f: ['ف'], q: ['ق'], k: ['ڪ', ['ک']],
    g: ['گ', ['ڳ']], l: ['ل'], m: ['م'], n: ['ن', ['ڻ']], N: ['ڻ'], w: ['و'], v: ['و'],
    h: ['ه', ['ح', 'ھ']], y: ['ي'], x: ['خ']
  };
  // vowels: [word-start, middle, word-end]. Short a/i/u in the middle are not written (normal Urdu/Sindhi spelling).
  const mkV = Y => ({
    aa: ['آ', 'ا', 'ا'], a: ['ا', '', 'ا'], ai: ['اے'.replace('ے', Y === 'ی' ? 'ے' : 'ي'), Y === 'ی' ? 'ے' : 'ي', Y === 'ی' ? 'ے' : 'ي'],
    ay: ['اے'.replace('ے', Y === 'ی' ? 'ے' : 'ي'), Y === 'ی' ? 'ے' : 'ي', Y === 'ی' ? 'ے' : 'ي'],
    ae: ['اے'.replace('ے', Y === 'ی' ? 'ے' : 'ي'), Y === 'ی' ? 'ے' : 'ي', Y === 'ی' ? 'ے' : 'ي'],
    au: ['او', 'و', 'و'], ee: ['ا' + Y, Y, Y], ii: ['ا' + Y, Y, Y], i: ['ا', '', Y],
    oo: ['او', 'و', 'و'], uu: ['او', 'و', 'و'], u: ['ا', '', 'و'], o: ['او', 'و', 'و'],
    e: ['ا' + Y, Y, Y === 'ی' ? 'ے' : Y]
  });
  const T = { ur: { C: C_UR, V: mkV('ی'), SH: { a: ['ا'], i: ['ی'], u: ['و'] } }, sd: { C: C_SD, V: mkV('ي'), SH: { a: ['ا'], i: ['ي'], u: ['و'] } } };

  // Starter word lists (need review by a native speaker; users can add corrections).
  const DICT = {
    ur: { mera: 'میرا', meri: 'میری', mere: 'میرے', naam: 'نام', pakistan: 'پاکستان', school: 'اسکول', aap: 'آپ', hai: 'ہے', hain: 'ہیں',
      ka: 'کا', ki: 'کی', ke: 'کے', ko: 'کو', se: 'سے', mein: 'میں', main: 'میں', yeh: 'یہ', ye: 'یہ', woh: 'وہ', wo: 'وہ',
      hum: 'ہم', tum: 'تم', kya: 'کیا', kaise: 'کیسے', kahan: 'کہاں', kab: 'کب', kitab: 'کتاب', ghar: 'گھر', pani: 'پانی',
      urdu: 'اردو', english: 'انگلش', salam: 'سلام', shukriya: 'شکریہ', mehrbani: 'مہربانی', dost: 'دوست', ustad: 'استاد',
      larka: 'لڑکا', larki: 'لڑکی', aur: 'اور', ya: 'یا', nahi: 'نہیں', haan: 'ہاں', acha: 'اچھا', bohat: 'بہت', bahut: 'بہت',
      zindagi: 'زندگی', pyar: 'پیار', mohabbat: 'محبت', kal: 'کل', aaj: 'آج', abhi: 'ابھی', class: 'کلاس', exam: 'امتحان',
      imtihan: 'امتحان', sawal: 'سوال', jawab: 'جواب', khushi: 'خوشی', shagird: 'شاگرد', bachay: 'بچے', ek: 'ایک', do: 'دو',
      teen: 'تین', lahore: 'لاہور', karachi: 'کراچی', sindh: 'سندھ', islam: 'اسلام', allah: 'اللہ', mubarak: 'مبارک', shadi: 'شادی',
      dawat: 'دعوت', azadi: 'آزادی' },
    sd: { sindh: 'سنڌ', sindhi: 'سنڌي', kitab: 'ڪتاب', pakistan: 'پاڪستان', school: 'اسڪول', ghar: 'گھر', paani: 'پاڻي',
      maanhu: 'ماڻهو', bbaar: 'ٻار', dinhn: 'ڏينهن', bbolee: 'ٻولي', shagird: 'شاگرد', ustad: 'استاد', naalo: 'نالو',
      salam: 'سلام', mehrbani: 'مهرباني', dost: 'دوست', tamam: 'تمام', sutho: 'سٺو', chha: 'ڇا', kithe: 'ڪٿي', ker: 'ڪير',
      kadahin: 'ڪڏهن', ain: '۽', men: '۾', mein: '۾' }
  };

  // Split a Roman word into tokens (longest match first: 'tth' before 'tt' before 't')
  function tokenize(t, w) {
    w = /^[A-Z][a-z]*$/.test(w) ? w.toLowerCase() : w.replace(/[A-Z]/g, c => 'TDRN'.includes(c) ? c : c.toLowerCase());
    const out = []; let i = 0;
    while (i < w.length) {
      let k = null;
      for (let L = 3; L >= 1; L--) { const s = w.substr(i, L); if (s.length === L && (t.C[s] || t.V[s])) { k = s; break; } }
      if (!k) { out.push({ lit: w[i] }); i++; continue; }
      out.push(t.C[k] ? { out: t.C[k][0], alts: t.C[k][1] || [] } : { v: t.V[k], alts: t.SH[k] || [] });   // short a/i/u get a long-vowel alternative (man → من / مان)
      i += k.length;
    }
    return out;
  }
  function join(toks, over) {
    return toks.map((k, i) => {
      if (over && over.i === i) return over.s;
      if (k.lit) return k.lit;
      if (k.out) return k.out;
      return k.v[i === 0 ? 0 : i === toks.length - 1 ? 2 : 1];
    }).join('');
  }

  // Returns a list of candidate spellings, best first.
  function candidates(lang, word, user) {
    const key = word.toLowerCase(), list = [];
    const u = user && user[lang] && user[lang][key]; if (u) list.push(u);
    if (DICT[lang][key]) list.push(DICT[lang][key]);
    const toks = tokenize(T[lang], word);
    list.push(join(toks));
    toks.forEach((k, i) => (k.alts || []).forEach(a => list.push(join(toks, { i, s: a }))));
    return [...new Set(list.filter(Boolean))].slice(0, 7);
  }
  return { candidates, DICT };
})();
if (typeof module !== 'undefined') module.exports = Phonetic;
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['phonetic.js'] = 1; }   // lets selfcheck.js know this file loaded without errors
