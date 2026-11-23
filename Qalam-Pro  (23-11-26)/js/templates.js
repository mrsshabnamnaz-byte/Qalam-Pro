// templates.js – Phase 6: Templates Gallery (search, categories, live preview, open/edit, save your own)
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const page = $('#page1'), MM = 96 / 25.4, UKEY = 'qalam-usertpl';
  const say = m => window.QalamUI && QalamUI.say(m);

  // ---- tiny helpers that write the template HTML (all styling is inline so it travels with the document) ----
  const SZ = { A4: [210, 297], A5: [148, 210], Legal: [216, 356] };
  const BASE = { size: 'A4', w: 210, h: 297, orient: 'portrait', m: { t: 25, b: 25, l: 25, r: 25 }, cols: 1, hdr: '', ftr: '', num: 'none', numFmt: '1', border: { style: 'none', color: '#000000', inset: 10, width: 2 } };
  const mk = o => { const s = JSON.parse(JSON.stringify(BASE)); for (const k in o) (k === 'm' || k === 'border') ? Object.assign(s[k], o[k]) : (s[k] = o[k]); if (SZ[s.size]) [s.w, s.h] = SZ[s.size]; return s; };
  const p = (t, css, d) => `<p dir="${d || 'auto'}"${css ? ` style="${css}"` : ''}>${t}</p>`;
  const c = (t, css) => p(t, 'text-align:center;' + (css || ''));
  const h = (t, sz, css) => c(t, `font-size:${sz}pt;font-weight:bold;` + (css || ''));
  const U = (t, css) => p(t, css, 'rtl'), UC = (t, css) => p(t, 'text-align:center;' + (css || ''), 'rtl');
  const BR = '<p dir="auto"><br></p>', PB = '<p class="qpb"><br></p>';
  const tb = rows => '<table class="qtable"><tbody>' + rows.map(r => '<tr>' + r.map(x => `<td>${x}</td>`).join('') + '</tr>').join('') + '</tbody></table>' + BR;
  const LN = n => Array(n).fill(p('_'.repeat(52))).join('');
  const GOLD = 'color:#8a6d00;', SPAN = 'column-span:all;', FILL = Array(5).fill(p('Replace this text with your own story. '.repeat(8), 'text-align:justify')).join('');
  const mcq = (n, q, o) => p(`<b>Q${n}.</b> ${q}`) + p(`(a) ${o[0]} &nbsp;&nbsp; (b) ${o[1]} &nbsp;&nbsp; (c) ${o[2]} &nbsp;&nbsp; (d) ${o[3]}`, 'margin-left:24px');
  const head = [['Class: ______', 'Subject: ______', 'Time: ______', 'Total Marks: ____'], ['Name: ______________', 'Roll No: ______', 'Date: ______', 'Section: ______']];
  const T = [];
  const add = (cat, name, desc, s, html) => T.push({ id: 't' + T.length, cat, name, desc, s: mk(s), html: html.join('') });

  add('Blank', 'Blank document', 'An empty A4 page.', {}, [BR]);
  // ---- School ----
  add('School', 'Examination paper (English)', 'Header table, three question sections with answer lines.', { num: 'footer-center' },
    [h('[School Name]', 20), c('Annual Examination 2026', 'font-size:14pt'), tb(head), p('<b>Q1. Answer the following questions briefly.</b> (10)'), LN(4), p('<b>Q2. Write a short paragraph on any ONE topic.</b> (10)'), LN(5), p('<b>Q3. Define the following terms.</b> (10)'), LN(3)]);
  add('School', 'Examination paper (Urdu)', 'Right-to-left Urdu paper layout.', { num: 'footer-center', numFmt: 'ur' },
    [UC('[ سکول کا نام ]', 'font-size:20pt;font-weight:bold'), UC('سالانہ امتحان ۲۰۲۶'), tb([['جماعت: ______', 'مضمون: ______', 'وقت: ______', 'کل نمبر: ____'], ['نام: ______________', 'رول نمبر: ______', 'تاریخ: ______', 'سیکشن: ______']]),
     U('<b>سوال نمبر ۱: مختصر جواب لکھیں۔ (۱۰)</b>'), LN(4), U('<b>سوال نمبر ۲: کسی ایک موضوع پر مختصر مضمون لکھیں۔ (۱۰)</b>'), LN(5), U('<b>سوال نمبر ۳: درج ذیل کی تعریف کریں۔ (۱۰)</b>'), LN(3)]);
  add('School', 'MCQ paper', 'Multiple-choice questions with four options.', {},
    [h('[School Name]', 20), c('Multiple Choice Questions', 'font-size:14pt'), tb(head.slice(0, 1)), p('<i>Choose the correct answer.</i>'),
     mcq(1, 'The capital of Pakistan is:', ['Karachi', 'Lahore', 'Islamabad', 'Quetta']), mcq(2, '5 + 7 = ?', ['10', '11', '12', '13']), mcq(3, 'The sun rises in the:', ['North', 'East', 'South', 'West']),
     mcq(4, 'The plural of “child” is:', ['childs', 'children', 'childes', 'child']), mcq(5, 'Water is made of hydrogen and:', ['oxygen', 'carbon', 'iron', 'helium'])]);
  add('School', 'Fill in the blanks worksheet', 'Sentences with blanks to complete.', {},
    [h('Fill in the Blanks', 22), tb([['Name: ______________', 'Class: ______', 'Date: ______']]), p('<i>Complete each sentence with the correct word.</i>')]
      .concat(['The sun rises in the ____________.', 'A triangle has ____________ sides.', 'Water boils at ____________ degrees Celsius.', 'The Indus is a ____________.', 'We use our ____________ to see.', 'Quaid-e-Azam was born in ____________.'].map((s, i) => p(`${i + 1}. ${s}`, 'line-height:2.2'))));
  add('School', 'True / False worksheet', 'Statements to mark True or False.', {},
    [h('True or False', 22), tb([['Name: ______________', 'Class: ______', 'Date: ______']]), p('<i>Write T for True and F for False in the brackets.</i>')]
      .concat(['The Earth is flat.', 'Fish live in water.', 'There are 7 days in a week.', 'The moon is a star.', 'Ice is frozen water.', 'A square has 5 sides.'].map((s, i) => p(`${i + 1}. ${s} &nbsp;&nbsp; ( &nbsp;&nbsp; )`, 'line-height:2.2'))));
  add('School', 'Answer sheet', 'Numbered answer grid for 20 questions.', {},
    [h('Answer Sheet', 22), tb([['Name: ______________', 'Class: ______', 'Roll No: ______']]),
     tb([['Q.No', 'Answer', 'Q.No', 'Answer']].concat(Array.from({ length: 10 }, (_, i) => [i + 1, '', i + 11, ''])))]);
  add('School', 'Student assignment', 'Cover details, task and submission notes.', { num: 'footer-center' },
    [h('Assignment', 24), tb([['Student name:', ''], ['Class / Roll No:', ''], ['Subject:', ''], ['Teacher:', ''], ['Submission date:', '']]),
     p('<b>Title</b>'), p('______________________________________________'), p('<b>Instructions</b>'), p('Write the instructions for this assignment here.'), p('<b>Answer</b>'), LN(8)]);
  // ---- Books & documents ----
  add('Books & Documents', 'Urdu book', 'Title page, contents and first chapter (right-to-left).', { num: 'footer-center', numFmt: 'ur' },
    [BR, BR, UC('کتاب کا عنوان', 'font-size:40pt;font-weight:bold;' + GOLD), UC('مصنف کا نام', 'font-size:18pt'), PB,
     UC('فہرست', 'font-size:24pt;font-weight:bold'), U('باب اول ........................ ۱'), U('باب دوم ........................ ۱۰'), PB, UC('باب اول', 'font-size:26pt;font-weight:bold'), U('یہاں اپنا متن لکھیں۔', 'line-height:2')]);
  add('Books & Documents', 'English book', 'Title page, contents and first chapter.', { num: 'footer-center' },
    [BR, BR, h('Book Title', 40, GOLD), c('Author Name', 'font-size:18pt'), PB, h('Contents', 24), p('Chapter 1 ........................ 1'), p('Chapter 2 ........................ 10'), PB,
     h('Chapter 1', 26), p('Start writing your chapter here. '.repeat(10), 'text-align:justify;text-indent:24px;line-height:1.8')]);
  add('Books & Documents', 'Sindhi book', 'Title page, contents and first chapter in Sindhi.', { num: 'footer-center', numFmt: 'ur' },
    [BR, BR, UC('ڪتاب جو عنوان', 'font-size:40pt;font-weight:bold;' + GOLD), UC('ليکڪ جو نالو', 'font-size:18pt'), PB,
     UC('فهرست', 'font-size:24pt;font-weight:bold'), U('باب پهريون ........................ ۱'), PB, UC('باب پهريون', 'font-size:26pt;font-weight:bold'), U('هتي پنهنجو متن لکو.', 'line-height:2')]);
  add('Books & Documents', 'Chapter layout', 'Chapter number, title, quotation and justified text.', { num: 'footer-center' },
    [BR, c('CHAPTER ONE', 'letter-spacing:4pt;' + GOLD), h('The Chapter Title', 30), c('“A short quotation or epigraph goes here.”', 'font-style:italic;color:#555'), BR,
     p('Start your chapter here. '.repeat(14), 'text-align:justify;text-indent:24px;line-height:1.8'), p('Next paragraph. '.repeat(14), 'text-align:justify;text-indent:24px;line-height:1.8')]);
  add('Books & Documents', 'Professional report', 'Title block, summary table and headed sections.', { hdr: 'Report Title', num: 'footer-center', numFmt: 'of' },
    [h('Report Title', 30, GOLD), c('Prepared by: ____________ &nbsp; Date: ____________'), BR, p('<b style="font-size:18pt">1. Executive Summary</b>'), p('Summarise the report here. '.repeat(6), 'text-align:justify'),
     p('<b style="font-size:18pt">2. Findings</b>'), tb([['Item', 'Detail', 'Result'], ['', '', ''], ['', '', '']]), p('<b style="font-size:18pt">3. Recommendations</b>'), p('Write your recommendations here.')]);
  // ---- Newspaper & magazine (headings span all columns) ----
  add('Newspaper & Magazine', 'Newspaper layout', 'Masthead and headline across three columns.', { cols: 3, m: { t: 15, b: 15, l: 15, r: 15 } },
    [h('THE DAILY QALAM', 34, SPAN + 'border-bottom:3px double #000'), c('City • Date • Price', SPAN + 'font-size:11pt'), h('Main Headline Goes Here', 26, SPAN), FILL]);
  add('Newspaper & Magazine', 'Magazine layout', 'Cover-style title with two text columns.', { cols: 2, m: { t: 15, b: 15, l: 15, r: 15 } },
    [h('MAGAZINE', 40, SPAN + GOLD + 'letter-spacing:6pt'), c('Issue 01 • Month 2026', SPAN), h('Feature Story', 22, SPAN), c('“A pull quote that grabs attention.”', SPAN + 'font-style:italic;font-size:18pt'), FILL]);
  add('Newspaper & Magazine', 'Multi-column article', 'Title and byline with two justified columns.', { cols: 2, m: { t: 20, b: 20, l: 20, r: 20 } },
    [h('Article Title', 28, SPAN), c('By Author Name', SPAN + 'font-style:italic'), FILL, FILL]);
  add('Newspaper & Magazine', 'Headline and image layout', 'Big headline, image box, caption and text.', { m: { t: 20, b: 20, l: 20, r: 20 } },
    [h('Big Headline Here', 34), c('A short sub-headline that explains the story', 'font-size:16pt;color:#555'),
     '<table class="qtable"><tbody><tr><td style="height:240px;text-align:center;background:#eee;color:#777">[ Click here, then Insert → Image ]</td></tr></tbody></table>', c('Image caption goes here.', 'font-size:11pt;font-style:italic'), FILL]);
  // ---- Invitations & cards ----
  const GB = { style: 'double', color: '#D4AF37', inset: 8, width: 3 }, CARD = { size: 'A5', m: { t: 30, b: 30, l: 25, r: 25 }, border: GB };
  add('Invitations & Cards', 'Wedding invitation', 'Bilingual card with a gold double border.', CARD,
    [UC('بسم اللہ الرحمٰن الرحیم', 'font-size:20pt'), c('Together with their families', 'margin-top:20px'), h('[Bride] &amp; [Groom]', 30, GOLD), c('request the pleasure of your company at their wedding'), BR, c('Date: ____________ &nbsp; Time: ________'), c('Venue: ______________________'), BR, UC('آپ کی شرکت ہمارے لیے باعثِ مسرت ہو گی', 'font-size:16pt')]);
  add('Invitations & Cards', 'Event invitation', 'Simple invitation with date, time and venue.', CARD,
    [BR, c('YOU ARE INVITED', 'letter-spacing:4pt;' + GOLD), h('Event Name', 32), c('Join us for a special occasion.'), BR, c('Date: ____________'), c('Time: ____________'), c('Venue: ____________'), BR, c('RSVP: ____________', 'font-style:italic')]);
  add('Invitations & Cards', 'Birthday invitation', 'Cheerful birthday card layout.', CARD,
    [BR, h('🎂 Birthday Party! 🎂', 30, GOLD), c('Please join us to celebrate', 'font-size:16pt'), h('[Name]’s Birthday', 28), BR, c('Date: ____________'), c('Time: ____________'), c('Venue: ____________'), BR, c('Games • Cake • Fun', 'font-style:italic')]);
  add('Invitations & Cards', 'Certificate', 'Landscape certificate with border and signature line.', { size: 'A4', orient: 'landscape', m: { t: 25, b: 25, l: 30, r: 30 }, border: { style: 'double', color: '#D4AF37', inset: 10, width: 4 } },
    [h('CERTIFICATE', 44, GOLD + 'letter-spacing:8pt'), c('of Achievement', 'font-size:20pt;font-style:italic'), c('This certificate is proudly presented to'), h('______________________', 28),
     c('in recognition of outstanding effort and achievement.'), BR, tb([['Date: __________', 'Signature: __________']])]);

  // ---- Gallery ----
  const CATS = ['All', 'Blank', 'School', 'Books & Documents', 'Newspaper & Magazine', 'Invitations & Cards', 'My Templates'];
  let cat = 'All', q = '', sel = null;
  const mine = () => { try { return JSON.parse(localStorage.getItem(UKEY)) || []; } catch (e) { return []; } };
  const all = () => T.concat(mine().map(u => Object.assign({}, u, { cat: 'My Templates', user: true })));
  const el = (tag, cls, css) => { const e = document.createElement(tag); if (cls) e.className = cls; if (css) e.style.cssText = css; return e; };

  // A real miniature of the template (the same HTML, page size, margins, columns and border)
  function mini(t, tw) {
    const s = t.s, [w, hh] = s.orient === 'landscape' ? [s.h, s.w] : [s.w, s.h], W = w * MM, H = hh * MM, k = tw / W;
    const win = el('div', 'tp-win', `width:${tw}px;height:${H * k}px`);
    const pg = el('div', 'tp-page', `width:${W}px;height:${H}px;padding:${s.m.t * MM}px ${s.m.r * MM}px ${s.m.b * MM}px ${s.m.l * MM}px;transform:scale(${k});column-count:${s.cols > 1 ? s.cols : 'auto'};column-gap:10mm`);
    pg.innerHTML = t.user ? QalamFormat.sanitize(t.html) : t.html;
    if (s.border.style !== 'none') win.appendChild(el('div', '', `position:absolute;z-index:2;box-sizing:border-box;left:${s.border.inset * MM * k}px;top:${s.border.inset * MM * k}px;right:${s.border.inset * MM * k}px;bottom:${s.border.inset * MM * k}px;border:${Math.max(1, s.border.width * k)}px ${s.border.style} ${s.border.color}`));
    win.appendChild(pg); return win;
  }
  function render() {
    const bar = $('#tplCats'), grid = $('#tplGrid'); bar.textContent = ''; grid.textContent = '';
    CATS.forEach(n => { const b = el('button', n === cat ? 'on' : ''); b.textContent = n; b.onclick = () => { cat = n; render(); }; bar.appendChild(b); });
    const list = all().filter(t => (cat === 'All' || t.cat === cat) && (t.name + ' ' + t.desc).toLowerCase().includes(q));
    if (!list.some(t => t === sel || (sel && t.id === sel.id))) sel = list[0] || null;
    list.forEach(t => {
      const d = el('div', 'tcard' + (sel && t.id === sel.id ? ' on' : '')); d.appendChild(mini(t, 120));
      const n = el('div', 'tname'); n.textContent = t.name; d.appendChild(n);
      d.onclick = () => { sel = t; render(); }; d.ondblclick = () => openT(t); grid.appendChild(d);
    });
    if (!list.length) { const e = el('p', 'hint'); e.textContent = cat === 'My Templates' ? 'No saved templates yet. Use Tools → Save Document as Template.' : 'No templates match your search.'; grid.appendChild(e); }
    const box = $('#tplPrevBox'); box.textContent = '';
    if (sel) { box.appendChild(mini(sel, 250)); $('#tplPrevName').textContent = sel.name; $('#tplPrevDesc').textContent = sel.desc; }
    $('#tplOpen').hidden = !sel; $('#tplDel').hidden = !(sel && sel.user);
  }
  function openT(t) {
    if ((page.innerText.trim() || page.querySelector('img,table')) && !confirm('Opening a template replaces the current document. Continue?')) return;
    page.innerHTML = t.user ? QalamFormat.sanitize(t.html) : t.html; QalamPage.setState(JSON.parse(JSON.stringify(t.s)));
    const st = QalamPage.getState(); $('#pgSize').value = st.size; $('#pgOrient').value = st.orient; $('#pgCols').value = st.cols;
    $('#tplModal').hidden = true; page.dispatchEvent(new Event('input', { bubbles: true })); page.focus(); say(`Template “${t.name}” opened. You can edit it now.`);
  }
  function saveT() {
    const name = (prompt('Name for your template:') || '').trim(); if (!name) return;
    const cl = page.cloneNode(true); cl.querySelectorAll('[data-pg]').forEach(b => { b.style.marginTop = ''; b.removeAttribute('data-pg'); });
    const s = QalamPage.getState(); delete s.zoom; delete s.rulers;
    try {
      localStorage.setItem(UKEY, JSON.stringify(mine().concat({ id: 'u' + Date.now(), name, desc: 'Your saved template', s, html: cl.innerHTML })));
      say(`Saved “${name}” under My Templates`);
    } catch (e) { say('Not enough browser storage (large images?). Template not saved.'); }
  }
  $('#tplSearch').oninput = e => { q = e.target.value.trim().toLowerCase(); render(); };
  $('#tplOpen').onclick = () => sel && openT(sel);
  $('#tplDel').onclick = () => { if (sel && sel.user && confirm(`Delete template “${sel.name}”?`)) { localStorage.setItem(UKEY, JSON.stringify(mine().filter(u => u.id !== sel.id))); sel = null; render(); } };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-tpl]'); if (!b) return;
    if (b.dataset.tpl === 'save') saveT(); else { $('#tplModal').hidden = false; render(); }
  });
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['templates.js'] = 2; }   // lets selfcheck.js know this file loaded without errors
