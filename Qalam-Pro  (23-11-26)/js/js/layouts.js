// layouts.js – key layouts for Urdu, Sindhi and English. Pure data (no DOM) so it can be tested.
// Each layout maps a PHYSICAL key (e.code) to [normal, shifted]. These are Qalam Pro's own layouts.
const KB_LAYOUTS = (function () {
  const ORDER = 'QWERTYUIOPASDFGHJKLZXCVBNM'.split('');           // letter keys in keyboard order
  const M = { fatha: '\u064E', damma: '\u064F', kasra: '\u0650', tanween: '\u064B', shadda: '\u0651', sukun: '\u0652', dagger: '\u0670' };
  const SHIFT_DIGITS = ['!', '@', '#', '$', '%', '^', '&', '*', '(', ')'];
  const codeOf = i => (i < 10 ? 'Digit' + ((i + 1) % 10) : '');

  function make(n, s, extra, digits) {
    const map = {};
    ORDER.forEach((c, i) => { map['Key' + c] = [n[i], s[i]]; });
    for (let i = 0; i < 10; i++) map[codeOf(i)] = [digits ? digits[(i + 1) % 10] : String((i + 1) % 10), SHIFT_DIGITS[i]];
    if (digits) map.Digit5[1] = '٪';
    return Object.assign(map, extra);
  }
  const urdu = make(
    ['ق','و','ع','ر','ت','ے','ء','ی','ہ','پ', 'ا','س','د','ف','گ','ھ','ج','ک','ل', 'ز','ش','چ','ط','ب','ن','م'],
    ['ض','ؤ','ئ','ڑ','ٹ','ظ','أ',M.kasra,'ۃ',M.damma, 'آ','ص','ڈ',M.fatha,'غ','ح','ث','خ',M.tanween, 'ذ','ژ',M.shadda,'ۓ',M.sukun,'ں',M.dagger],
    { Backquote: ['`','~'], Minus: ['-','_'], Equal: ['=','+'], BracketLeft: ['[','{'], BracketRight: [']','}'],
      Semicolon: ['؛',':'], Quote: ["'",'"'], Comma: ['،',','], Period: ['۔','.'], Slash: ['؟','/'] },
    ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹']);
  const sindhi = make(
    ['ق','و','ع','ر','ت','ي','ء','ئ','ه','پ', 'ا','س','د','ف','گ','ح','ج','ڪ','ل', 'ز','خ','چ','ط','ب','ن','م'],
    ['ڦ','۽','ڏ','ڙ','ٽ','ٿ','ٺ','ڀ','ھ','ٻ', 'آ','ص','ڊ','ڍ','ڳ','ث','ڄ','ک','ڌ', 'ذ','غ','ڇ','ظ','ض','ڻ','ڃ'],
    { Backquote: ['۾','`'], Minus: ['-','_'], Equal: ['=','+'], BracketLeft: ['ڱ', M.dagger], BracketRight: ['ش','ژ'],
      Semicolon: ['؛',':'], Quote: ['ں','"'], Comma: ['،',','], Period: ['.','.'], Slash: ['؟','/'] },
    ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹']);
  const english = make(
    ORDER.map(c => c.toLowerCase()), ORDER,
    { Backquote: ['`','~'], Minus: ['-','_'], Equal: ['=','+'], BracketLeft: ['[','{'], BracketRight: [']','}'],
      Semicolon: [';',':'], Quote: ["'",'"'], Comma: [',','<'], Period: ['.','>'], Slash: ['/','?'] });
  const extras = {
    ur: ['،','۔','؟','؛','٪','٭','ﷲ','ﷺ','«','»','\u0654','\u0653'],
    sd: ['۾','ں','،','.','؟','؛','٪','٭','ﷲ','ﷺ','«','»','\u0654','\u0653'],
    en: ['©','®','™','°','±','×','÷','€','£','§','…','—','“','”']
  };
  return { ur: urdu, sd: sindhi, en: english, extras };
})();
if (typeof module !== 'undefined') module.exports = KB_LAYOUTS;
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['layouts.js'] = 1; }   // lets selfcheck.js know this file loaded without errors
