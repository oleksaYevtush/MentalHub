export const cacheName = "mentalhub-e5-v1";

// Only the public reference sentences are cached. Never pass a journal vector here.
export function referenceCache(key: string, vectors?: number[][]): Promise<number[][] | undefined> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(cacheName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("references");
    request.onerror = request.onblocked = () => reject(new Error("cache unavailable"));
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("references", vectors ? "readwrite" : "readonly");
      const table = tx.objectStore("references");
      const operation = vectors ? table.put(vectors, key) : table.get(key);
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => {
        const result: unknown = operation.result;
        resolve(
          Array.isArray(result) &&
            result.length === 12 &&
            result.every(
              (row) => Array.isArray(row) && row.length === 384 && row.every(Number.isFinite),
            )
            ? result
            : undefined,
        );
      };
      db.close();
    };
  });
}
export async function clearModel() {
  if ("caches" in window) await caches.delete(cacheName);
  if ("indexedDB" in window)
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.deleteDatabase(cacheName);
      req.onsuccess = () => resolve();
      req.onerror = req.onblocked = () => reject(new Error("cache busy"));
    });
}
