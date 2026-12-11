import { describe, it, expect, beforeEach } from 'vitest';
import SyncMetadataManager from '../SyncMetadataManager';
import offlineDatabase from '../OfflineDatabase';

/**
 * Integration tests for SyncMetadataManager
 * These tests verify the manager works correctly with realistic usage patterns
 */
describe('SyncMetadataManager Integration', () => {
  beforeEach(async () => {
    // Initialize the database first
    await offlineDatabase.initialize();
    // Then initialize the manager
    await SyncMetadataManager.initialize();
  });

  describe('Offline report creation flow', () => {
    it('should track metadata for newly created report', async () => {
      const reportId = 'report-new-' + Date.now();

      // 1. Create metadata for new report
      await SyncMetadataManager.createMetadata(reportId, {
        localVersionNumber: 1,
        serverVersionNumber: 0,
        syncStatus: 'pending_initial_sync',
      });

      // 2. Verify metadata was created
      const metadata = await SyncMetadataManager.readMetadata(reportId);
      expect(metadata).toBeDefined();
      expect(metadata.reportId).toBe(reportId);
      expect(metadata.localVersionNumber).toBe(1);
      expect(metadata.serverVersionNumber).toBe(0);
      expect(metadata.syncStatus).toBe('pending_initial_sync');
      expect(metadata.lastSyncedAt).toBeNull();
      expect(metadata.hasConflict).toBe(false);
    });
  });

  describe('Offline editing flow', () => {
    it('should increment local version on edits', async () => {
      const reportId = 'report-edit-' + Date.now();

      // Create initial metadata
      await SyncMetadataManager.createMetadata(reportId);

      // Edit 1: Increment local version
      await SyncMetadataManager.incrementLocalVersion(reportId);
      let metadata = await SyncMetadataManager.readMetadata(reportId);
      expect(metadata.localVersionNumber).toBe(2);

      // Edit 2: Increment again
      await SyncMetadataManager.incrementLocalVersion(reportId);
      metadata = await SyncMetadataManager.readMetadata(reportId);
      expect(metadata.localVersionNumber).toBe(3);

      // Update sync status
      await SyncMetadataManager.updateSyncStatus(reportId, 'pending_sync');
      metadata = await SyncMetadataManager.readMetadata(reportId);
      expect(metadata.syncStatus).toBe('pending_sync');
    });
  });

  describe('Sync and version reconciliation flow', () => {
    it('should track versions through complete sync cycle', async () => {
      const reportId = 'report-sync-' + Date.now();

      // 1. Create report offline (pending_initial_sync)
      await SyncMetadataManager.createMetadata(reportId);
      let metadata = await SyncMetadataManager.readMetadata(reportId);
      expect(metadata.syncStatus).toBe('pending_initial_sync');
      expect(metadata.localVersionNumber).toBe(1);
      expect(metadata.serverVersionNumber).toBe(0);

      // 2. Simulate sync to server
      await SyncMetadataManager.setServerVersion(reportId, 1);
      await SyncMetadataManager.updateSyncStatus(reportId, 'in_sync');
      metadata = await SyncMetadataManager.readMetadata(reportId);
      expect(metadata.syncStatus).toBe('in_sync');
      expect(metadata.serverVersionNumber).toBe(1);
      expect(metadata.lastSyncedAt).not.toBeNull();

      // 3. Edit locally while online
      await SyncMetadataManager.incrementLocalVersion(reportId);
      await SyncMetadataManager.updateSyncStatus(reportId, 'pending_sync');
      metadata = await SyncMetadataManager.readMetadata(reportId);
      expect(metadata.localVersionNumber).toBe(2);
      expect(metadata.serverVersionNumber).toBe(1);
      expect(metadata.syncStatus).toBe('pending_sync');

      // 4. Server accepts the edit
      await SyncMetadataManager.setServerVersion(reportId, 2);
      await SyncMetadataManager.updateSyncStatus(reportId, 'in_sync');
      metadata = await SyncMetadataManager.readMetadata(reportId);
      expect(metadata.localVersionNumber).toBe(2);
      expect(metadata.serverVersionNumber).toBe(2);
      expect(metadata.syncStatus).toBe('in_sync');
    });
  });

  describe('Conflict detection and resolution flow', () => {
    it('should detect and track conflict', async () => {
      const reportId = 'report-conflict-' + Date.now();

      // Create and sync report
      await SyncMetadataManager.createMetadata(reportId);
      await SyncMetadataManager.setServerVersion(reportId, 1);
      await SyncMetadataManager.updateSyncStatus(reportId, 'in_sync');

      // Detect conflict
      await SyncMetadataManager.markConflict(reportId, ['title', 'priority']);
      let metadata = await SyncMetadataManager.readMetadata(reportId);
      expect(metadata.hasConflict).toBe(true);
      expect(metadata.conflictFields).toEqual(['title', 'priority']);
      expect(metadata.syncStatus).toBe('conflicted');

      // Resolve conflict
      await SyncMetadataManager.resolveConflict(reportId);
      metadata = await SyncMetadataManager.readMetadata(reportId);
      expect(metadata.hasConflict).toBe(false);
      expect(metadata.conflictFields).toEqual([]);
      expect(metadata.syncStatus).toBe('in_sync');
    });
  });

  describe('Querying metadata', () => {
    it('should query conflicted reports', async () => {
      // Create multiple reports
      const report1 = 'report-query-1-' + Date.now();
      const report2 = 'report-query-2-' + Date.now();
      const report3 = 'report-query-3-' + Date.now();

      await SyncMetadataManager.createMetadata(report1);
      await SyncMetadataManager.createMetadata(report2);
      await SyncMetadataManager.createMetadata(report3);

      // Mark some as conflicted
      await SyncMetadataManager.markConflict(report1, ['title']);
      await SyncMetadataManager.markConflict(report3, ['description']);

      // Query conflicted reports
      const conflicted = await SyncMetadataManager.getConflictedReports();
      const conflictedIds = conflicted.map(m => m.reportId);

      expect(conflictedIds).toContain(report1);
      expect(conflictedIds).toContain(report3);
      expect(conflictedIds).not.toContain(report2);
    });

    it('should query metadata by sync status', async () => {
      // Create reports with different sync statuses
      const report1 = 'report-status-1-' + Date.now();
      const report2 = 'report-status-2-' + Date.now();
      const report3 = 'report-status-3-' + Date.now();

      await SyncMetadataManager.createMetadata(report1, { syncStatus: 'pending_initial_sync' });
      await SyncMetadataManager.createMetadata(report2, { syncStatus: 'in_sync' });
      await SyncMetadataManager.createMetadata(report3, { syncStatus: 'pending_sync' });

      // Query by status
      const pending = await SyncMetadataManager.getAllMetadata({ syncStatus: 'pending_initial_sync' });
      expect(pending.length).toBeGreaterThanOrEqual(1);
      expect(pending.some(m => m.reportId === report1)).toBe(true);
    });
  });

  describe('Sync metadata for API requests', () => {
    it('should provide metadata formatted for sync', async () => {
      const reportId = 'report-api-' + Date.now();

      await SyncMetadataManager.createMetadata(reportId);
      await SyncMetadataManager.incrementLocalVersion(reportId);
      await SyncMetadataManager.setServerVersion(reportId, 1);

      const syncMetadata = await SyncMetadataManager.getMetadataForSync(reportId);

      // Verify required fields for API
      expect(syncMetadata).toHaveProperty('reportId', reportId);
      expect(syncMetadata).toHaveProperty('localVersionNumber', 2);
      expect(syncMetadata).toHaveProperty('serverVersionNumber', 1);
      expect(syncMetadata).toHaveProperty('syncStatus');
      expect(syncMetadata).toHaveProperty('lastModifiedAt');
    });
  });

  describe('Pending sync checking', () => {
    it('should correctly identify reports with pending sync', async () => {
      const reportId = 'report-pending-' + Date.now();

      // Initially pending
      await SyncMetadataManager.createMetadata(reportId, { syncStatus: 'pending_initial_sync' });
      let hasPending = await SyncMetadataManager.hasPendingSync(reportId);
      expect(hasPending).toBe(true);

      // After sync
      await SyncMetadataManager.updateSyncStatus(reportId, 'in_sync');
      hasPending = await SyncMetadataManager.hasPendingSync(reportId);
      expect(hasPending).toBe(false);

      // With conflict
      await SyncMetadataManager.markConflict(reportId, ['title']);
      hasPending = await SyncMetadataManager.hasPendingSync(reportId);
      expect(hasPending).toBe(false); // Conflicts don't count as pending
    });
  });

  describe('Metadata persistence', () => {
    it('should persist metadata changes', async () => {
      const reportId = 'report-persist-' + Date.now();

      // Create
      await SyncMetadataManager.createMetadata(reportId);

      // Modify multiple times
      await SyncMetadataManager.incrementLocalVersion(reportId);
      await SyncMetadataManager.setServerVersion(reportId, 1);
      await SyncMetadataManager.updateSyncStatus(reportId, 'in_sync');

      // Verify final state
      const metadata = await SyncMetadataManager.readMetadata(reportId);
      expect(metadata.localVersionNumber).toBe(2);
      expect(metadata.serverVersionNumber).toBe(1);
      expect(metadata.syncStatus).toBe('in_sync');
    });
  });
});
