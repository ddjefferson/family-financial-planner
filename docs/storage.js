// Tiny IndexedDB wrapper. Only an encrypted envelope is ever stored; the passphrase and key stay in memory.
const DB = "ffp", STORE = "kv", KEY = "vault";
function db() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(STORE, mode); const out = fn(t.objectStore(STORE));
    t.oncomplete = () => { d.close(); res(out.result); }; t.onerror = () => { d.close(); rej(t.error); };
  });
}
export const loadEnvelope = () => tx("readonly", (s) => s.get(KEY));
export const saveEnvelope = (env) => tx("readwrite", (s) => s.put(env, KEY));
export const clearEnvelope = () => tx("readwrite", (s) => s.delete(KEY));
