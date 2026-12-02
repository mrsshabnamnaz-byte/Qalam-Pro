// qalam-format.js – the native .qalam file: a ZIP package holding
//   mimetype · manifest.json (title, page layout, dates) · document.html (the editable content) · assets/ (images)
// pack/unpack take the JSZip library as an argument so they can be tested outside the browser.
const QalamFormat = (function () {
  const FORMAT = 'qalam', VERSION = 1, MIME = 'application/vnd.qalam-pro+zip';
  const IMG = /src="data:image\/(png|jpeg|gif|webp);base64,([A-Za-z0-9+\/=]+)"/g;
  const EXT = { png: 'png', jpeg: 'jpg', gif: 'gif', webp: 'webp' }, MT = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };

  // Create a .qalam package. Embedded images become separate files inside assets/.
  async function pack(JSZip, doc, type) {
    const zip = new JSZip(), assets = []; let n = 0;
    const html = doc.html.replace(IMG, (m, t, b64) => { const name = `img${++n}.${EXT[t]}`; zip.file('assets/' + name, b64, { base64: true }); assets.push(name); return `src="asset:${name}"`; });
    const fonts = []; (doc.fonts || []).forEach((f, i) => { const file = `font${i + 1}.${f.ext}`; zip.file('fonts/' + file, f.data); fonts.push({ family: f.family, file, ext: f.ext, fsType: f.fsType }); });
    zip.file('mimetype', MIME, { compression: 'STORE' });
    zip.file('manifest.json', JSON.stringify({ format: FORMAT, version: VERSION, app: 'Qalam Pro', title: doc.title, created: doc.created, modified: doc.modified, page: doc.page, assets, fonts }, null, 2));
    zip.file('document.html', html);
    return zip.generateAsync({ type: type || 'blob', compression: 'DEFLATE' });
  }

  // Open a .qalam package; throws a helpful Error if it is damaged or unsupported.
  async function unpack(JSZip, data) {
    let zip;
    try { zip = await JSZip.loadAsync(data); }
    catch (e) { throw new Error('This file is not a valid .qalam document (it is not a ZIP package). It may be damaged or a different kind of file.'); }
    const mf = zip.file('manifest.json'), doc = zip.file('document.html');
    if (!mf) throw new Error('This ZIP file is not a Qalam Pro document (manifest.json is missing).');
    let m; try { m = JSON.parse(await mf.async('string')); } catch (e) { throw new Error('The document manifest is damaged and cannot be read.'); }
    if (!m || m.format !== FORMAT) throw new Error('This file is not a Qalam Pro document.');
    if (typeof m.version !== 'number' || m.version > VERSION) throw new Error(`This document was made by a newer version of Qalam Pro (format v${m.version}). Please update Qalam Pro to open it.`);
    if (!doc) throw new Error('The document content (document.html) is missing, so it cannot be opened.');
    let html = await doc.async('string'); const warnings = [];
    const names = [...new Set([...html.matchAll(/src="asset:([\w.\-]+)"/g)].map(x => x[1]))];   // names are letters/digits/dot/dash only
    for (const name of names) {
      const tag = `src="asset:${name}"`, f = zip.file('assets/' + name), mt = MT[name.split('.').pop().toLowerCase()];
      if (!f) { warnings.push('Image missing from the file: ' + name); html = html.split(tag).join('alt="Missing image"'); }
      else if (!mt) { warnings.push('Unsupported image type: ' + name); html = html.split(tag).join('alt="Unsupported image"'); }
      else html = html.split(tag).join(`src="data:${mt};base64,${await f.async('base64')}"`);
    }
    // Embedded fonts: every entry is checked (name, file name, size, file signature). The caller re-reads the licence from the font itself.
    const fonts = [], sig = d => { const t = String.fromCharCode(d[0], d[1], d[2], d[3]); return t === '\u0000\u0001\u0000\u0000' || t === 'OTTO' || t === 'true' || t === 'wOFF' || t === 'wOF2'; };
    for (const f of (Array.isArray(m.fonts) ? m.fonts : []).slice(0, 10)) {
      if (!f || typeof f.file !== 'string' || !/^font\d+\.(ttf|otf|woff2?)$/.test(f.file) || typeof f.family !== 'string' || !/^[\w \-\u0600-\u06FF()]{1,60}$/.test(f.family)) { warnings.push('An embedded-font entry was ignored (invalid).'); continue; }
      const zf = zip.file('fonts/' + f.file); if (!zf) { warnings.push('Embedded font missing from the file: ' + f.family); continue; }
      const data = await zf.async('uint8array');
      if (data.length < 64 || data.length > 15 * 1024 * 1024 || !sig(data)) { warnings.push('Embedded font ignored (not a valid font file): ' + f.family); continue; }
      fonts.push({ family: f.family, ext: f.file.split('.').pop(), data });
    }
    return { title: String(m.title || 'Untitled Document').slice(0, 120), html, page: m.page || null, created: m.created, modified: m.modified, warnings, fonts };
  }

  // Remove anything dangerous from HTML that came from a file (scripts, event handlers, javascript: links). Browser only.
  function sanitize(html) {
    const t = document.createElement('template'); t.innerHTML = html;
    t.content.querySelectorAll('script,style,iframe,frame,frameset,object,embed,applet,link,meta,form,base,svg,math,noscript,template').forEach(n => n.remove());
    t.content.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => {
      const k = a.name.toLowerCase(), v = a.value.replace(/[\u0000-\u0020\u00a0]+/g, '').toLowerCase();    // browsers ignore spaces/tabs/line breaks inside "java script:"
      if (k.startsWith('on') || k === 'srcdoc' || k === 'formaction') n.removeAttribute(a.name);
      else if (['href', 'src', 'xlink:href', 'action', 'background'].includes(k) && /^(javascript:|vbscript:|data:(?!image\/(png|jpeg|gif|webp);))/.test(v)) n.removeAttribute(a.name);
      else if (k === 'style' && /url\s*\(/i.test(a.value) && !/url\s*\(\s*['"]?data:image\//i.test(a.value)) n.removeAttribute(a.name);     // no remote images through style
    }));
    return t.innerHTML;
  }
  return { FORMAT, VERSION, pack, unpack, sanitize };
})();
if (typeof module !== 'undefined') module.exports = QalamFormat;
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['qalam-format.js'] = 3; }   // lets selfcheck.js know this file loaded without errors
