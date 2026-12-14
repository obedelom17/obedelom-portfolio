/** Binary storage (photos, music, videos) for the virtual file system. */
const DB_NAME = "obedos";
const STORE = "blobs";

let dbPromise: Promise<IDBDatabase> | undefined;

function open(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

async function run<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const request = fn(db.transaction(STORE, mode).objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const blobs = {
  put: (id: string, blob: Blob) => run("readwrite", (s) => s.put(blob, id)).then(() => undefined),
  get: (id: string) => run<Blob | undefined>("readonly", (s) => s.get(id)),
  delete: (id: string) => run("readwrite", (s) => s.delete(id)).then(() => undefined),
  clear: () => run("readwrite", (s) => s.clear()).then(() => undefined),
};
