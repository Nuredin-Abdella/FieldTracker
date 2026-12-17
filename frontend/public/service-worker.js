/**
 * FieldTracks Service Worker
 * 
 * Implements offline-first caching strategies:
 * - Network-first with SPA index.html fallback for navigation/HTML requests
 * - Cache-first for versioned assets (use cache, update in background)
 * - Network-first with cache fallback for same-origin API calls
 */

// Build metadata injected at build time by vite.config.js
const BUILD_VERSION = 'dev';
const PRECACHE_BUILD_ASSETS = [];

// Cache versioning - updated automatically on each build
const CACHE_VERSION = BUILD_VERSION === 'dev' ? '1' : BUILD_VERSION;
const CACHE_PREFIX = 'fieldtracks';
const CURRENT_CACHE_NAME = `${CACHE_PREFIX}-v${CACHE_VERSION}`;

// List of assets to cache on install (app shell + built bundles)
const ASSETS_TO_CACHE = Array.from(
  new Set([
    '/',
    '/index.html',
    '/manifest.json',
    '/offline.html',
    ...PRECACHE_BUILD_ASSETS,
  ])
);

// API endpoints
const API_PATTERNS = [
  /^\/api\//,
];

/**
 * Install Event: Cache all required static assets and app shell
 */
self.addEventListener('install', (event) => {
  console.log('[ServiceWorker] Installing...', CURRENT_CACHE_NAME);

  event.waitUntil(
    caches
      .open(CURRENT_CACHE_NAME)
      .then(async (cache) => {
        console.log('[ServiceWorker] Caching app shell assets:', ASSETS_TO_CACHE.length);
        try {
          await cache.addAll(ASSETS_TO_CACHE);
        } catch (err) {
          console.warn('[ServiceWorker] Bulk cache.addAll failed, caching individually:', err);
          await Promise.allSettled(
            ASSETS_TO_CACHE.map((asset) => cache.add(asset))
          );
        }
      })
      .catch((error) => {
        console.error('[ServiceWorker] Install failed:', error);
      })
  );

  // Skip waiting to activate immediately
  self.skipWaiting();
});

/**
 * Activate Event: Clean up old cache versions and claim clients
 */
self.addEventListener('activate', (event) => {
  console.log('[ServiceWorker] Activating...');

  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            // Delete caches that don't match current version
            if (cacheName.startsWith(CACHE_PREFIX) && cacheName !== CURRENT_CACHE_NAME) {
              console.log('[ServiceWorker] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
            return Promise.resolve();
          })
        );
      })
      .catch((error) => {
        console.error('[ServiceWorker] Activation failed:', error);
      })
  );

  // Take control of all pages immediately
  self.clients.claim();
});

/**
 * Fetch Event: Route requests to appropriate caching strategy
 */
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip chrome extension requests
  if (url.protocol === 'chrome-extension:') {
    return;
  }

  // Let cross-origin API requests go directly through api.js (which manages user-scoped offline caching)
  const isCrossOrigin = url.origin !== self.location.origin;
  const isGoogleFonts =
    url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';

  if (isCrossOrigin && !isGoogleFonts) {
    return;
  }

  // Route to appropriate strategy based on request type
  if (isHtmlFile(request)) {
    event.respondWith(networkFirstStrategy(request));
  } else if (isApiCall(request)) {
    event.respondWith(apiNetworkFirstStrategy(request));
  } else if (isVersionedAsset(request)) {
    event.respondWith(cacheFirstStrategy(request));
  } else {
    event.respondWith(cacheFirstStrategy(request));
  }
});

/**
 * Network-First Strategy: Try network first, fallback to cache / SPA shell
 * 
 * Used for: HTML files and SPA navigation requests
 */
function networkFirstStrategy(request) {
  return fetch(request)
    .then((response) => {
      // Check if response is valid
      if (!response || response.status !== 200 || response.type === 'error') {
        return getCachedResponse(request);
      }

      // Clone the response before caching
      const responseToCache = response.clone();

      caches
        .open(CURRENT_CACHE_NAME)
        .then((cache) => {
          cache.put(request, responseToCache);
        })
        .catch((error) => {
          console.error('[ServiceWorker] Error caching response:', error);
        });

      return response;
    })
    .catch(() => {
      // Network failed, try cache or SPA shell
      return getCachedResponse(request);
    });
}

/**
 * Network-First Strategy for same-origin API GET calls with 503 JSON fallback
 */
function apiNetworkFirstStrategy(request) {
  return fetch(request)
    .then((response) => {
      if (response && response.status === 200) {
        const responseToCache = response.clone();
        caches
          .open(CURRENT_CACHE_NAME)
          .then((cache) => {
            cache.put(request, responseToCache);
          })
          .catch((error) => {
            console.error('[ServiceWorker] Error caching API response:', error);
          });
      }
      return response;
    })
    .catch(async () => {
      const cached = await caches.match(request);
      if (cached) {
        return cached;
      }
      return new Response(
        JSON.stringify({
          success: false,
          offline: true,
          error: { message: 'Offline and no cached response available' },
        }),
        {
          status: 503,
          statusText: 'Service Unavailable',
          headers: new Headers({ 'Content-Type': 'application/json' }),
        }
      );
    });
}

