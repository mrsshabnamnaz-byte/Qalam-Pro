// storage.js – IndexedDB (permanent local storage inside this browser). Stores: "docs", "folders" and "fonts".
const QalamStore = (function () {
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('qalam-pro', 2);
    r.onupgradeneeded = () => { for (const n of ['docs', 'folders', 'fonts']) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const run = (store, mode, fn) => db().then(d => new Promise((res, rej) => {
    const tx = d.transaction(store, mode), rq = fn(tx.objectStore(store));
    tx.oncomplete = () => res(rq && rq.result); tx.onerror = tx.onabort = () => rej(tx.error);
  }));
  return { put: (s, o) => run(s, 'readwrite', x => x.put(o)), get: (s, id) => run(s, 'readonly', x => x.get(id)),
           all: s => run(s, 'readonly', x => x.getAll()), del: (s, id) => run(s, 'readwrite', x => x.delete(id)) };
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['storage.js'] = 1; }   // lets selfcheck.js know this file loaded without errors
