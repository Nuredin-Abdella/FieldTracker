/**
 * Frontend Sync Service
 * Handles automatic and manual synchronization of queued offline operations
 * with locking, exponential backoff retry, idempotency, and conflict handling.
 */

import api from './api';
import offlineDatabase from './offline/OfflineDatabase';
import operationQueue from './offline/OperationQueue';
import syncMetadataManager from './offline/SyncMetadataManager';
import networkStatusMonitor from './offline/NetworkStatusMonitor';
import { PersistenceLayer } from './offline/PersistenceLayer';

const MAX_RETRIES = 5;
const BASE_RETRY_DELAY_MS = 2000;
const MAX_RETRY_DELAY_MS = 60000;

class FrontendSyncService {
  static isSyncing = false;
  static activeSyncPromise = null;
  static retryTimer = null;
  static listeners = [];

  static subscribe(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  static _emit(event, payload) {
    this.listeners.forEach((cb) => {
      try {
        cb(event, payload);
      } catch (err) {
        console.error('[FrontendSyncService] Listener error:', err);
      }
    });
  }

  static getDeviceId() {
    let deviceId = localStorage.getItem('deviceId');
    if (!deviceId) {
      deviceId = `web_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem('deviceId', deviceId);
    }
    return deviceId;
  }

  static calculateBackoffDelay(retryCount) {
    const exp = BASE_RETRY_DELAY_MS * Math.pow(2, Math.max(0, retryCount));
    return Math.min(exp, MAX_RETRY_DELAY_MS);
  }

  /**
   * Synchronize a raw batch of operations with the backend API
   */
  static async syncOperations(operations, userId) {
    try {
      const response = await api.post('/sync', {
        operations,
        deviceId: this.getDeviceId(),
        userId
      });
      return response.data;
    } catch (error) {
      console.error('[FrontendSyncService] Sync failed:', error);
      return {
        success: false,
        statusCode: error.response?.status || null,
        error:
          error.response?.data?.error?.message ||
          error.response?.data?.error ||
          error.message,
        data: null
      };
    }
  }

  /**
   * Drain the persistent OperationQueue safely with locking and backoff.
   */
  static async processPendingQueue({ force = false } = {}) {
    if (this.activeSyncPromise) {
      return this.activeSyncPromise;
    }

    const token = localStorage.getItem('accessToken');
    if (!token) {
      return { success: false, skipped: true, reason: 'unauthenticated' };
    }

    const statusInfo = networkStatusMonitor.getStatusInfo();
    if (!statusInfo.isOnline) {
      return { success: false, skipped: true, reason: 'offline' };
    }

    this.activeSyncPromise = this._runSync({ force }).finally(() => {
      this.isSyncing = false;
      this.activeSyncPromise = null;
    });

    return this.activeSyncPromise;
  }

  static async _runSync({ force = false } = {}) {
    this.isSyncing = true;
    this._emit('sync-started', {});

    try {
      const db = offlineDatabase.getDatabase();
      if (!db) {
        return { success: false, skipped: true, reason: 'db_not_initialized' };
      }

      const persistence = new PersistenceLayer(offlineDatabase);
      await syncMetadataManager.initialize();

      // Recover any interrupted operations left in 'syncing' state
      const interrupted = await operationQueue.getOperations({ status: 'syncing' });
      for (const op of interrupted) {
        await operationQueue.updateStatus(op.id, 'pending');
      }

      const operations = force
        ? await operationQueue.getOperations({ status: ['pending', 'retrying', 'failed'] })
        : await operationQueue.getRetryableOperations();

      if (operations.length === 0) {
        this._emit('sync-completed', {
          processedCount: 0,
          successCount: 0,
          conflictCount: 0,
          failureCount: 0
        });
        return {
          success: true,
          data: {
            processedCount: 0,
            successCount: 0,
            conflictCount: 0,
            failureCount: 0,
            results: []
          }
        };
      }

      // Mark queued items as synchronizing
      for (const op of operations) {
        await operationQueue.updateStatus(op.id, 'syncing');
        await this._updateLocalReportSyncStatus(persistence, op.reportId, 'synchronizing');
      }

      const payloadOps = operations.map((op) => ({
        id: op.id,
        reportId: op.reportId,
        operationType: op.operationType,
        reportData: op.reportData,
        localVersionNumber: op.metadata?.localVersionNumber || op.reportData?.localVersionNumber || 1,
        serverVersionNumber: op.metadata?.serverVersionNumber || op.reportData?.serverVersionNumber || 0,
        lastKnownServerVersionNumber: op.metadata?.serverVersionNumber || 0,
        idempotencyKey: op.idempotencyKey
      }));

      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const result = await this.syncOperations(payloadOps, user.id);

      if (!result || !result.success || !result.data) {
        const isUnauthorized = result?.statusCode === 401;
        await this._handleBatchFailure(operations, persistence, result?.error || 'Network error', isUnauthorized);
        this._emit('sync-failed', { error: result?.error || 'Sync failed' });
        return result;
      }

      const { results = [] } = result.data;
      const resultByOpId = new Map(results.map((r) => [r.operationId, r]));

      for (const op of operations) {
        const opResult = resultByOpId.get(op.id);
        if (!opResult) {
          await this._scheduleRetryOrFail(op, persistence, 'Missing server acknowledgment');
          continue;
        }

        if (opResult.status === 'success') {
          await operationQueue.markAsCompleted(op.id);
          await this._handleOperationSuccess(persistence, op, opResult);
        } else if (opResult.status === 'conflict') {
          await operationQueue.markAsFailed(op.id, opResult.error || 'Version conflict');
          await this._handleOperationConflict(persistence, op, opResult);
        } else {
          await this._scheduleRetryOrFail(op, persistence, opResult.error || 'Sync failed');
        }
      }

      this._emit('sync-completed', result.data);
      return result;
    } catch (error) {
      console.error('[FrontendSyncService] Unexpected sync error:', error);
      this._emit('sync-failed', { error: error.message });
      return { success: false, error: error.message, data: null };
    }
  }

  static async _handleOperationSuccess(persistence, op, opResult) {
    try {
      const existingReport = await persistence.reports.readReport(op.reportId);
      if (existingReport) {
        const updatedReport = {
          ...existingReport,
          ...(opResult.report || {}),
          syncStatus: 'synchronized',
          serverVersionNumber: opResult.serverVersion || existingReport.serverVersionNumber || 1,
          lastSyncedAt: new Date().toISOString()
        };
        await persistence.reports.updateReport(updatedReport);
      }

      const existingMeta = await syncMetadataManager.readMetadata(op.reportId);
      if (existingMeta) {
        await syncMetadataManager.updateMetadata(op.reportId, {
          syncStatus: 'synchronized',
          serverVersionNumber: opResult.serverVersion || existingMeta.serverVersionNumber || 1,
          lastSyncedAt: new Date().toISOString(),
          hasConflict: false,
          conflictFields: []
        });
      }
    } catch (err) {
      console.warn('[FrontendSyncService] Failed updating local report after sync:', err.message);
    }
  }

  static async _handleOperationConflict(persistence, op, opResult) {
    try {
      const existingReport = await persistence.reports.readReport(op.reportId);
      if (existingReport) {
        await persistence.reports.updateReport({
          ...existingReport,
          syncStatus: 'conflict',
          conflictDetails: opResult.conflict || null,
          syncError: opResult.error || 'Version conflict'
        });
      }

      const existingMeta = await syncMetadataManager.readMetadata(op.reportId);
      if (existingMeta) {
        await syncMetadataManager.markConflict(op.reportId, ['server_version']);
      }
    } catch (err) {
      console.warn('[FrontendSyncService] Failed marking local conflict:', err.message);
    }
  }

  static async _handleBatchFailure(operations, persistence, errorMessage, isUnauthorized = false) {
    for (const op of operations) {
      if (isUnauthorized) {
        await operationQueue.updateStatus(op.id, 'pending');
        await this._updateLocalReportSyncStatus(persistence, op.reportId, 'queued', errorMessage);
      } else {
        await this._scheduleRetryOrFail(op, persistence, errorMessage);
      }
    }
  }

  static async _scheduleRetryOrFail(op, persistence, errorMessage) {
    const nextRetryCount = (op.retryCount || 0) + 1;
    if (nextRetryCount >= MAX_RETRIES) {
      await operationQueue.markAsFailed(op.id, errorMessage);
      await this._updateLocalReportSyncStatus(persistence, op.reportId, 'failed', errorMessage);
      return;
    }

    const delay = this.calculateBackoffDelay(op.retryCount || 0);
    const nextRetryAt = Date.now() + delay;
    await operationQueue.markAsRetrying(op.id, errorMessage, nextRetryAt);
    await this._updateLocalReportSyncStatus(persistence, op.reportId, 'pending_retry', errorMessage);

    this._scheduleRetryTimer(delay);
  }

  static _scheduleRetryTimer(delayMs) {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
    }
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.processPendingQueue();
    }, delayMs);
  }

  static async _updateLocalReportSyncStatus(persistence, reportId, syncStatus, syncError = null) {
    try {
      const report = await persistence.reports.readReport(reportId);
      if (report) {
        await persistence.reports.updateReport({
          ...report,
          syncStatus,
          syncError
        });
      }
      const meta = await syncMetadataManager.readMetadata(reportId);
      if (meta) {
        await syncMetadataManager.updateMetadata(reportId, { syncStatus });
      }
    } catch (err) {
      console.warn('[FrontendSyncService] Failed updating sync status:', err.message);
    }
  }

  static async retryOperation(operationId) {
    await operationQueue.updateStatus(operationId, 'pending');
    return this.processPendingQueue({ force: true });
  }

  static async resolveConflict(reportId, strategy, clientData) {
    const response = await api.post('/sync/resolve', {
      reportId,
      strategy,
      clientData
    });
    const resolved = response.data?.data;
    const persistence = new PersistenceLayer(offlineDatabase);
    const existing = await persistence.reports.readReport(reportId);
    if (existing && resolved) {
      await persistence.reports.updateReport({
        ...existing,
        ...resolved,
        syncStatus: 'synchronized',
        conflictDetails: null,
        syncError: null
      });
    }
    const ops = await operationQueue.getOperations({ reportId });
    for (const op of ops) {
      await operationQueue.markAsCompleted(op.id);
    }
    return resolved;
  }

  static async getTestSyncStatus() {
    try {
      const response = await api.get('/sync/status');
      return response.data;
    } catch (error) {
      console.error('[FrontendSyncService] Error getting sync status:', error);
      return null;
    }
  }
}

export default FrontendSyncService;
