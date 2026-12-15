import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import offlineDatabase from '../services/offline/OfflineDatabase.js';
import { PersistenceLayer } from '../services/offline/PersistenceLayer.js';
import operationQueue from '../services/offline/OperationQueue.js';
import SyncMetadataManager from '../services/offline/SyncMetadataManager.js';
import NetworkStatusMonitor from '../services/offline/NetworkStatusMonitor.js';
import DraftManager from '../services/offline/DraftManager.js';
import FrontendSyncService from '../services/FrontendSyncService.js';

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
    this.listeners[eventName] = this.listeners[eventName].filter((cb) => cb !== callback);
  }

  emit(eventName, data) {
    if (!this.listeners[eventName]) return;
    this.listeners[eventName].forEach((callback) => {
      try {
        callback(data);
      } catch (error) {
        console.error(`[OfflineContext] Error in event listener for ${eventName}:`, error);
      }
    });
  }
}

function generateUUID() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function resolveUserId(reportData) {
  if (reportData?.userId) return reportData.userId;
  if (reportData?.creatorId) return reportData.creatorId;
  if (reportData?.creator_id) return reportData.creator_id;
  if (reportData?.creator?.id) return reportData.creator.id;
  try {
    const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
    return storedUser?.id || null;
  } catch {
    return null;
  }
}

