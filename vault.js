// Store only encrypted journal entries and settings. If storage is blocked, stay in memory.
const vault = (() => {
  let db, key, queue = Promise.resolve();
  const request = r => new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  function store(mode = 'readonly') {
    return db.transaction('records', mode).objectStore('records');
  }
  async function open() {
    const req = indexedDB.open('focus-web-v1', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('records');
    db = await request(req);
    const candidate = await crypto.subtle.generateKey({name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
    const s = store('readwrite');
    key = await request(s.get('key'));
    if (!key) {
      key = candidate;
      await request(s.add(key,'key'));
    }
    const journal = await request(store().getAll(IDBKeyRange.bound('entry-', 'entry-~')));
    const prefs = await request(store().get('prefs'));
    const current = sessionStorage.getItem('focus-web-current');
    return {
      entries:await Promise.all(journal.map(decode)),
      prefs:prefs && await decode(prefs),
      current:current && await decode(new Uint8Array(JSON.parse(current)))
    };
  }
  async function encode(value) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = new TextEncoder().encode(value);
    const encrypted = await crypto.subtle.encrypt({name:'AES-GCM',iv}, key, data);
    const out = new Uint8Array(12 + encrypted.byteLength);
    out.set(iv); out.set(new Uint8Array(encrypted),12);
    return out;
  }
  async function decode(data) {
    const plain = await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)}, key, data.slice(12));
    return JSON.parse(new TextDecoder().decode(plain));
  }
  function save(id, value) {
    const json = JSON.stringify(value);
    queue = queue.then(async () => {
      const bytes = value == null ? null : await encode(json);
      if (id === 'current') {
        if (bytes) sessionStorage.setItem('focus-web-current', JSON.stringify(Array.from(bytes)));
        else sessionStorage.removeItem('focus-web-current');
      } else {
        const s = store('readwrite');
        if (bytes) s.put(bytes,id);
        else s.delete(id);
        await new Promise((resolve,reject) => {
          s.transaction.oncomplete = resolve;
          s.transaction.onabort = () => reject(s.transaction.error);
        });
      }
    }).catch(() => window.dispatchEvent(new Event('storage-failed')));
  }
  return {open, save};
})();