/**
 * Cache-First Strategy: Check cache first, fallback to network
 * 
 * Used for: Versioned assets (bundle.a1b2c3.js, style.x1y2z3.css)
 * These are safe to cache because content hash changes if content changes
 */
function cacheFirstStrategy(request) {
  return caches
    .match(request)
    .then((response) => {
      if (response) {
        return response;
      }

      // Not in cache, fetch from network
      return fetch(request)
        .then((response) => {
          // Check if response is valid (allow opaque responses for cross-origin fonts)
          if (!response || (response.status !== 200 && response.type !== 'opaque')) {
            return response;
          }

          // Clone and cache the response
          const responseToCache = response.clone();

          caches
            .open(CURRENT_CACHE_NAME)
            .then((cache) => {
              cache.put(request, responseToCache);
            })
            .catch((error) => {
              console.error('[ServiceWorker] Error caching response:', error);
            });

          return response;
        })
        .catch(() => {
          // Network failed and not in cache
          return getOfflineFallback(request);
        });
    });
}

/**
 * Get cached response for a request (with SPA /index.html fallback for app routes)
 */
async function getCachedResponse(request) {
  const exactMatch = await caches.match(request, { ignoreSearch: true });
  if (exactMatch) {
    return exactMatch;
  }

  const url = new URL(request.url);
  const isOfflinePage = url.pathname === '/offline.html';

  if (!isOfflinePage && (request.mode === 'navigate' || isHtmlFile(request))) {
    const spaShell = (await caches.match('/index.html')) || (await caches.match('/'));
    if (spaShell) {
      return spaShell;
    }
  }

  // Fallback to offline.html only if SPA shell is not cached
  return getOfflineFallback(request);
}

/**
 * Get offline fallback page
 */
function getOfflineFallback(request) {
  // Only serve offline page for navigation requests (HTML files)
  if (request.mode === 'navigate') {
    return caches
      .match('/offline.html')
      .then((response) => {
        if (response) {
          return response;
        }

        // Fallback: return error response
        return new Response(
          '<!DOCTYPE html><html><body><h1>Offline</h1><p>You are offline and this page is not cached.</p></body></html>',
          {
            status: 503,
            statusText: 'Service Unavailable',
            headers: new Headers({
              'Content-Type': 'text/html; charset=utf-8',
            }),
          }
        );
      });
  }

  // For non-navigation requests (API, assets), return 404
  return new Response(null, {
    status: 404,
    statusText: 'Not Found',
  });
}

/**
 * Detect if request is for an HTML file
 */
function isHtmlFile(request) {
  const url = new URL(request.url);
  
  // Check by file extension
  if (url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
    return true;
  }

  // Check by Accept header
  if (request.headers.get('Accept')?.includes('text/html')) {
    return true;
  }

  // Navigation requests
  if (request.mode === 'navigate') {
    return true;
  }

  return false;
}

/**
 * Detect if request is for a versioned asset
 * Versioned assets have content hash in filename (e.g., bundle.a1b2c3d4e5.js)
 */
function isVersionedAsset(request) {
  const url = new URL(request.url);

  // Check for common asset types with versioning patterns
  const isAsset =
    /\.(js|css|woff2?|ttf|otf|eot|svg|png|jpg|jpeg|gif|webp|ico)(\?.*)?$/.test(url.pathname);

  if (!isAsset) {
    return false;
  }

  // Check if filename contains hash pattern (e.g., bundle.abc123def456.js)
  // Look for: dot followed by 8+ alphanumeric characters, then file extension
  const hasVersionHash = /\.[a-zA-Z0-9]{8,}\.(js|css)$/i.test(url.pathname);

  // If it has version hash, definitely versioned
  if (hasVersionHash) {
    return true;
  }

  // For other assets, also cache with cache-first (safe approach)
  return true;
}

/**
 * Detect if request is an API call
 */
function isApiCall(request) {
  const url = new URL(request.url);

  return API_PATTERNS.some((pattern) => pattern.test(url.pathname));
}

/**
 * Handle messages from clients (for cache management, testing)
 */
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data && event.data.type === 'CLEAR_CACHE') {
    caches
      .delete(CURRENT_CACHE_NAME)
      .then(() => {
        console.log('[ServiceWorker] Cache cleared');
        event.ports[0].postMessage({ success: true });
      })
      .catch((error) => {
        console.error('[ServiceWorker] Error clearing cache:', error);
        event.ports[0].postMessage({ success: false, error: error.message });
      });
  }

  if (event.data && event.data.type === 'GET_CACHE_KEYS') {
    caches
      .keys()
      .then((keys) => {
        event.ports[0].postMessage({ keys });
      })
      .catch((error) => {
        console.error('[ServiceWorker] Error getting cache keys:', error);
        event.ports[0].postMessage({ error: error.message });
      });
  }
});

console.log('[ServiceWorker] Service Worker loaded');
