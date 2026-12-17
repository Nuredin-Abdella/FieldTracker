import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, it, expect, beforeEach, vi } from 'vitest';

function createSwHarness(initialCacheEntries = {}) {
  const store = new Map(Object.entries(initialCacheEntries));

  const mockCache = {
    addAll: vi.fn(async (urls) => {
      for (const url of urls) {
        if (!store.has(url)) store.set(url, new Response(`cached:${url}`, { status: 200 }));
      }
    }),
    add: vi.fn(async (url) => {
      store.set(url, new Response(`cached:${url}`, { status: 200 }));
    }),
    put: vi.fn(async (req, res) => {
      const key = typeof req === 'string' ? req : new URL(req.url).pathname;
      store.set(key, res);
    }),
    match: vi.fn(async (req) => {
      const key = typeof req === 'string' ? req : new URL(req.url).pathname;
      return store.get(key);
    }),
  };

  const listeners = new Map();
  const sandbox = {
    URL,
    Headers,
    Response,
    console: { log: vi.fn(), warn: vi.fn(), error: vi.fn() },
    fetch: vi.fn(),
    caches: {
      open: vi.fn(async () => mockCache),
      keys: vi.fn(async () => ['fieldtracks-v1']),
      delete: vi.fn(async () => true),
      match: vi.fn(async (req) => mockCache.match(req)),
    },
    self: {
      location: { origin: 'https://field-trackers.vercel.app' },
      skipWaiting: vi.fn(),
      clients: { claim: vi.fn() },
      addEventListener: (type, fn) => listeners.set(type, fn),
    },
  };
  sandbox.globalThis = sandbox;

  const swPath = path.resolve(process.cwd(), 'public/service-worker.js');
  const code = fs.readFileSync(swPath, 'utf8');
  vm.runInNewContext(code, sandbox);

  return { sandbox, listeners, store };
}

describe('Real service-worker.js SPA offline fallback', () => {
  let harness;

  beforeEach(() => {
    harness = createSwHarness({
      '/': new Response('<html><body><div id="root">SPA</div></body></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      }),
      '/index.html': new Response('<html><body><div id="root">SPA</div></body></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      }),
      '/offline.html': new Response('<html><body>No Internet Connection</body></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      }),
    });
  });

  it('serves cached /index.html instead of /offline.html when navigating to /admin/dashboard offline', async () => {
    harness.sandbox.fetch.mockRejectedValue(new Error('Network offline'));

    let responsePromise;
    const fetchHandler = harness.listeners.get('fetch');
    fetchHandler({
      request: {
        url: 'https://field-trackers.vercel.app/admin/dashboard',
        method: 'GET',
        mode: 'navigate',
        headers: new Headers({ Accept: 'text/html' }),
      },
      respondWith: (p) => {
        responsePromise = p;
      },
    });

    const response = await responsePromise;
    const text = await response.text();
    expect(response.status).toBe(200);
    expect(text).toContain('<div id="root">SPA</div>');
    expect(text).not.toContain('No Internet Connection');
  });

  it('falls back to /offline.html only when /index.html and / are not cached', async () => {
    harness.store.delete('/index.html');
    harness.store.delete('/');
    harness.sandbox.fetch.mockRejectedValue(new Error('Network offline'));

    let responsePromise;
    const fetchHandler = harness.listeners.get('fetch');
    fetchHandler({
      request: {
        url: 'https://field-trackers.vercel.app/admin/dashboard',
        method: 'GET',
        mode: 'navigate',
        headers: new Headers({ Accept: 'text/html' }),
      },
      respondWith: (p) => {
        responsePromise = p;
      },
    });

    const response = await responsePromise;
    const text = await response.text();
    expect(text).toContain('No Internet Connection');
  });

  it('does not intercept cross-origin API calls in the service worker', () => {
    const respondWith = vi.fn();
    const fetchHandler = harness.listeners.get('fetch');
    fetchHandler({
      request: {
        url: 'https://fieldtracker-5s48.onrender.com/api/v1/admin/dashboard/stats',
        method: 'GET',
        mode: 'cors',
        headers: new Headers(),
      },
      respondWith,
    });

    expect(respondWith).not.toHaveBeenCalled();
  });
});
