import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import offlineDatabase from '../services/offline/OfflineDatabase.js';
import { PersistenceLayer } from '../services/offline/PersistenceLayer.js';
import operationQueue from '../services/offline/OperationQueue.js';
import SyncMetadataManager from '../services/offline/SyncMetadataManager.js';
import NetworkStatusMonitor from '../services/offline/NetworkStatusMonitor.js';
import DraftManager from '../services/offline/DraftManager.js';

const OfflineContext = createContext();

class OfflineEventEmitter {
  constructor() {
    this.listeners = {};
  }

  on(eventName, callback) {
    if (!this.listeners[eventName]) {
      this.listeners[eventName] = [];
    }
    this.listeners[eventName].push(callback);
    return () => this.off(eventName, callback);
  }

  off(eventName, callback) {
    if (!this.listeners[eventName]) return;
    this.listeners[eventName] = this.listeners[eventName].filter(cb => cb !== callback);
  }

  emit(eventName, data) {
    if (!this.listeners[eventName]) return;
    this.listeners[eventName].forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`[OfflineContext] Error in event listener for ${eventName}:`, error);
      }
    });
  }
}

export function OfflineContextProvider({ children }) {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingOperationCount, setPendingOperationCount] = useState(0);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [initError, setInitError] = useState(null);
  const [offlineTime, setOfflineTime] = useState(0);
  const [draftCount, setDraftCount] = useState(0);
  const [storageQuota, setStorageQuota] = useState({ used: 0, total: 0, percent: 0 });

  const persistenceLayerRef = useRef(null);
  const operationQueueRef = useRef(null);
  const syncMetadataRef = useRef(null);
  const networkMonitorRef = useRef(null);
  const draftManagerRef = useRef(null);
  const eventEmitterRef = useRef(new OfflineEventEmitter());
  const offlineTimeIntervalRef = useRef(null);
  const currentUserIdRef = useRef(null);
  const cleanupSubscriptionsRef = useRef(null);

  // Initialize all offline services on mount
  useEffect(() => {
    const initializeOfflineServices = async () => {
      try {
        await offlineDatabase.initialize();

        persistenceLayerRef.current = new PersistenceLayer(offlineDatabase);
        operationQueueRef.current = operationQueue;
        syncMetadataRef.current = SyncMetadataManager;
        networkMonitorRef.current = NetworkStatusMonitor;
        draftManagerRef.current = DraftManager;

        // PersistenceLayer doesn't need initialization
        await operationQueueRef.current.initialize();
        await syncMetadataRef.current.initialize();
        await draftManagerRef.current.initialize();

        networkMonitorRef.current.start();
        setIsOnline(networkMonitorRef.current.isOnline);

        const count = await operationQueueRef.current.getCount();
        setPendingOperationCount(count);

        networkMonitorRef.current.subscribe((newStatus) => {
          const isOnlineNow = newStatus === 'online';
          setIsOnline(isOnlineNow);
          eventEmitterRef.current.emit('status-changed', { isOnline: isOnlineNow });
        });

        const unsubscribeOpQueue = operationQueueRef.current.subscribe('operation-enqueued', async () => {
          const count = await operationQueueRef.current.getCount();
          setPendingOperationCount(count);
        });

        const unsubscribeOpCompleted = operationQueueRef.current.subscribe('operation-completed', async () => {
          const count = await operationQueueRef.current.getCount();
          setPendingOperationCount(count);
        });

        const unsubscribeDraft = draftManagerRef.current.subscribe(async (eventName) => {
          if (['draft-created', 'draft-deleted', 'draft-converted'].includes(eventName)) {
            if (currentUserIdRef.current) {
              const count = await draftManagerRef.current.getDraftCount(currentUserIdRef.current);
              setDraftCount(count);
            }
          }
        });

        cleanupSubscriptionsRef.current = () => {
          unsubscribeOpQueue();
          unsubscribeOpCompleted();
          unsubscribeDraft();
        };

        setIsInitialized(true);
        console.log('[OfflineContext] Offline services initialized successfully');
      } catch (error) {
        console.error('[OfflineContext] Failed to initialize offline services:', error);
        setInitError(error.message);
        setIsInitialized(true);
      }
    };

    initializeOfflineServices();

    return () => {
      if (cleanupSubscriptionsRef.current) {
        cleanupSubscriptionsRef.current();
      }
      if (networkMonitorRef.current) {
        networkMonitorRef.current.stop();
      }
      if (draftManagerRef.current) {
        draftManagerRef.current.cleanup();
      }
      if (offlineTimeIntervalRef.current) {
        clearInterval(offlineTimeIntervalRef.current);
      }
    };
  }, []);

  // Update offline time periodically
  useEffect(() => {
    if (!networkMonitorRef.current) return;

    const updateOfflineTime = () => {
      if (!networkMonitorRef.current.isOnline) {
        setOfflineTime(networkMonitorRef.current.getTimeOffline());
      } else {
        setOfflineTime(0);
      }
    };

    updateOfflineTime();
    offlineTimeIntervalRef.current = setInterval(updateOfflineTime, 1000);

    return () => {
      if (offlineTimeIntervalRef.current) {
        clearInterval(offlineTimeIntervalRef.current);
      }
    };
  }, [isOnline]);

  const getStorageQuota = useCallback(async () => {
    try {
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        const estimate = await navigator.storage.estimate();
        const used = estimate.usage || 0;
        const total = estimate.quota || 0;
        const percent = total > 0 ? Math.round((used / total) * 100) : 0;
        return { used, total, percent };
      }
      return { used: 0, total: 0, percent: 0 };
    } catch (error) {
      console.error('[OfflineContext] Error getting storage quota:', error);
      return { used: 0, total: 0, percent: 0 };
    }
  }, []);

  const getDraftCount = useCallback(async () => {
    try {
      if (!draftManagerRef.current || !currentUserIdRef.current) {
        return 0;
      }
      return await draftManagerRef.current.getDraftCount(currentUserIdRef.current);
    } catch (error) {
      console.error('[OfflineContext] Error getting draft count:', error);
      return 0;
    }
  }, []);

  const refreshOfflineState = useCallback(async () => {
    try {
      if (operationQueueRef.current) {
        const count = await operationQueueRef.current.getCount();
        setPendingOperationCount(count);
      }
      const drafts = await getDraftCount();
      setDraftCount(drafts);
      const quota = await getStorageQuota();
      setStorageQuota(quota);
      if (networkMonitorRef.current) {
        setOfflineTime(networkMonitorRef.current.getTimeOffline());
      }
      console.log('[OfflineContext] Refreshed offline state');
    } catch (error) {
      console.error('[OfflineContext] Error refreshing offline state:', error);
    }
  }, [getDraftCount, getStorageQuota]);

  const createReport = useCallback(async (reportData) => {
    if (!persistenceLayerRef.current) {
      throw new Error('Offline services not initialized');
    }

    const report = {
      id: generateUUID(),
      ...reportData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      localVersionNumber: 1,
      serverVersionNumber: 0,
      syncStatus: 'pending_initial_sync'
    };

    await persistenceLayerRef.current.reports.createReport(report);
    await syncMetadataRef.current.createMetadata(report.id, {
      reportId: report.id,
      localVersionNumber: 1,
      serverVersionNumber: 0,
      syncStatus: 'pending_initial_sync',
      lastSyncedAt: null,
      hasConflict: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const operation = {
      id: generateUUID(),
      reportId: report.id,
      userId: reportData.creator?.id,
      operationType: 'create',
      timestamp: new Date().toISOString(),
      reportData: report,
      changes: null,
      localVersionNumber: 1,
      serverVersionNumber: 0,
      lastKnownServerVersionNumber: 0,
      timestamp_of_edit: new Date().toISOString(),
      idempotencyKey: `${report.id}_create_${Date.now()}`,
      status: 'pending',
      retryCount: 0
    };

    await operationQueueRef.current.enqueue(operation);
    const count = await operationQueueRef.current.getCount();
    setPendingOperationCount(count);
    eventEmitterRef.current.emit('operation-queued', { operation });
    eventEmitterRef.current.emit('report-created', { report });
    return report;
  }, []);

  const updateReport = useCallback(async (reportId, updates) => {
    if (!persistenceLayerRef.current) {
      throw new Error('Offline services not initialized');
    }

    const report = await persistenceLayerRef.current.reports.readReport(reportId);
    if (!report) {
      throw new Error(`Report ${reportId} not found`);
    }

    const changes = {};
    for (const [key, value] of Object.entries(updates)) {
      if (report[key] !== value) {
        changes[key] = { oldValue: report[key], newValue: value };
      }
    }

    const updatedReport = {
      ...report,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    await persistenceLayerRef.current.reports.updateReport(updatedReport);
    await syncMetadataRef.current.incrementLocalVersion(reportId);
    const metadata = await syncMetadataRef.current.readMetadata(reportId);

    const operation = {
      id: generateUUID(),
      reportId,
      userId: report.creator?.id,
      operationType: 'update',
      timestamp: new Date().toISOString(),
      reportData: updates,
      changes,
      localVersionNumber: metadata?.localVersionNumber || report.localVersionNumber + 1,
      serverVersionNumber: metadata?.serverVersionNumber || report.serverVersionNumber,
      lastKnownServerVersionNumber: metadata?.serverVersionNumber || 0,
      timestamp_of_edit: new Date().toISOString(),
      idempotencyKey: `${reportId}_update_${Date.now()}`,
      status: 'pending',
      retryCount: 0
    };

    await operationQueueRef.current.enqueue(operation);
    const count = await operationQueueRef.current.getCount();
    setPendingOperationCount(count);
    eventEmitterRef.current.emit('operation-queued', { operation });
    eventEmitterRef.current.emit('report-updated', { report: updatedReport });
    return updatedReport;
  }, []);

  const deleteReport = useCallback(async (reportId) => {
    if (!persistenceLayerRef.current) {
      throw new Error('Offline services not initialized');
    }

    const report = await persistenceLayerRef.current.reports.readReport(reportId);
    if (!report) {
      throw new Error(`Report ${reportId} not found`);
    }

    await persistenceLayerRef.current.reports.deleteReport(reportId);

    const operation = {
      id: generateUUID(),
      reportId,
      userId: report.creator?.id,
      operationType: 'delete',
      timestamp: new Date().toISOString(),
      reportData: report,
      changes: null,
      localVersionNumber: report.localVersionNumber,
      serverVersionNumber: report.serverVersionNumber,
      lastKnownServerVersionNumber: report.serverVersionNumber,
      timestamp_of_edit: new Date().toISOString(),
      idempotencyKey: `${reportId}_delete_${Date.now()}`,
      status: 'pending',
      retryCount: 0
    };

    await operationQueueRef.current.enqueue(operation);
    const count = await operationQueueRef.current.getCount();
    setPendingOperationCount(count);
    eventEmitterRef.current.emit('operation-queued', { operation });
    eventEmitterRef.current.emit('report-deleted', { reportId });
    return true;
  }, []);

  const saveDraft = useCallback(async (userId, draftData) => {
    if (!draftManagerRef.current) {
      throw new Error('Offline services not initialized');
    }

    currentUserIdRef.current = userId;
    const draftId = await draftManagerRef.current.createDraft(userId, draftData);
    const count = await draftManagerRef.current.getDraftCount(userId);
    setDraftCount(count);
    eventEmitterRef.current.emit('draft-created', { draftId });
    return draftId;
  }, []);

  const getOperations = useCallback(async (options = {}) => {
    if (!operationQueueRef.current) {
      throw new Error('Offline services not initialized');
    }
    return await operationQueueRef.current.getOperations(options);
  }, []);

  const removeOperation = useCallback(async (operationId) => {
    if (!operationQueueRef.current) {
      throw new Error('Offline services not initialized');
    }

    await operationQueueRef.current.removeOperation(operationId);
    const count = await operationQueueRef.current.getCount();
    setPendingOperationCount(count);
    eventEmitterRef.current.emit('operation-removed', { operationId });
  }, []);

  const value = {
    isOnline,
    pendingOperationCount,
    pendingOperations: pendingOperationCount,
    lastSyncTime,
    isInitialized,
    initError,
    offlineTime,
    draftCount,
    storageQuota,
    persistenceLayer: persistenceLayerRef.current,
    operationQueue: operationQueueRef.current,
    syncMetadata: syncMetadataRef.current,
    networkMonitor: networkMonitorRef.current,
    draftManager: draftManagerRef.current,
    createReport,
    updateReport,
    deleteReport,
    saveDraft,
    getOperations,
    removeOperation,
    refreshOfflineState,
    on: (eventName, callback) => eventEmitterRef.current.on(eventName, callback),
    off: (eventName, callback) => eventEmitterRef.current.off(eventName, callback),
  };

  return (
    <OfflineContext.Provider value={value}>
      {children}
    </OfflineContext.Provider>
  );
}

export function useOfflineContext() {
  const context = useContext(OfflineContext);
  if (!context) {
    throw new Error('useOfflineContext must be used within OfflineContextProvider');
  }
  return context;
}

export function useOffline() {
  const context = useContext(OfflineContext);
  if (!context) {
    throw new Error('useOffline must be used within OfflineContextProvider');
  }
  return {
    isOnline: context.isOnline,
    pendingOperations: context.pendingOperations,
    offlineTime: context.offlineTime,
    draftCount: context.draftCount,
    storageQuota: context.storageQuota,
    refreshOfflineState: context.refreshOfflineState
  };
}

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export default OfflineContext;



