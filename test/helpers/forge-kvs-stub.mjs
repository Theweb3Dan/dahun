// In-memory @forge/kvs stub for integration tests. The backing map
// lives on globalThis so tests can inspect/reset it even though the
// stub is loaded through the module-customization loader thread
// boundary via dynamic import in the main thread.

if (!globalThis.__dahunKvsStore) {
  globalThis.__dahunKvsStore = new Map();
}
const store = globalThis.__dahunKvsStore;

export const kvs = {
  async get(key) {
    return store.has(key) ? structuredClone(store.get(key)) : undefined;
  },
  async set(key, value) {
    store.set(key, structuredClone(value));
    return value;
  },
  async delete(key) {
    store.delete(key);
  },
};

export default { kvs };
