import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import SyncMetadataManager from '../SyncMetadataManager';
import offlineDatabase from '../OfflineDatabase';

// Mock the OfflineDatabase
vi.mock('../OfflineDatabase', () => ({
  default: {
    getDatabase: vi.fn(),
  },
}));

describe('SyncMetadataManager', () => {
  let mockDb;
  let mockMetadataStore;

  beforeEach(async () => {
    // Create mock database structure
    mockMetadataStore = {
      add: vi.fn(),
      get: vi.fn(),
      put: vi.fn(),
      toArray: vi.fn(),
    };

    mockDb = {
      metadata: mockMetadataStore,
    };

    // Mock the getDatabase method
    offlineDatabase.getDatabase.mockReturnValue(mockDb);

    // Initialize the manager
    await SyncMetadataManager.initialize();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('createMetadata', () => {
    it('should create metadata with default values', async () => {
      const reportId = 'report-123';
      mockMetadataStore.add.mockResolvedValue(reportId);

      await SyncMetadataManager.createMetadata(reportId);

      expect(mockMetadataStore.add).toHaveBeenCalledWith(
        expect.objectContaining({
          reportId,
          localVersionNumber: 1,
          serverVersionNumber: 0,
          syncStatus: 'pending_initial_sync',
          lastSyncedAt: null,
          hasConflict: false,
          conflictFields: [],
        })
      );
    });

    it('should create metadata with custom initial values', async () => {
      const reportId = 'report-456';
      const initialMetadata = {
        localVersionNumber: 2,
        syncStatus: 'in_sync',
      };
      mockMetadataStore.add.mockResolvedValue(reportId);

      await SyncMetadataManager.createMetadata(reportId, initialMetadata);

      expect(mockMetadataStore.add).toHaveBeenCalledWith(
        expect.objectContaining({
          reportId,
          localVersionNumber: 2,
          serverVersionNumber: 0,
          syncStatus: 'in_sync',
        })
      );
    });

    it('should include timestamps when creating metadata', async () => {
      const reportId = 'report-789';
      mockMetadataStore.add.mockResolvedValue(reportId);

      await SyncMetadataManager.createMetadata(reportId);

      const call = mockMetadataStore.add.mock.calls[0][0];
      expect(call).toHaveProperty('createdAt');
      expect(call).toHaveProperty('updatedAt');
      expect(call).toHaveProperty('lastModifiedAt');
      expect(call.createdAt).toBeTruthy();
      expect(call.updatedAt).toBeTruthy();
    });
  });

  describe('readMetadata', () => {
    it('should read metadata for a report', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        localVersionNumber: 1,
        serverVersionNumber: 0,
        syncStatus: 'pending_initial_sync',
      };
      mockMetadataStore.get.mockResolvedValue(metadata);

      const result = await SyncMetadataManager.readMetadata(reportId);

      expect(mockMetadataStore.get).toHaveBeenCalledWith(reportId);
      expect(result).toEqual(metadata);
    });

    it('should return undefined if metadata not found', async () => {
      const reportId = 'nonexistent-report';
      mockMetadataStore.get.mockResolvedValue(undefined);

      const result = await SyncMetadataManager.readMetadata(reportId);

      expect(result).toBeUndefined();
    });
  });

  describe('updateMetadata', () => {
    it('should update metadata fields', async () => {
      const reportId = 'report-123';
      const existingMetadata = {
        reportId,
        localVersionNumber: 1,
        serverVersionNumber: 0,
        syncStatus: 'pending_initial_sync',
        updatedAt: '2024-01-01T00:00:00Z',
      };
      mockMetadataStore.get.mockResolvedValue(existingMetadata);
      mockMetadataStore.put.mockResolvedValue(undefined);

      await SyncMetadataManager.updateMetadata(reportId, {
        syncStatus: 'in_sync',
        serverVersionNumber: 1,
      });

      expect(mockMetadataStore.put).toHaveBeenCalledWith(
        expect.objectContaining({
          reportId,
          syncStatus: 'in_sync',
          serverVersionNumber: 1,
          localVersionNumber: 1, // Should preserve existing value
        })
      );
    });

    it('should throw error if metadata not found', async () => {
      const reportId = 'nonexistent-report';
      mockMetadataStore.get.mockResolvedValue(undefined);

      await expect(
        SyncMetadataManager.updateMetadata(reportId, { syncStatus: 'in_sync' })
      ).rejects.toThrow(`Metadata not found for report ${reportId}`);
    });

    it('should update the updatedAt timestamp', async () => {
      const reportId = 'report-123';
      const existingMetadata = {
        reportId,
        localVersionNumber: 1,
        updatedAt: '2024-01-01T00:00:00Z',
      };
      mockMetadataStore.get.mockResolvedValue(existingMetadata);
      mockMetadataStore.put.mockResolvedValue(undefined);

      await SyncMetadataManager.updateMetadata(reportId, { syncStatus: 'in_sync' });

      const putCall = mockMetadataStore.put.mock.calls[0][0];
      expect(putCall.updatedAt).not.toBe('2024-01-01T00:00:00Z');
      expect(putCall.updatedAt).toBeTruthy();
    });
  });

  describe('getAllMetadata', () => {
    it('should return all metadata', async () => {
      const allMetadata = [
        { reportId: 'report-1', syncStatus: 'pending_initial_sync' },
        { reportId: 'report-2', syncStatus: 'in_sync' },
        { reportId: 'report-3', syncStatus: 'pending_sync' },
      ];
      mockMetadataStore.toArray.mockResolvedValue(allMetadata);

      const result = await SyncMetadataManager.getAllMetadata();

      expect(result).toEqual(expect.arrayContaining(allMetadata));
    });

    it('should filter by syncStatus', async () => {
      const allMetadata = [
        { reportId: 'report-1', syncStatus: 'pending_initial_sync', lastModifiedAt: '2024-01-01T00:00:00Z' },
        { reportId: 'report-2', syncStatus: 'in_sync', lastModifiedAt: '2024-01-02T00:00:00Z' },
        { reportId: 'report-3', syncStatus: 'pending_initial_sync', lastModifiedAt: '2024-01-03T00:00:00Z' },
      ];
      mockMetadataStore.toArray.mockResolvedValue(allMetadata);

      const result = await SyncMetadataManager.getAllMetadata({ syncStatus: 'pending_initial_sync' });

      expect(result).toHaveLength(2);
      expect(result.every(m => m.syncStatus === 'pending_initial_sync')).toBe(true);
    });

    it('should sort by lastModifiedAt descending', async () => {
      const allMetadata = [
        { reportId: 'report-1', lastModifiedAt: '2024-01-01T00:00:00Z' },
        { reportId: 'report-2', lastModifiedAt: '2024-01-03T00:00:00Z' },
        { reportId: 'report-3', lastModifiedAt: '2024-01-02T00:00:00Z' },
      ];
      mockMetadataStore.toArray.mockResolvedValue(allMetadata);

      const result = await SyncMetadataManager.getAllMetadata();

      expect(result[0].reportId).toBe('report-2'); // Most recent
      expect(result[1].reportId).toBe('report-3');
      expect(result[2].reportId).toBe('report-1'); // Least recent
    });
  });

  describe('getConflictedReports', () => {
    it('should return only conflicted reports', async () => {
      const allMetadata = [
        { reportId: 'report-1', hasConflict: true },
        { reportId: 'report-2', hasConflict: false },
        { reportId: 'report-3', hasConflict: true },
        { reportId: 'report-4', hasConflict: false },
      ];
      mockMetadataStore.toArray.mockResolvedValue(allMetadata);

      const result = await SyncMetadataManager.getConflictedReports();

      expect(result).toHaveLength(2);
      expect(result.every(m => m.hasConflict === true)).toBe(true);
      expect(result[0].reportId).toBe('report-1');
      expect(result[1].reportId).toBe('report-3');
    });

    it('should return empty array if no conflicts', async () => {
      mockMetadataStore.toArray.mockResolvedValue([
        { reportId: 'report-1', hasConflict: false },
        { reportId: 'report-2', hasConflict: false },
      ]);

      const result = await SyncMetadataManager.getConflictedReports();

      expect(result).toHaveLength(0);
    });
  });

  describe('incrementLocalVersion', () => {
    it('should increment localVersionNumber', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        localVersionNumber: 1,
        lastModifiedAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };
      mockMetadataStore.get.mockResolvedValue(metadata);
      mockMetadataStore.put.mockResolvedValue(undefined);

      const newVersion = await SyncMetadataManager.incrementLocalVersion(reportId);

      expect(newVersion).toBe(2);
      expect(mockMetadataStore.put).toHaveBeenCalledWith(
        expect.objectContaining({
          reportId,
          localVersionNumber: 2,
        })
      );
    });

    it('should update lastModifiedAt when incrementing version', async () => {
      const reportId = 'report-123';
      const oldTime = '2024-01-01T00:00:00Z';
      const metadata = {
        reportId,
        localVersionNumber: 1,
        lastModifiedAt: oldTime,
        updatedAt: oldTime,
      };
      mockMetadataStore.get.mockResolvedValue(metadata);
      mockMetadataStore.put.mockResolvedValue(undefined);

      await SyncMetadataManager.incrementLocalVersion(reportId);

      const putCall = mockMetadataStore.put.mock.calls[0][0];
      expect(putCall.lastModifiedAt).not.toBe(oldTime);
    });

    it('should throw error if metadata not found', async () => {
      mockMetadataStore.get.mockResolvedValue(undefined);

      await expect(
        SyncMetadataManager.incrementLocalVersion('nonexistent-report')
      ).rejects.toThrow();
    });
  });

  describe('setServerVersion', () => {
    it('should set serverVersionNumber', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        serverVersionNumber: 0,
        updatedAt: '2024-01-01T00:00:00Z',
      };
      mockMetadataStore.get.mockResolvedValue(metadata);
      mockMetadataStore.put.mockResolvedValue(undefined);

      await SyncMetadataManager.setServerVersion(reportId, 5);

      expect(mockMetadataStore.put).toHaveBeenCalledWith(
        expect.objectContaining({
          reportId,
          serverVersionNumber: 5,
        })
      );
    });

    it('should throw error if metadata not found', async () => {
      mockMetadataStore.get.mockResolvedValue(undefined);

      await expect(
        SyncMetadataManager.setServerVersion('nonexistent-report', 1)
      ).rejects.toThrow();
    });
  });

  describe('updateSyncStatus', () => {
    it('should update syncStatus', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        syncStatus: 'pending_initial_sync',
        updatedAt: '2024-01-01T00:00:00Z',
      };
      mockMetadataStore.get.mockResolvedValue(metadata);
      mockMetadataStore.put.mockResolvedValue(undefined);

      await SyncMetadataManager.updateSyncStatus(reportId, 'in_sync');

      expect(mockMetadataStore.put).toHaveBeenCalledWith(
        expect.objectContaining({
          reportId,
          syncStatus: 'in_sync',
        })
      );
    });

    it('should set lastSyncedAt when status is in_sync', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        syncStatus: 'pending_sync',
        lastSyncedAt: null,
        updatedAt: '2024-01-01T00:00:00Z',
      };
      mockMetadataStore.get.mockResolvedValue(metadata);
      mockMetadataStore.put.mockResolvedValue(undefined);

      await SyncMetadataManager.updateSyncStatus(reportId, 'in_sync');

      const putCall = mockMetadataStore.put.mock.calls[0][0];
      expect(putCall.lastSyncedAt).not.toBeNull();
      expect(putCall.lastSyncedAt).toBeTruthy();
    });

    it('should not set lastSyncedAt for other statuses', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        syncStatus: 'pending_initial_sync',
        lastSyncedAt: null,
        updatedAt: '2024-01-01T00:00:00Z',
      };
      mockMetadataStore.get.mockResolvedValue(metadata);
      mockMetadataStore.put.mockResolvedValue(undefined);

      await SyncMetadataManager.updateSyncStatus(reportId, 'pending_sync');

      const putCall = mockMetadataStore.put.mock.calls[0][0];
      expect(putCall.lastSyncedAt).toBeNull();
    });
  });

  describe('markConflict', () => {
    it('should mark report as conflicted', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        hasConflict: false,
        conflictFields: [],
        syncStatus: 'in_sync',
        updatedAt: '2024-01-01T00:00:00Z',
      };
      mockMetadataStore.get.mockResolvedValue(metadata);
      mockMetadataStore.put.mockResolvedValue(undefined);

      await SyncMetadataManager.markConflict(reportId, ['title', 'description']);

      expect(mockMetadataStore.put).toHaveBeenCalledWith(
        expect.objectContaining({
          reportId,
          hasConflict: true,
          conflictFields: ['title', 'description'],
          syncStatus: 'conflicted',
        })
      );
    });

    it('should mark conflict with empty conflictFields by default', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        hasConflict: false,
        conflictFields: [],
        syncStatus: 'in_sync',
        updatedAt: '2024-01-01T00:00:00Z',
      };
      mockMetadataStore.get.mockResolvedValue(metadata);
      mockMetadataStore.put.mockResolvedValue(undefined);

      await SyncMetadataManager.markConflict(reportId);

      expect(mockMetadataStore.put).toHaveBeenCalledWith(
        expect.objectContaining({
          conflictFields: [],
        })
      );
    });

    it('should throw error if metadata not found', async () => {
      mockMetadataStore.get.mockResolvedValue(undefined);

      await expect(
        SyncMetadataManager.markConflict('nonexistent-report', ['title'])
      ).rejects.toThrow();
    });
  });

  describe('resolveConflict', () => {
    it('should clear conflict flags', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        hasConflict: true,
        conflictFields: ['title', 'description'],
        syncStatus: 'conflicted',
        updatedAt: '2024-01-01T00:00:00Z',
        lastSyncedAt: null,
      };
      mockMetadataStore.get.mockResolvedValue(metadata);
      mockMetadataStore.put.mockResolvedValue(undefined);

      await SyncMetadataManager.resolveConflict(reportId);

      expect(mockMetadataStore.put).toHaveBeenCalledWith(
        expect.objectContaining({
          reportId,
          hasConflict: false,
          conflictFields: [],
          syncStatus: 'in_sync',
        })
      );
    });

    it('should set lastSyncedAt when resolving conflict', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        hasConflict: true,
        conflictFields: ['title'],
        syncStatus: 'conflicted',
        updatedAt: '2024-01-01T00:00:00Z',
        lastSyncedAt: null,
      };
      mockMetadataStore.get.mockResolvedValue(metadata);
      mockMetadataStore.put.mockResolvedValue(undefined);

      await SyncMetadataManager.resolveConflict(reportId);

      const putCall = mockMetadataStore.put.mock.calls[0][0];
      expect(putCall.lastSyncedAt).not.toBeNull();
    });
  });

  describe('getMetadataForSync', () => {
    it('should return metadata formatted for sync', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        localVersionNumber: 2,
        serverVersionNumber: 1,
        syncStatus: 'pending_sync',
        lastSyncedAt: '2024-01-01T00:00:00Z',
        hasConflict: false,
        conflictFields: [],
        lastModifiedAt: '2024-01-02T00:00:00Z',
      };
      mockMetadataStore.get.mockResolvedValue(metadata);

      const result = await SyncMetadataManager.getMetadataForSync(reportId);

      expect(result).toEqual({
        reportId,
        localVersionNumber: 2,
        serverVersionNumber: 1,
        syncStatus: 'pending_sync',
        lastSyncedAt: '2024-01-01T00:00:00Z',
        hasConflict: false,
        conflictFields: [],
        lastModifiedAt: '2024-01-02T00:00:00Z',
      });
    });

    it('should throw error if metadata not found', async () => {
      mockMetadataStore.get.mockResolvedValue(undefined);

      await expect(
        SyncMetadataManager.getMetadataForSync('nonexistent-report')
      ).rejects.toThrow();
    });
  });

  describe('hasPendingSync', () => {
    it('should return true if syncStatus is pending_initial_sync', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        syncStatus: 'pending_initial_sync',
      };
      mockMetadataStore.get.mockResolvedValue(metadata);

      const result = await SyncMetadataManager.hasPendingSync(reportId);

      expect(result).toBe(true);
    });

    it('should return true if syncStatus is pending_sync', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        syncStatus: 'pending_sync',
      };
      mockMetadataStore.get.mockResolvedValue(metadata);

      const result = await SyncMetadataManager.hasPendingSync(reportId);

      expect(result).toBe(true);
    });

    it('should return false if syncStatus is in_sync', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        syncStatus: 'in_sync',
      };
      mockMetadataStore.get.mockResolvedValue(metadata);

      const result = await SyncMetadataManager.hasPendingSync(reportId);

      expect(result).toBe(false);
    });

    it('should return false if syncStatus is conflicted', async () => {
      const reportId = 'report-123';
      const metadata = {
        reportId,
        syncStatus: 'conflicted',
      };
      mockMetadataStore.get.mockResolvedValue(metadata);

      const result = await SyncMetadataManager.hasPendingSync(reportId);

      expect(result).toBe(false);
    });

    it('should throw error if metadata not found', async () => {
      mockMetadataStore.get.mockResolvedValue(undefined);

      await expect(
        SyncMetadataManager.hasPendingSync('nonexistent-report')
      ).rejects.toThrow();
    });
  });

  describe('Version tracking semantics', () => {
    it('should correctly track version numbers through lifecycle', async () => {
      const reportId = 'report-123';
      let currentMetadata = {
        reportId,
        localVersionNumber: 1,
        serverVersionNumber: 0,
        syncStatus: 'pending_initial_sync',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      mockMetadataStore.get.mockImplementation(() =>
        Promise.resolve(JSON.parse(JSON.stringify(currentMetadata)))
      );
      mockMetadataStore.put.mockImplementation((metadata) => {
        currentMetadata = metadata;
        return Promise.resolve();
      });

      // Edit locally
      await SyncMetadataManager.incrementLocalVersion(reportId);
      expect(currentMetadata.localVersionNumber).toBe(2);

      // Server syncs
      await SyncMetadataManager.setServerVersion(reportId, 1);
      expect(currentMetadata.serverVersionNumber).toBe(1);

      // Update status to in_sync
      await SyncMetadataManager.updateSyncStatus(reportId, 'in_sync');
      expect(currentMetadata.syncStatus).toBe('in_sync');
      expect(currentMetadata.lastSyncedAt).toBeTruthy();
    });
  });

  describe('Conflict resolution flow', () => {
    it('should handle conflict detection and resolution', async () => {
      const reportId = 'report-123';
      let currentMetadata = {
        reportId,
        hasConflict: false,
        conflictFields: [],
        syncStatus: 'in_sync',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      mockMetadataStore.get.mockImplementation(() =>
        Promise.resolve(JSON.parse(JSON.stringify(currentMetadata)))
      );
      mockMetadataStore.put.mockImplementation((metadata) => {
        currentMetadata = metadata;
        return Promise.resolve();
      });

      // Detect conflict
      await SyncMetadataManager.markConflict(reportId, ['title', 'priority']);
      expect(currentMetadata.hasConflict).toBe(true);
      expect(currentMetadata.syncStatus).toBe('conflicted');

      // Resolve conflict
      await SyncMetadataManager.resolveConflict(reportId);
      expect(currentMetadata.hasConflict).toBe(false);
      expect(currentMetadata.conflictFields).toEqual([]);
      expect(currentMetadata.syncStatus).toBe('in_sync');
    });
  });
});
