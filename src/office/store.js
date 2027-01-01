// Keeps the draft, and what has been sent, in this browser. Pictures make them
// too big for localStorage.
const open = () =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open("newsletter", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("kept");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
let base;
const run = async (mode, work) => {
  base ||= open();
  const store = (await base).transaction("kept", mode).objectStore("kept");
  const request = work(store);
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const recall = (name) => run("readonly", (store) => store.get(name)).catch(() => undefined);
/** True if it was kept. */
export const keep = (name, value) => run("readwrite", (store) => store.put(value, name)).then(() => true, () => false);
