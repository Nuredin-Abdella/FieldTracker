/**
 * FieldTracks Service Worker
 * 
 * Implements offline-first caching strategies:
 * - Network-first for HTML files (always try network first, fallback to cache)
 * - Cache-first for versioned assets (use cache, update in background)
 * - Stale-while-revalidate for API calls (serve from cache while updating)
 */

// Cache versioning - updated on each build
const CACHE_VERSION = '1';
const CACHE_PREFIX = 'fieldtracks';
const CURRENT_CACHE_NAME = `${CACHE_PREFIX}-v${CACHE_VERSION}`;

// List of assets to cache on install (app shell)
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/offline.html',
];

// API endpoints that should use stale-while-revalidate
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
      .then((cache) => {
        console.log('[ServiceWorker] Caching app shell assets');
        return cache.addAll(ASSETS_TO_CACHE);
      })
      .catch((error) => {
        console.error('[ServiceWorker] Install failed:', error);
        // Don't throw - allow service worker to install even if some assets fail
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

  // Route to appropriate strategy based on request type
  if (isHtmlFile(request)) {
    event.respondWith(networkFirstStrategy(request));
  } else if (isVersionedAsset(request)) {
    event.respondWith(cacheFirstStrategy(request));
  } else if (isApiCall(request)) {
    event.respondWith(staleWhileRevalidateStrategy(request));
  } else {
    event.respondWith(cacheFirstStrategy(request));
  }
});

/**
 * Network-First Strategy: Try network first, fallback to cache
 * 
 * Used for: HTML files (need freshness, but can degrade gracefully)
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
      // Network failed, try cache
      return getCachedResponse(request);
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
          // Check if response is valid
          if (!response || response.status !== 200) {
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
 * Stale-While-Revalidate Strategy: Serve from cache, update in background
 * 
 * Used for: API calls (serve cached data immediately, refresh silently)
 */
function staleWhileRevalidateStrategy(request) {
  return caches
    .match(request)
    .then((response) => {
      // Create a fetch request to update cache in background
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (!networkResponse || networkResponse.status !== 200) {
            return networkResponse;
          }

          // Update cache with fresh response
          const responseToCache = networkResponse.clone();
          caches
            .open(CURRENT_CACHE_NAME)
            .then((cache) => {
              cache.put(request, responseToCache);
            })
            .catch((error) => {
              console.error('[ServiceWorker] Error updating cache:', error);
            });

          return networkResponse;
        })
        .catch((error) => {
          console.error('[ServiceWorker] Background fetch failed:', error);
          // Return cached response if available
          return response;
        });

      // Return cached response immediately if available, otherwise wait for network
      return response || fetchPromise;
    });
}

/**
 * Get cached response for a request
 */
function getCachedResponse(request) {
  return caches
    .match(request)
    .then((response) => {
      if (response) {
        return response;
      }

      // Try to serve offline.html as fallback
      return getOfflineFallback(request);
    });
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
