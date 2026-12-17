/**
 * ApiCache - User-scoped persistent cache for GET API responses.
 * Uses IndexedDB ("FieldTracksApiCache") with an in-memory fallback so
 * all pages (including admin dashboards, lists, and detail views) continue
 * displaying their last-synced data while offline.
 */

const DB_NAME = 'FieldTracksApiCache';
const DB_VERSION = 1;
const STORE_NAME = 'entries';
const MAX_ENTRIES = 200;

function stableSerializeParams(params) {
  if (!params || typeof params !== 'object') return '';
  const entries = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .sort(([a], [b]) => a.localeCompare(b));
  if (entries.length === 0) return '';
  const search = new URLSearchParams();
  for (const [key, value] of entries) {
    search.append(key, String(value));
  }
  return search.toString();
}

export function getCurrentCacheUserId() {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return 'anonymous';
    const parsed = JSON.parse(raw);
    return parsed?.id || parsed?._id || 'anonymous';
  } catch {
    return 'anonymous';
  }
}

export function buildApiCacheKey(config, userId = getCurrentCacheUserId()) {
  const method = (config?.method || 'get').toUpperCase();
  const rawUrl = String(config?.url || '');
  const query = stableSerializeParams(config?.params);
  const fullPath = query ? `${rawUrl}${rawUrl.includes('?') ? '&' : '?'}${query}` : rawUrl;
  return `${userId}:${method}:${fullPath}`;
}

class ApiCache {
  constructor() {
    this.memory = new Map();
    this.dbPromise = null;
  }

  async _openDb() {
    if (typeof indexedDB === 'undefined') {
      return null;
    }
    if (this.dbPromise) {
      return this.dbPromise;
    }

    this.dbPromise = new Promise((resolve) => {
      try {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = (event) => {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = db.createObjectStore(STORE_NAME, { keyPath: 'key' });
            store.createIndex('userId', 'userId', { unique: false });
            store.createIndex('cachedAt', 'cachedAt', { unique: false });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
          this.dbPromise = null;
          resolve(null);
        };
      } catch {
        this.dbPromise = null;
        resolve(null);
      }
    });

    return this.dbPromise;
  }

  async get(key) {
    if (!key) return null;

    if (this.memory.has(key)) {
      return this.memory.get(key);
    }

    const db = await this._openDb();
    if (!db) return null;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => {
          const result = req.result || null;
          if (result) {
            this.memory.set(key, result);
          }
          resolve(result);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  async set(key, data, userId = getCurrentCacheUserId()) {
    if (!key || data === undefined) return;
    const entry = {
      key,
      userId,
      data,
      cachedAt: Date.now(),
    };

    this.memory.set(key, entry);
    if (this.memory.size > MAX_ENTRIES) {
      const oldestKey = this.memory.keys().next().value;
      if (oldestKey) this.memory.delete(oldestKey);
    }

    const db = await this._openDb();
    if (!db) return;

    await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(entry);

        // Trim oldest entries if store grows beyond MAX_ENTRIES
        const countReq = store.count();
        countReq.onsuccess = () => {
          if (countReq.result > MAX_ENTRIES) {
            const index = store.index('cachedAt');
            const cursorReq = index.openCursor();
            let toDelete = countReq.result - MAX_ENTRIES;
            cursorReq.onsuccess = (ev) => {
              const cursor = ev.target.result;
              if (cursor && toDelete > 0) {
                cursor.delete();
                toDelete -= 1;
                cursor.continue();
              }
            };
          }
        };

        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async clearForUser(userId) {
    if (!userId) return;
    for (const [k, v] of this.memory.entries()) {
      if (v?.userId === userId || k.startsWith(`${userId}:`)) {
        this.memory.delete(k);
      }
    }

    const db = await this._openDb();
    if (!db) return;

    await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const index = store.index('userId');
        const req = index.openCursor(IDBKeyRange.only(userId));
        req.onsuccess = (ev) => {
          const cursor = ev.target.result;
          if (cursor) {
            cursor.delete();
            cursor.continue();
          }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async clearAll() {
    this.memory.clear();
    const db = await this._openDb();
    if (!db) return;

    await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}

const apiCache = new ApiCache();
export default apiCache;
