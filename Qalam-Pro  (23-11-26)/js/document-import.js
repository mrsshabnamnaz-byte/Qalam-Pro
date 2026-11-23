// document-import.js – Import DOCX / RTF / TXT, and the compatibility report window
(function () {
  const $ = (s, r = document) => r.querySelector(s), say = m => window.QalamUI && QalamUI.say(m);
  const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  // ---- Compatibility report: what worked, what changed, what failed ----
  function report(o) {
    const b = $('#reportBody'); b.textContent = ''; $('#reportTitle').textContent = o.title;
    [['✓ Imported / exported', o.ok, 'ok'], ['⚠ Not kept or changed', o.warn, 'warn'], ['✗ Problems', o.errors, 'bad']].forEach(([h, list, cls]) => {
      if (!list || !list.length) return; b.appendChild(el('h4', 'rp-' + cls, h)); const ul = el('ul'); list.forEach(x => ul.appendChild(el('li', '', x))); b.appendChild(ul);
    });
    if (o.details && o.details.length) { b.appendChild(el('h4', '', 'Technical details')); b.appendChild(el('pre', 'rp-pre', o.details.join('\n'))); }
    if (o.note) b.appendChild(el('p', 'hint', o.note)); $('#reportModal').hidden = false;
  }
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const base = n => n.replace(/\.[^.]+$/, '').slice(0, 100) || 'Imported document';
  function done(title, html, ok, warn) { if (QalamFiles.importDoc({ title, html, page: null })) { report({ title: 'Import report: ' + title, ok, warn, note: 'The original file was not changed. This is now a new unsaved document: use Save to keep it.' }); } }
  const counts = html => { const d = document.createElement('div'); d.innerHTML = html; return `${d.querySelectorAll('p,li,h1,h2,h3,h4').length} paragraphs, ${d.querySelectorAll('table').length} tables, ${d.querySelectorAll('img').length} images`; };

  const notText = (name) => report({ title: 'Import stopped', errors: ['This file is not a text file: it contains binary data, so it was NOT imported (it would only show damaged characters).'],
    warn: name && /\.inp$/i.test(name) ? ['This looks like an InPage file. Use File → Import → InPage Files (.inp) to see what was found, and follow the safe steps there.'] : [], note: 'Nothing was changed.' });
  function fromRtfText(str, name) {
    if (!RtfImport.isRtf(str)) return report({ title: 'Import stopped', errors: ['This is not an RTF file (it does not start like one), so it was NOT imported.'],
      warn: /\.inp$/i.test(name || '') ? ['This looks like an InPage file. Use File → Import → InPage Files (.inp) instead.'] : [], note: 'Nothing was changed.' });
    const r = RtfImport.parse(str);
    if (r.corrupted) return report({ title: 'Import stopped', errors: ['The text in this file looks damaged (wrong encoding), so it was NOT imported.'], note: 'Nothing was changed.' });
    if (!r.text.trim()) return report({ title: 'Import stopped', errors: ['No text was found in this RTF file.'] });
    done(base(name), r.html, ['Text, paragraphs, bold/italic/underline, alignment and right-to-left direction (' + r.paragraphs + ' paragraphs)'], r.warnings);
  }
  function decodeText(buf) {
    const u = new Uint8Array(buf); let enc = 'utf-8', off = 0;
    if (u[0] === 0xEF && u[1] === 0xBB && u[2] === 0xBF) off = 3; else if (u[0] === 0xFF && u[1] === 0xFE) { enc = 'utf-16le'; off = 2; } else if (u[0] === 0xFE && u[1] === 0xFF) { enc = 'utf-16be'; off = 2; }
    try { return { text: new TextDecoder(enc, { fatal: true }).decode(u.subarray(off)), enc }; }
    catch (e) { return { text: new TextDecoder('windows-1256').decode(u), enc: 'windows-1256', guessed: true }; }
  }
  function fromTextBytes(buf, name) {
    if (RtfImport.isBinary(new Uint8Array(buf))) return notText(name);
    const d = decodeText(buf), warn = [];
    if (RtfImport.looksCorrupted(d.text)) return report({ title: 'Import stopped', errors: ['The text looks damaged (wrong encoding), so it was NOT imported.'], note: 'Nothing was changed.' });
    if (d.guessed) {
      warn.push('The file is not Unicode. It was read as Windows-1256 (Arabic), which is only a guess.');
      if (!confirm('This file is not Unicode text, so Qalam Pro is guessing the encoding (Windows-1256).\n\nFirst characters:\n\n' + d.text.trim().slice(0, 120) + '\n\nDoes this look like correct Urdu/Arabic text?\nOK = import it    Cancel = do not import')) return;
    }
    const html = d.text.replace(/\r\n?/g, '\n').split('\n').map(l => `<p dir="auto">${esc(l) || '<br>'}</p>`).join('');
    done(base(name), html, ['Plain text, one paragraph per line (' + d.enc + ')'], warn.concat(['Plain text has no formatting: fonts, bold, sizes and layout are not included.']));
  }
  async function fromDocx(buf, name) {
    if (!window.mammoth) return alert('The Word-reading library could not be loaded (it needs internet). Reload and try again.');
    let r; try { r = await mammoth.convertToHtml({ arrayBuffer: buf }, { styleMap: ['u => u', 'strike => s'] }); }
    catch (e) { return report({ title: 'Import stopped', errors: ['This does not look like a valid .docx file, or it is damaged.', String(e.message || e).slice(0, 200)] }); }
    const html = QalamFormat.sanitize(r.value.replace(/<p>/g, '<p dir="auto">').replace(/<table>/g, '<table class="qtable">'));
    const t = document.createElement('div'); t.innerHTML = html;
    if (!t.textContent.trim() && !t.querySelector('img')) return report({ title: 'Import stopped', errors: ['No text was found in this document.'] });
    if (RtfImport.looksCorrupted(t.textContent)) return report({ title: 'Import stopped', errors: ['The text looks damaged, so it was NOT imported.'] });
    done(base(name), html, ['Text, headings, bold, italic, underline, lists, tables and images (' + counts(html) + ')'],
      ['Fonts, font sizes, colours, page size, margins, columns, headers and footers are not imported.'].concat(r.messages.slice(0, 8).map(m => m.message)));
  }

  // ---- File picking ----
  const KINDS = { docx: ['.docx', 'Word'], rtf: ['.rtf', 'RTF'], txt: ['.txt,.text', 'text'] }, input = $('#impInput');
  input.onchange = async () => {
    const f = input.files[0], kind = input.dataset.kind; input.value = ''; if (!f) return;
    if (f.size > 60 * 1024 * 1024) return alert('This file is larger than 60 MB and cannot be imported here.');
    const buf = await f.arrayBuffer();
    if (kind === 'docx') fromDocx(buf, f.name); else if (kind === 'rtf') fromRtfText(new TextDecoder('windows-1252').decode(buf), f.name); else if (kind === 'txt') fromTextBytes(buf, f.name);
    else if (kind === 'inp') QalamInpage.inspect(f, buf);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-imp]'); if (!b) return; const k = b.dataset.imp;
    input.dataset.kind = k; input.accept = k === 'inp' ? '.inp' : KINDS[k][0]; input.click();
  });
  function fromPlain(text, name, warn) {
    const html = text.replace(/\r\n?|\u2029/g, '\n').split('\n').map(l => `<p dir="auto">${esc(l) || '<br>'}</p>`).join('');
    done(base(name), html, ['Text only, one paragraph per line'], (warn || []).concat(['Fonts, sizes, bold, tables, images and page layout were not imported.']));
  }
  function fromHtml(html, name, ok, warn) { done(base(name), html, ok, warn); }
  window.QalamImport = { fromHtml, fromPlain, report, fromRtfText, fromTextBytes, notText };
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['document-import.js'] = 3; }   // lets selfcheck.js know this file loaded without errors