export function OfflineContextProvider({ children }) {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingOperationCount, setPendingOperationCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [lastSyncError, setLastSyncError] = useState(null);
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

  const syncNow = useCallback(async (options = {}) => {
    const result = await FrontendSyncService.processPendingQueue(options);
    if (operationQueueRef.current) {
      const count = await operationQueueRef.current.getCount();
      setPendingOperationCount(count);
    }
    return result;
  }, []);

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

        await operationQueueRef.current.initialize();
        await syncMetadataRef.current.initialize();
        await draftManagerRef.current.initialize();

        networkMonitorRef.current.start();
        const onlineNow = networkMonitorRef.current.isOnline;
        setIsOnline(onlineNow);

        const count = await operationQueueRef.current.getCount();
        setPendingOperationCount(count);

        const refreshCount = async () => {
          const newCount = await operationQueueRef.current.getCount();
          setPendingOperationCount(newCount);
        };

        const unsubscribeNet = networkMonitorRef.current.subscribe((newStatus) => {
          const isOnlineNow = newStatus === 'online';
          setIsOnline(isOnlineNow);
          eventEmitterRef.current.emit('status-changed', { isOnline: isOnlineNow });
          if (isOnlineNow) {
            FrontendSyncService.processPendingQueue();
          }
        });

        const unsubscribeOpEnqueued = operationQueueRef.current.subscribe('operation-enqueued', refreshCount);
        const unsubscribeOpDequeued = operationQueueRef.current.subscribe('operation-dequeued', refreshCount);
        const unsubscribeOpCompleted = operationQueueRef.current.subscribe('operation-completed', refreshCount);
        const unsubscribeOpFailed = operationQueueRef.current.subscribe('operation-failed', refreshCount);
        const unsubscribeOpRetrying = operationQueueRef.current.subscribe('operation-retrying', refreshCount);
        const unsubscribeOpStatus = operationQueueRef.current.subscribe('operation-status-changed', refreshCount);

        const unsubscribeSyncService = FrontendSyncService.subscribe(async (event, data) => {
          if (event === 'sync-started') {
            setIsSyncing(true);
            setLastSyncError(null);
          } else if (event === 'sync-completed') {
            setIsSyncing(false);
            setLastSyncTime(new Date().toISOString());
            await refreshCount();
            eventEmitterRef.current.emit('sync-completed', data);
          } else if (event === 'sync-failed') {
            setIsSyncing(false);
            setLastSyncError(data?.error || 'Synchronization failed');
            await refreshCount();
            eventEmitterRef.current.emit('sync-failed', data);
          }
        });

        const unsubscribeDraft = draftManagerRef.current.subscribe(async (eventName) => {
          if (['draft-created', 'draft-deleted', 'draft-converted'].includes(eventName)) {
            if (currentUserIdRef.current) {
              const dCount = await draftManagerRef.current.getDraftCount(currentUserIdRef.current);
              setDraftCount(dCount);
            }
          }
        });

        const handleVisibilityChange = () => {
          if (document.visibilityState === 'visible' && networkMonitorRef.current?.isOnline) {
            FrontendSyncService.processPendingQueue();
          }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);

        cleanupSubscriptionsRef.current = () => {
          unsubscribeNet();
          unsubscribeOpEnqueued();
          unsubscribeOpDequeued();
          unsubscribeOpCompleted();
          unsubscribeOpFailed();
          unsubscribeOpRetrying();
          unsubscribeOpStatus();
          unsubscribeSyncService();
          unsubscribeDraft();
          document.removeEventListener('visibilitychange', handleVisibilityChange);
        };

        setIsInitialized(true);

        // Trigger initial sync on app startup if online and pending operations exist
        if (onlineNow && count > 0) {
          FrontendSyncService.processPendingQueue();
        }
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
    } catch (error) {
      console.error('[OfflineContext] Error refreshing offline state:', error);
    }
  }, [getDraftCount, getStorageQuota]);

  const createReport = useCallback(async (reportData) => {
    if (!persistenceLayerRef.current) {
      throw new Error('Offline services not initialized');
    }

    const userId = resolveUserId(reportData);
    if (!userId) {
      throw new Error('Authenticated user ID is required to create a report');
    }
    currentUserIdRef.current = userId;

    const reportId = reportData.id || generateUUID();
    const now = reportData.createdAt || new Date().toISOString();
    const networkState = networkMonitorRef.current?.isOnline ? 'online' : 'offline';

    const locationObj =
      reportData.location && typeof reportData.location === 'object'
        ? {
            lat: reportData.location.lat ?? reportData.location.latitude ?? reportData.location_lat ?? null,
            lng: reportData.location.lng ?? reportData.location.longitude ?? reportData.location_lng ?? null,
            address: reportData.location.address ?? reportData.locationAddress ?? ''
          }
        : {
            lat: reportData.locationLat ?? reportData.location_lat ?? null,
            lng: reportData.locationLng ?? reportData.location_lng ?? null,
            address: reportData.locationAddress ?? (typeof reportData.location === 'string' ? reportData.location : '')
          };

    const report = {
      id: reportId,
      title: reportData.title,
      description: reportData.description,
      category: reportData.category,
      priority: reportData.priority || 'medium',
      status: reportData.status || 'draft',
      location: locationObj,
      location_lat: locationObj.lat,
      location_lng: locationObj.lng,
      userId,
      creatorId: userId,
      createdNetworkStatus: networkState,
      deviceId: FrontendSyncService.getDeviceId(),
      createdAt: now,
      updatedAt: now,
      localVersionNumber: 1,
      serverVersionNumber: 0,
      syncStatus: 'queued'
    };

    await persistenceLayerRef.current.reports.createReport(report);
    await syncMetadataRef.current.createMetadata(report.id, {
      reportId: report.id,
      localVersionNumber: 1,
      serverVersionNumber: 0,
      syncStatus: 'queued',
      lastSyncedAt: null,
      hasConflict: false,
      createdAt: now,
      updatedAt: now
    });

    const operation = {
      id: generateUUID(),
      reportId: report.id,
      userId,
      operationType: 'create',
      timestamp: now,
      reportData: report,
      changes: null,
      metadata: {
        localVersionNumber: 1,
        serverVersionNumber: 0,
        timestamp: Date.now()
      },
      idempotencyKey: `${report.id}_create_${generateUUID()}`,
      status: 'pending',
      retryCount: 0
    };

    await operationQueueRef.current.enqueue(operation);
    const count = await operationQueueRef.current.getCount();
    setPendingOperationCount(count);
    eventEmitterRef.current.emit('operation-queued', { operation });
    eventEmitterRef.current.emit('report-created', { report });

    if (networkMonitorRef.current?.isOnline) {
      // Trigger automatic sync immediately when online
      FrontendSyncService.processPendingQueue();
    }

    return report;
  }, []);

  const updateReport = useCallback(async (reportId, updates) => {
    if (!persistenceLayerRef.current) {
      throw new Error('Offline services not initialized');
    }

    let report = await persistenceLayerRef.current.reports.readReport(reportId);
    const userId = resolveUserId({ ...report, ...updates });

    if (!report) {
      report = {
        id: reportId,
        ...updates,
        userId,
        creatorId: userId,
        localVersionNumber: updates.localVersionNumber || 1,
        serverVersionNumber: updates.serverVersionNumber || 1,
        createdAt: updates.createdAt || new Date().toISOString()
      };
      await persistenceLayerRef.current.reports.createReport(report);
      await syncMetadataRef.current.createMetadata(reportId, {
        reportId,
        localVersionNumber: report.localVersionNumber,
        serverVersionNumber: report.serverVersionNumber,
        syncStatus: 'queued'
      });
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
      syncStatus: 'queued',
      updatedAt: new Date().toISOString()
    };

    await persistenceLayerRef.current.reports.updateReport(updatedReport);
    await syncMetadataRef.current.incrementLocalVersion(reportId);
    await syncMetadataRef.current.updateSyncStatus(reportId, 'queued');
    const metadata = await syncMetadataRef.current.readMetadata(reportId);

    const operation = {
      id: generateUUID(),
      reportId,
      userId,
      operationType: 'update',
      timestamp: new Date().toISOString(),
      reportData: updates,
      changes,
      metadata: {
        localVersionNumber: metadata?.localVersionNumber || (report.localVersionNumber || 1) + 1,
        serverVersionNumber: metadata?.serverVersionNumber || report.serverVersionNumber || 0,
        timestamp: Date.now()
      },
      idempotencyKey: `${reportId}_update_${generateUUID()}`,
      status: 'pending',
      retryCount: 0
    };

    await operationQueueRef.current.enqueue(operation);
    const count = await operationQueueRef.current.getCount();
    setPendingOperationCount(count);
    eventEmitterRef.current.emit('operation-queued', { operation });
    eventEmitterRef.current.emit('report-updated', { report: updatedReport });

    if (networkMonitorRef.current?.isOnline) {
      FrontendSyncService.processPendingQueue();
    }

    return updatedReport;
  }, []);

  const deleteReport = useCallback(async (reportId) => {
    if (!persistenceLayerRef.current) {
      throw new Error('Offline services not initialized');
    }

    const report = await persistenceLayerRef.current.reports.readReport(reportId);
    const userId = resolveUserId(report);
    const metadata = await syncMetadataRef.current.readMetadata(reportId);

    if (report) {
      await persistenceLayerRef.current.reports.updateReport({
        ...report,
        isDeleted: true,
        syncStatus: 'queued'
      });
    }

    const operation = {
      id: generateUUID(),
      reportId,
      userId,
      operationType: 'delete',
      timestamp: new Date().toISOString(),
      reportData: {},
      metadata: {
        localVersionNumber: metadata?.localVersionNumber || 1,
        serverVersionNumber: metadata?.serverVersionNumber || report?.serverVersionNumber || 0,
        timestamp: Date.now()
      },
      idempotencyKey: `${reportId}_delete_${generateUUID()}`,
      status: 'pending',
      retryCount: 0
    };

    await operationQueueRef.current.enqueue(operation);
    const count = await operationQueueRef.current.getCount();
    setPendingOperationCount(count);
    eventEmitterRef.current.emit('operation-queued', { operation });

    if (networkMonitorRef.current?.isOnline) {
      FrontendSyncService.processPendingQueue();
    }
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
    isSyncing,
    lastSyncTime,
    lastSyncError,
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
    syncNow,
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
    isSyncing: context.isSyncing,
    lastSyncTime: context.lastSyncTime,
    lastSyncError: context.lastSyncError,
    offlineTime: context.offlineTime,
    draftCount: context.draftCount,
    storageQuota: context.storageQuota,
    getOperations: context.getOperations,
    syncNow: context.syncNow,
    refreshOfflineState: context.refreshOfflineState
  };
}

export default OfflineContext;
