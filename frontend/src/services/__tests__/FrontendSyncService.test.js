import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import FrontendSyncService from '../FrontendSyncService';
import api from '../api';
import offlineDatabase from '../offline/OfflineDatabase';
import operationQueue from '../offline/OperationQueue';
import syncMetadataManager from '../offline/SyncMetadataManager';
import networkStatusMonitor from '../offline/NetworkStatusMonitor';

vi.mock('../api', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn()
  }
}));

describe('FrontendSyncService Integration', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem('accessToken', 'test-token');
    localStorage.setItem('user', JSON.stringify({ id: 'user-1', role: 'field_worker' }));
    await offlineDatabase.initialize();
    await offlineDatabase.getDatabase().reports.clear();
    await offlineDatabase.getDatabase().operations.clear();
    await offlineDatabase.getDatabase().metadata.clear();
    await operationQueue.initialize();
    await syncMetadataManager.initialize();
    networkStatusMonitor.isOnline = true;
    networkStatusMonitor.forcedStatus = true;
  });

  afterEach(() => {
    if (FrontendSyncService.retryTimer) {
      clearTimeout(FrontendSyncService.retryTimer);
      FrontendSyncService.retryTimer = null;
    }
    networkStatusMonitor.forcedStatus = null;
  });

  it('synchronizes pending create operation and updates local report state', async () => {
    const db = offlineDatabase.getDatabase();
    await db.reports.add({
      id: 'rep-sync-1',
      title: 'Broken water main near school',
      description: 'Water main has been leaking heavily for three hours.',
      category: 'broken_water_point',
      priority: 'high',
      status: 'submitted',
      userId: 'user-1',
      syncStatus: 'queued',
      createdAt: new Date().toISOString()
    });
    await syncMetadataManager.createMetadata('rep-sync-1', { syncStatus: 'queued' });
    await operationQueue.enqueue({
      id: 'op-sync-1',
      reportId: 'rep-sync-1',
      operationType: 'create',
      reportData: {
        title: 'Broken water main near school',
        description: 'Water main has been leaking heavily for three hours.',
        category: 'broken_water_point',
        status: 'submitted'
      }
    });

    api.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          syncId: 'sync-batch-1',
          processedCount: 1,
          successCount: 1,
          conflictCount: 0,
          failureCount: 0,
          results: [
            {
              operationId: 'op-sync-1',
              status: 'success',
              reportId: 'rep-sync-1',
              serverVersion: 1
            }
          ]
        }
      }
    });

    const result = await FrontendSyncService.processPendingQueue();

    expect(result.success).toBe(true);
    expect(await operationQueue.getCount()).toBe(0);
    const updatedReport = await db.reports.get('rep-sync-1');
    expect(updatedReport.syncStatus).toBe('synchronized');
    expect(updatedReport.serverVersionNumber).toBe(1);
  });

  it('preserves local report and marks pending_retry when sync fails', async () => {
    const db = offlineDatabase.getDatabase();
    await db.reports.add({
      id: 'rep-fail-1',
      title: 'Safety hazard on bridge walkway',
      description: 'Guardrail broken along east side of pedestrian bridge.',
      category: 'safety_concern',
      priority: 'high',
      status: 'submitted',
      userId: 'user-1',
      syncStatus: 'queued',
      createdAt: new Date().toISOString()
    });
    await syncMetadataManager.createMetadata('rep-fail-1', { syncStatus: 'queued' });
    await operationQueue.enqueue({
      id: 'op-fail-1',
      reportId: 'rep-fail-1',
      operationType: 'create',
      reportData: { title: 'Safety hazard on bridge walkway' }
    });

    api.post.mockRejectedValueOnce(new Error('Network Error'));

    const result = await FrontendSyncService.processPendingQueue();

    expect(result.success).toBe(false);
    const ops = await operationQueue.getOperations();
    expect(ops.length).toBe(1);
    expect(ops[0].status).toBe('retrying');
    expect(ops[0].retryCount).toBe(1);

    const localReport = await db.reports.get('rep-fail-1');
    expect(localReport).toBeDefined();
    expect(localReport.syncStatus).toBe('pending_retry');
  });

  it('skips sync safely when offline', async () => {
    networkStatusMonitor.isOnline = false;
    networkStatusMonitor.forcedStatus = false;

    const result = await FrontendSyncService.processPendingQueue();

    expect(result.skipped).toBe(true);
    expect(result.reason).toBe('offline');
    expect(api.post).not.toHaveBeenCalled();
  });
});
