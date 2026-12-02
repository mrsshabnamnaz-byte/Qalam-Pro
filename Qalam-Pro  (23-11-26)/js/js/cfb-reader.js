// cfb-reader.js – reads Microsoft Compound Files (OLE2): the container whose first bytes are D0 CF 11 E0 A1 B1 1A E1.
// It can LIST the streams inside and read them. It does NOT know what any particular program (such as InPage) stored in them.
const CfbReader = (function () {
  const FREE = 0xFFFFFFFF, MAXSEC = 0xFFFFFFFA, SIG = [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1];
  const isCfb = u => u.length >= 512 && SIG.every((b, i) => u[i] === b);
  function read(buf) {
    const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf); if (!isCfb(u)) throw new Error('not a compound file');
    const v = new DataView(u.buffer, u.byteOffset, u.byteLength), dv = a => new DataView(a.buffer, a.byteOffset, a.byteLength);
    const ss = 1 << v.getUint16(0x1E, true), ms = 1 << v.getUint16(0x20, true), nFat = v.getUint32(0x2C, true), dirStart = v.getUint32(0x30, true), cutoff = v.getUint32(0x38, true), mfStart = v.getUint32(0x3C, true);
    if (ss < 512 || ss > 65536 || ms > ss) throw new Error('damaged header');
    const sec = sid => { const o = (sid + 1) * ss; if (sid >= MAXSEC || o + ss > u.length) throw new Error('sector outside the file (file damaged or cut short)'); return u.subarray(o, o + ss); };
    const fatSecs = []; for (let i = 0; i < 109 && fatSecs.length < nFat; i++) { const s = v.getUint32(0x4C + i * 4, true); if (s !== FREE) fatSecs.push(s); }
    for (let d = v.getUint32(0x44, true), k = 0, n = v.getUint32(0x48, true); k < n && d < MAXSEC && k < 10000; k++) {
      const a = dv(sec(d)); for (let i = 0; i < ss / 4 - 1; i++) { const s = a.getUint32(i * 4, true); if (s !== FREE && fatSecs.length < nFat) fatSecs.push(s); } d = a.getUint32(ss - 4, true);
    }
    const table = secs => { const t = []; secs.forEach(s => { const a = dv(sec(s)); for (let i = 0; i < ss / 4; i++) t.push(a.getUint32(i * 4, true)); }); return t; };
    const fat = table(fatSecs);
    const chain = (start, tb) => { const out = []; let s = start; while (s < MAXSEC) { if (out.length > tb.length) throw new Error('loop in sector chain'); out.push(s); s = tb[s]; if (s === undefined) throw new Error('bad sector link'); } return out; };
    const readChain = (start, size) => { const parts = chain(start, fat).map(sec), out = new Uint8Array(parts.length * ss); parts.forEach((p, i) => out.set(p, i * ss)); return size == null ? out : out.subarray(0, Math.min(size, out.length)); };
    const dir = readChain(dirStart), dd = dv(dir), ents = [];
    for (let o = 0; o + 128 <= dir.length; o += 128) {
      const type = dir[o + 66]; if (!type) { ents.push(null); continue; }
      let name = ''; for (let i = 0, n = Math.min(31, Math.max(0, dd.getUint16(o + 64, true) / 2 - 1)); i < n; i++) name += String.fromCharCode(dd.getUint16(o + i * 2, true));
      ents.push({ name, type, left: dd.getUint32(o + 68, true), right: dd.getUint32(o + 72, true), child: dd.getUint32(o + 76, true), start: dd.getUint32(o + 116, true), size: dd.getUint32(o + 120, true) });
    }
    const root = ents[0]; if (!root) throw new Error('no root entry'); let mini = null, miniFat = null;
    const data = e => {
      if (e.size >= cutoff) return readChain(e.start, e.size);
      if (!mini) { miniFat = table(chain(mfStart, fat)); mini = readChain(root.start, root.size); }
      const parts = chain(e.start, miniFat).map(s => mini.subarray(s * ms, s * ms + ms)), out = new Uint8Array(parts.length * ms); parts.forEach((p, i) => out.set(p, i * ms)); return out.subarray(0, e.size);
    };
    const streams = [], seen = new Set();
    (function walk(i, prefix) {
      if (i >= MAXSEC || seen.has(i) || !ents[i]) return; seen.add(i); const e = ents[i];
      walk(e.left, prefix); const p = prefix + '/' + e.name; if (e.type === 2) streams.push({ path: p, size: e.size, e }); if (e.type === 1) walk(e.child, p); walk(e.right, prefix);
    })(root.child, '');
    return { streams: streams.map(s => ({ path: s.path, size: s.size })), read: path => { const s = streams.find(x => x.path === path); if (!s) throw new Error('no such stream'); return data(s.e); } };
  }
  // Look for a stream that holds readable Unicode Urdu/Arabic-script text (UTF-16). Returns the biggest convincing one, or null.
  function findUnicodeText(cfb, looksCorrupted) {
    let best = null;
    for (const s of cfb.streams) {
      if (s.size < 40) continue; let d; try { d = cfb.read(s.path); } catch (e) { continue; }
      const t = new TextDecoder('utf-16le').decode(d.subarray(d[0] === 0xFF && d[1] === 0xFE ? 2 : 0, (d.length - (d[0] === 0xFF && d[1] === 0xFE ? 2 : 0)) & ~1)).replace(/\u0000+$/, '');
      const a = (t.match(/[\u0600-\u06FF]/g) || []).length, flat = t.replace(/\s/g, '').length;
      if (flat > 20 && a / flat > 0.3 && !looksCorrupted(t) && (!best || t.length > best.text.length)) best = { path: s.path, text: t };
    }
    return best;
  }
  return { isCfb, read, findUnicodeText };
})();
if (typeof module !== 'undefined') module.exports = CfbReader;
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['cfb-reader.js'] = 1; }   // lets selfcheck.js know this file loaded without errors
