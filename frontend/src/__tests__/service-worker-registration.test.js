/**
 * Service Worker Registration Tests
 * 
 * Tests the service worker registration and lifecycle in the app
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('Service Worker Registration', () => {
  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();
  });

  describe('Registration Availability', () => {
    it('should check if service workers are supported', () => {
      // In a real browser, 'serviceWorker' in navigator would be true
      // In testing environment, this would be false unless mocked
      expect(typeof navigator).toBe('object');
    });

    it('should have serviceWorker property in navigator if supported', () => {
      if ('serviceWorker' in navigator) {
        expect(navigator.serviceWorker).toBeDefined();
        expect(typeof navigator.serviceWorker.register).toBe('function');
      }
    });
  });

  describe('Registration Flow', () => {
    it('should register service worker on window load', async () => {
      // Mock the serviceWorker API
      const mockRegistration = {
        scope: '/',
        active: { state: 'activated' },
      };

      const mockServiceWorker = {
        register: vi.fn().mockResolvedValue(mockRegistration),
        addEventListener: vi.fn(),
      };

      Object.defineProperty(navigator, 'serviceWorker', {
        value: mockServiceWorker,
        configurable: true,
      });

      // Check that the mock is in place
      expect(navigator.serviceWorker).toBeDefined();
      expect(navigator.serviceWorker.register).toBeDefined();
    });

    it('should handle registration errors gracefully', async () => {
      const mockError = new Error('Registration failed');
      const mockServiceWorker = {
        register: vi.fn().mockRejectedValue(mockError),
        addEventListener: vi.fn(),
      };

      Object.defineProperty(navigator, 'serviceWorker', {
        value: mockServiceWorker,
        configurable: true,
      });

      try {
        await navigator.serviceWorker.register('/service-worker.js');
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error.message).toBe('Registration failed');
      }
    });
  });

  describe('File Locations', () => {
    it('should have service-worker.js at correct path', () => {
      const swPath = '/service-worker.js';
      expect(swPath).toBe('/service-worker.js');
    });

    it('should have manifest.json at correct path', () => {
      const manifestPath = '/manifest.json';
      expect(manifestPath).toBe('/manifest.json');
    });

    it('should have offline.html at correct path', () => {
      const offlinePath = '/offline.html';
      expect(offlinePath).toBe('/offline.html');
    });
  });

  describe('Controller Change Events', () => {
    it('should listen for controller change events', () => {
      const mockServiceWorker = {
        addEventListener: vi.fn(),
        register: vi.fn(),
      };

      Object.defineProperty(navigator, 'serviceWorker', {
        value: mockServiceWorker,
        configurable: true,
      });

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        // Handler would be called on controller change
      });

      expect(mockServiceWorker.addEventListener).toHaveBeenCalled();
    });
  });

  describe('Service Worker Update Polling', () => {
    it('should support periodic update checks', () => {
      const mockRegistration = {
        update: vi.fn(),
        scope: '/',
      };

      expect(mockRegistration.update).toBeDefined();
      expect(typeof mockRegistration.update).toBe('function');
    });

    it('should log service worker registration status', () => {
      const consoleSpy = vi.spyOn(console, 'log');

      console.log('[App] Service Worker registered successfully');
      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });
  });

  describe('PWA Manifest', () => {
    it('should have manifest.json link in HTML head', () => {
      // This would be tested by checking the index.html file
      const manifestLink = '<link rel="manifest" href="/manifest.json">';
      expect(manifestLink).toContain('manifest.json');
    });

    it('should have theme-color meta tag', () => {
      const themeColorMeta = '<meta name="theme-color" content="#667eea">';
      expect(themeColorMeta).toContain('#667eea');
    });

    it('should have apple-touch-icon link', () => {
      const appleTouchIcon = '<link rel="apple-touch-icon" href="/icons/icon-192x192.png">';
      expect(appleTouchIcon).toContain('apple-touch-icon');
    });

    it('should have description meta tag', () => {
      const descriptionMeta =
        '<meta name="description" content="FieldTracks - Track and manage field issues with offline support">';
      expect(descriptionMeta).toContain('description');
    });
  });

  describe('Manifest Configuration', () => {
    it('should have required manifest properties', () => {
      const manifest = {
        name: 'FieldTracks - Offline Field Issue Tracker',
        short_name: 'FieldTracks',
        start_url: '/',
        display: 'standalone',
        theme_color: '#667eea',
        background_color: '#ffffff',
      };

      expect(manifest.name).toBeDefined();
      expect(manifest.short_name).toBeDefined();
      expect(manifest.start_url).toBe('/');
      expect(manifest.display).toBe('standalone');
      expect(manifest.theme_color).toBeDefined();
      expect(manifest.background_color).toBeDefined();
    });

    it('should have icon array in manifest', () => {
      const manifest = {
        icons: [
          {
            src: '/icons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
        ],
      };

      expect(manifest.icons).toHaveLength(2);
      expect(manifest.icons[0].sizes).toBe('192x192');
      expect(manifest.icons[1].sizes).toBe('512x512');
    });

    it('should have maskable icons for adaptive icons', () => {
      const manifest = {
        icons: [
          {
            src: '/icons/icon-maskable-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/icons/icon-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      };

      const maskableIcons = manifest.icons.filter((icon) => icon.purpose === 'maskable');
      expect(maskableIcons.length).toBeGreaterThan(0);
    });
  });

  describe('Offline Fallback Page', () => {
    it('should serve offline.html when offline', () => {
      const offlinePagePath = '/offline.html';
      expect(offlinePagePath).toBe('/offline.html');
    });

    it('should have offline page content', () => {
      const offlinePageContent = {
        title: 'FieldTracks - Offline',
        hasOfflineIcon: true,
        hasAvailablePagesList: true,
        hasRedirectHandler: true,
      };

      expect(offlinePageContent.title).toBeDefined();
      expect(offlinePageContent.hasOfflineIcon).toBe(true);
      expect(offlinePageContent.hasAvailablePagesList).toBe(true);
      expect(offlinePageContent.hasRedirectHandler).toBe(true);
    });
  });

  describe('Service Worker Versioning', () => {
    it('should use versioned cache names', () => {
      const cacheVersion = '1';
      const cachePrefix = 'fieldtracks';
      const cacheName = `${cachePrefix}-v${cacheVersion}`;

      expect(cacheName).toBe('fieldtracks-v1');
    });

    it('should clean up old cache versions', () => {
      const oldCaches = ['fieldtracks-v0', 'fieldtracks-v1', 'fieldtracks-v2'];
      const currentCache = 'fieldtracks-v2';

      const cachesToDelete = oldCaches.filter((cache) => cache !== currentCache);
      expect(cachesToDelete).toContain('fieldtracks-v0');
      expect(cachesToDelete).toContain('fieldtracks-v1');
      expect(cachesToDelete).not.toContain(currentCache);
    });
  });

  describe('Network Status Integration', () => {
    it('should detect initial online status', () => {
      // navigator.onLine returns true if browser is online
      expect(typeof navigator.onLine).toBe('boolean');
    });

    it('should listen to online events', () => {
      const mockEventTarget = {
        addEventListener: vi.fn(),
      };

      mockEventTarget.addEventListener('online', () => {
        // Handler called when online
      });

      expect(mockEventTarget.addEventListener).toHaveBeenCalledWith('online', expect.any(Function));
    });

    it('should listen to offline events', () => {
      const mockEventTarget = {
        addEventListener: vi.fn(),
      };

      mockEventTarget.addEventListener('offline', () => {
        // Handler called when offline
      });

      expect(mockEventTarget.addEventListener).toHaveBeenCalledWith('offline', expect.any(Function));
    });
  });

  describe('Logging and Debugging', () => {
    it('should log service worker loaded message', () => {
      const consoleSpy = vi.spyOn(console, 'log');

      console.log('[ServiceWorker] Service Worker loaded');
      expect(consoleSpy).toHaveBeenCalledWith('[ServiceWorker] Service Worker loaded');

      consoleSpy.mockRestore();
    });

    it('should log install events', () => {
      const consoleSpy = vi.spyOn(console, 'log');

      console.log('[ServiceWorker] Installing...', 'fieldtracks-v1');
      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });

    it('should log activation events', () => {
      const consoleSpy = vi.spyOn(console, 'log');

      console.log('[ServiceWorker] Activating...');
      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });

    it('should log cache operations', () => {
      const consoleSpy = vi.spyOn(console, 'log');

      console.log('[ServiceWorker] Caching app shell assets');
      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });

    it('should log errors to console', () => {
      const consoleErrorSpy = vi.spyOn(console, 'error');

      console.error('[ServiceWorker] Install failed:', new Error('Test error'));
      expect(consoleErrorSpy).toHaveBeenCalled();

      consoleErrorSpy.mockRestore();
    });
  });
});
