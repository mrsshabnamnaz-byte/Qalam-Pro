// inpage-import.js – File → Import → InPage (.inp). HONEST VERSION:
// InPage's file format is proprietary and no real sample has been tested, so this does NOT convert .inp files.
// It looks inside the file, imports it only if it is really RTF or Unicode text, and otherwise explains the safe alternative.
(function () {
  const hexOf = (u, n) => [...u.slice(0, n)].map(b => b.toString(16).padStart(2, '0')).join(' ');
  const asciiOf = (u, n) => [...u.slice(0, n)].map(b => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
  const arabicShare = t => (t.match(/[\u0600-\u06FF]/g) || []).length / Math.max(1, t.length);
  const GUIDE = [
    'Open the file in InPage itself, where it displays correctly.',
    'Try saving or exporting it as RTF or as Unicode text (what is offered depends on your InPage version; I have not checked your version’s menus).',
    'Or select everything (Ctrl+A), copy (Ctrl+C), and paste into Notepad or Word. Check that the Urdu looks right there.',
    'Then in Qalam Pro use File → Import → RTF or Text (or paste straight into the page).',
    'Please copy the “Technical details” below and send them to me, together with a small sample .inp file if you can. I will use them to try to build a real importer. Until a file has been tested, I will not claim that .inp import works.'
  ];
  function inspect(f, buf) {
    const u = new Uint8Array(buf), head = u.subarray(0, 4096), details = [`File: ${f.name}`, `Size: ${(f.size / 1024).toFixed(1)} KB`, `First 32 bytes (hex): ${hexOf(u, 32)}`, `First 32 bytes (text): ${asciiOf(u, 32)}`];
    const share = b => (100 * [...u.subarray(0, Math.min(u.length, 65536))].filter(x => x === b).length / Math.min(u.length, 65536)).toFixed(1) + '%';
    details.push('Share of 0x00 bytes (first 64 KB): ' + share(0), 'Share of 0xFF bytes (first 64 KB): ' + share(255));
    if (RtfImport.isRtf(asciiOf(u, 64))) { details.push('Detected: RTF text'); return QalamImport.fromRtfText(new TextDecoder('windows-1252').decode(buf), f.name); }
    const esc = s => s.replace(/[\u0000-\u001f]/g, c => '\\x' + c.charCodeAt(0).toString(16).padStart(2, '0'));
    if (CfbReader.isCfb(u)) {
      let cfb = null;
      try { cfb = CfbReader.read(u); } catch (e) { details.push('Container: a Microsoft Compound File header was found, but it could not be read (' + e.message + ').'); }
      if (cfb) {
        details.push('Container: Microsoft Compound File (OLE2) with ' + cfb.streams.length + ' internal stream(s):');
        cfb.streams.slice(0, 40).forEach(s => {
          let info = ''; try { const d = cfb.read(s.path); info = ' | first bytes: ' + hexOf(d, 12) + ' | Arabic-script share if read as UTF-16: ' + (100 * arabicShare(new TextDecoder('utf-16le').decode(d.subarray(0, d.length & ~1)))).toFixed(0) + '%'; } catch (e) { info = ' | could not be read (' + e.message + ')'; }
          details.push('  ' + esc(s.path) + ' — ' + s.size + ' bytes' + info);
        });
        if (cfb.streams.length > 40) details.push('  … and ' + (cfb.streams.length - 40) + ' more');
        if (cfb.streams.some(s => s.path === '/InPage100') && typeof InpageDecoder !== 'undefined') {          // a real InPage document: read its Urdu text
          const r = InpageDecoder.decode(cfb.read('/InPage100')), shown = r.paragraphs.filter(p => p.trim()).slice(0, 3).map(p => p.trim().replace(/\s+/g, ' ')).join('\n').slice(0, 220);
          if (r.letters > 0) {
            if (!confirm('Qalam Pro read the Urdu text of this InPage file (' + r.paragraphs.length + ' paragraphs, ' + r.letters + ' letters).\n\nFirst lines:\n\n' + shown + '\n\nDoes this look like correct Urdu?\nOK = import the text    Cancel = do not import')) return;
            const unk = Object.entries(r.unknown), other = Object.values(r.notConverted).reduce((a, b) => a + b, 0), warn = [];
            if (unk.length) warn.push('Characters with unknown codes are marked like ⟦a9⟧: ' + unk.map(([k, v]) => (+k).toString(16) + ' ×' + v).join(', ') + '. Please look at those places in InPage.');
            if (other) warn.push(other + ' letters in another font (in the file I studied this was Sindhi text) could NOT be converted yet: Sindhi uses a different code table. They are marked ⟦other-font text…⟧. Please retype them (Sindhi keyboard or phonetic typing).');
            warn.push('Only the text was read. Fonts, sizes, bold, alignment, tables, pictures, page set-up, headers and footers are not imported.', 'This reader was built from a single InPage file. Please compare the result with your InPage document.');
            return QalamImport.fromHtml(InpageDecoder.toHtml(r.paragraphs), f.name, ['Urdu text and paragraphs (' + r.paragraphs.length + ' paragraphs, ' + r.letters + ' letters)'], warn);
          }
        }
        const hit = CfbReader.findUnicodeText(cfb, RtfImport.looksCorrupted);
        if (hit && confirm('Qalam Pro found what looks like Unicode Urdu/Arabic-script text inside this file (stream “' + esc(hit.path) + '”).\n\nFirst characters:\n\n' + hit.text.trim().slice(0, 150) + '\n\nDoes this look correct and readable?\nOK = import this text only (no formatting)    Cancel = do not import'))
          return QalamImport.fromPlain(hit.text, f.name, ['Text was taken from the stream “' + esc(hit.path) + '” inside the InPage file. This is a best-effort extraction.']);
      }
    }
    const bom16 = (u[0] === 0xFF && u[1] === 0xFE) || (u[0] === 0xFE && u[1] === 0xFF);
    if (!RtfImport.isBinary(u)) {
      try {
        const enc = bom16 ? (u[0] === 0xFF ? 'utf-16le' : 'utf-16be') : 'utf-8', t = new TextDecoder(enc, { fatal: true }).decode(buf);
        if (t.trim() && (arabicShare(t) > 0.05 || /^[\x20-\x7E\s]+$/.test(t.slice(0, 200)))) { details.push('Detected: Unicode text (' + enc + ')'); return QalamImport.fromTextBytes(buf, f.name); }
      } catch (e) {}
    }
    details.push('Detected: binary data in a layout I do not recognise (not RTF, not Unicode text, not a ZIP package).');
    QalamImport.report({ title: 'InPage (.inp) import', errors: ['Direct import of InPage .inp files is NOT supported yet: the readable text inside this file could not be found or verified.', 'If the technical details below say “Microsoft Compound File”, the file is a container with named parts, but how InPage stores your Urdu text inside those parts is not something I have analysed.', 'Nothing was converted, so no damaged text was brought into your document.'],
      warn: GUIDE, details, note: 'Your original .inp file was only read, never changed.' });
  }
  window.QalamInpage = { inspect };
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['inpage-import.js'] = 2; }   // lets selfcheck.js know this file loaded without errors
