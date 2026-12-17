import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import apiCache, { buildApiCacheKey } from '../ApiCache';
import api, { adminAPI } from '../../api';

describe('ApiCache & Offline API Fallback', () => {
  const originalOnLine = navigator.onLine;

  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify({ id: 'user-1', role: 'admin' }));
    localStorage.setItem('accessToken', 'test-token');
    await apiCache.clearAll();
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'onLine', {
      value: originalOnLine,
      configurable: true,
    });
    vi.restoreAllMocks();
  });

  it('builds user-scoped cache keys with sorted query params', () => {
    const key1 = buildApiCacheKey({ method: 'get', url: '/admin/users', params: { page: 1, role: 'admin' } });
    const key2 = buildApiCacheKey({ method: 'get', url: '/admin/users', params: { role: 'admin', page: 1 } });
    expect(key1).toBe(key2);
    expect(key1).toBe('user-1:GET:/admin/users?page=1&role=admin');
  });

  it('caches GET responses when online and serves them when offline', async () => {
    const payload = { success: true, data: { users: { total: 12, pending: 2 } } };

    // Simulate online GET success via custom adapter
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
    const onlineRes = await api.get('/admin/dashboard/stats', {
      adapter: async (config) => ({
        data: payload,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }),
    });
    expect(onlineRes.data).toEqual(payload);

    // Allow fire-and-forget cache write to settle
    await new Promise((r) => setTimeout(r, 20));

    // Simulate offline request using adminAPI
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    const offlineRes = await adminAPI.getDashboardStats();
    expect(offlineRes.status).toBe(200);
    expect(offlineRes.fromOfflineCache).toBe(true);
    expect(offlineRes.data).toEqual(payload);
  });

  it('isolates cached entries per user and clears on logout/clearAll', async () => {
    const keyUser1 = buildApiCacheKey({ method: 'get', url: '/admin/dashboard/stats' }, 'user-1');
    await apiCache.set(keyUser1, { users: { total: 5 } }, 'user-1');

    // Switch user
    localStorage.setItem('user', JSON.stringify({ id: 'user-2', role: 'field_worker' }));
    const keyUser2 = buildApiCacheKey({ method: 'get', url: '/admin/dashboard/stats' });
    expect(await apiCache.get(keyUser2)).toBeNull();

    await apiCache.clearAll();
    expect(await apiCache.get(keyUser1)).toBeNull();
  });
});
