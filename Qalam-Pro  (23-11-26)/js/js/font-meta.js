// font-meta.js – reads the "embedding permission" (OS/2 fsType) from a font file, so licences can be respected.
// Works for TTF/OTF and WOFF. WOFF2 is compressed in a way the browser cannot unpack, so it returns null (= unknown).
const FontMeta = (function () {
  async function readFsType(buf) {
    try {
      const v = new DataView(buf), tag = n => String.fromCharCode(v.getUint8(n), v.getUint8(n + 1), v.getUint8(n + 2), v.getUint8(n + 3)), sig = tag(0);
      if (sig === 'wOFF') {
        for (let i = 0, n = v.getUint16(12); i < n; i++) {
          const o = 44 + i * 20; if (tag(o) !== 'OS/2') continue;
          const off = v.getUint32(o + 4), comp = v.getUint32(o + 8), orig = v.getUint32(o + 12); let data = buf.slice(off, off + comp);
          if (comp < orig) data = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
          return new DataView(data).getUint16(8);
        }
        return null;
      }
      if (sig === '\u0000\u0001\u0000\u0000' || sig === 'OTTO' || sig === 'true') {
        for (let i = 0, n = v.getUint16(4); i < n; i++) { const o = 12 + i * 16; if (tag(o) === 'OS/2') return v.getUint16(v.getUint32(o + 8) + 8); }
      }
    } catch (e) {}
    return null;
  }
  // May this font be copied into a document file? (decision from the font's own licence flags)
  function canEmbed(fs) {
    if (fs === null || fs === undefined) return { ok: false, unknown: true, reason: 'its licence permission could not be read (WOFF2 or unreadable file)' };
    if (fs & 0x0200) return { ok: false, reason: 'its licence allows bitmap embedding only' };
    const low = fs & 0x000E; if (low === 0 || low === 8) return { ok: true };            // 0 = installable, 8 = editable embedding
    return { ok: false, reason: (fs & 2) ? 'its licence forbids embedding' : 'its licence allows “preview and print” only (not editing)' };
  }
  return { readFsType, canEmbed };
})();
if (typeof module !== 'undefined') module.exports = FontMeta;
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['font-meta.js'] = 2; }   // lets selfcheck.js know this file loaded without errors
