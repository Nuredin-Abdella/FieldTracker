import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import offlineDatabase from '../OfflineDatabase';
import persistenceLayer, { PersistenceError } from '../PersistenceLayer';

describe('PersistenceLayer', () => {
  beforeAll(async () => {
    // Initialize the database before tests
    await offlineDatabase.initialize();
  });

  afterEach(async () => {
    // Clean up after each test
    await offlineDatabase.reset();
  });

  describe('ReportsPersistence', () => {
    it('should create a report and return an ID', async () => {
      const report = {
        id: 'report-1',
        title: 'Test Report',
        description: 'Test Description',
        status: 'open',
        priority: 'high',
        userId: 'user-1',
        isDeleted: false
      };

      const id = await persistenceLayer.reports.createReport(report);
      expect(id).toBe('report-1');
    });

    it('should read a report by ID', async () => {
      const report = {
        id: 'report-2',
        title: 'Test Report 2',
        description: 'Test Description',
        status: 'open',
        priority: 'medium',
        userId: 'user-1',
        isDeleted: false
      };

      await persistenceLayer.reports.createReport(report);
      const retrieved = await persistenceLayer.reports.readReport('report-2');

      expect(retrieved).toBeDefined();
      expect(retrieved.id).toBe('report-2');
      expect(retrieved.title).toBe('Test Report 2');
    });

    it('should update a report', async () => {
      const report = {
        id: 'report-3',
        title: 'Original Title',
        description: 'Test Description',
        status: 'open',
        priority: 'low',
        userId: 'user-1',
        isDeleted: false
      };

      await persistenceLayer.reports.createReport(report);

      const updated = { ...report, title: 'Updated Title' };
      await persistenceLayer.reports.updateReport(updated);

      const retrieved = await persistenceLayer.reports.readReport('report-3');
      expect(retrieved.title).toBe('Updated Title');
    });

    it('should soft delete a report (not remove it)', async () => {
      const report = {
        id: 'report-4',
        title: 'Report to Delete',
        description: 'Test Description',
        status: 'open',
        priority: 'medium',
        userId: 'user-1',
        isDeleted: false
      };

      await persistenceLayer.reports.createReport(report);
      await persistenceLayer.reports.deleteReport('report-4');

      const retrieved = await persistenceLayer.reports.readReport('report-4');
      expect(retrieved.isDeleted).toBe(true);
      expect(retrieved.deletedAt).toBeDefined();
    });

    it('should get all non-deleted reports', async () => {
      const reports = [
        {
          id: 'report-5',
          title: 'Report 5',
          description: 'Desc',
          status: 'open',
          priority: 'high',
          userId: 'user-1',
          isDeleted: false
        },
        {
          id: 'report-6',
          title: 'Report 6',
          description: 'Desc',
          status: 'open',
          priority: 'high',
          userId: 'user-1',
          isDeleted: false
        }
      ];

      for (const report of reports) {
        await persistenceLayer.reports.createReport(report);
      }

      const allReports = await persistenceLayer.reports.getAllReports();
      expect(allReports.length).toBe(2);
    });

    it('should exclude soft-deleted reports from getAllReports', async () => {
      const report1 = {
        id: 'report-7',
        title: 'Active Report',
        description: 'Desc',
        status: 'open',
        priority: 'high',
        userId: 'user-1',
        isDeleted: false
      };

      const report2 = {
        id: 'report-8',
        title: 'Deleted Report',
        description: 'Desc',
        status: 'open',
        priority: 'high',
        userId: 'user-1',
        isDeleted: false
      };

      await persistenceLayer.reports.createReport(report1);
      await persistenceLayer.reports.createReport(report2);
      await persistenceLayer.reports.deleteReport('report-8');

      const allReports = await persistenceLayer.reports.getAllReports();
      expect(allReports.length).toBe(1);
      expect(allReports[0].id).toBe('report-7');
    });

    it('should get reports by user ID', async () => {
      const reports = [
        {
          id: 'report-9',
          title: 'User 1 Report',
          description: 'Desc',
          status: 'open',
          priority: 'high',
          userId: 'user-1',
          isDeleted: false
        },
        {
          id: 'report-10',
          title: 'User 2 Report',
          description: 'Desc',
          status: 'open',
          priority: 'high',
          userId: 'user-2',
          isDeleted: false
        }
      ];

      for (const report of reports) {
        await persistenceLayer.reports.createReport(report);
      }

      const user1Reports = await persistenceLayer.reports.getReportsByUserId('user-1');
      expect(user1Reports.length).toBe(1);
      expect(user1Reports[0].userId).toBe('user-1');
    });

    it('should get reports by status', async () => {
      const reports = [
        {
          id: 'report-11',
          title: 'Open Report',
          description: 'Desc',
          status: 'open',
          priority: 'high',
          userId: 'user-1',
          isDeleted: false
        },
        {
          id: 'report-12',
          title: 'Closed Report',
          description: 'Desc',
          status: 'closed',
          priority: 'high',
          userId: 'user-1',
          isDeleted: false
        }
      ];

      for (const report of reports) {
        await persistenceLayer.reports.createReport(report);
      }

      const openReports = await persistenceLayer.reports.getReportsByStatus('open');
      expect(openReports.length).toBe(1);
      expect(openReports[0].status).toBe('open');
    });

    it('should get pending reports', async () => {
      const report = {
        id: 'report-13',
        title: 'Pending Report',
        description: 'Desc',
        status: 'open',
        priority: 'high',
        userId: 'user-1',
        syncStatus: 'pending_initial_sync',
        isDeleted: false
      };

      await persistenceLayer.reports.createReport(report);

      const pendingReports = await persistenceLayer.reports.getPendingReports();
      expect(pendingReports.length).toBeGreaterThan(0);
    });
  });

  describe('DraftsPersistence', () => {
    it('should create a draft and return an ID', async () => {
      const draft = {
        id: 'draft-1',
        userId: 'user-1',
        title: 'Draft Title',
        description: 'Draft Description'
      };

      const id = await persistenceLayer.drafts.createDraft(draft);
      expect(id).toBe('draft-1');
    });

    it('should read a draft by ID', async () => {
      const draft = {
        id: 'draft-2',
        userId: 'user-1',
        title: 'Draft Title',
        description: 'Draft Description'
      };

      await persistenceLayer.drafts.createDraft(draft);
      const retrieved = await persistenceLayer.drafts.readDraft('draft-2');

      expect(retrieved).toBeDefined();
      expect(retrieved.id).toBe('draft-2');
    });

    it('should update a draft', async () => {
      const draft = {
        id: 'draft-3',
        userId: 'user-1',
        title: 'Original Title',
        description: 'Original Description'
      };

      await persistenceLayer.drafts.createDraft(draft);

      const updated = { ...draft, title: 'Updated Title' };
      await persistenceLayer.drafts.updateDraft(updated);

      const retrieved = await persistenceLayer.drafts.readDraft('draft-3');
      expect(retrieved.title).toBe('Updated Title');
    });

    it('should delete a draft permanently', async () => {
      const draft = {
        id: 'draft-4',
        userId: 'user-1',
        title: 'Draft to Delete',
        description: 'Description'
      };

      await persistenceLayer.drafts.createDraft(draft);
      await persistenceLayer.drafts.deleteDraft('draft-4');

      const retrieved = await persistenceLayer.drafts.readDraft('draft-4');
      expect(retrieved).toBeUndefined();
    });

    it('should get all drafts for a user', async () => {
      const drafts = [
        {
          id: 'draft-5',
          userId: 'user-1',
          title: 'Draft 5',
          description: 'Desc'
        },
        {
          id: 'draft-6',
          userId: 'user-1',
          title: 'Draft 6',
          description: 'Desc'
        }
      ];

      for (const draft of drafts) {
        await persistenceLayer.drafts.createDraft(draft);
      }

      const userDrafts = await persistenceLayer.drafts.getAllDrafts('user-1');
      expect(userDrafts.length).toBe(2);
    });

    it('should get drafts by status', async () => {
      const draft = {
        id: 'draft-7',
        userId: 'user-1',
        title: 'Draft with Status',
        description: 'Desc',
        status: 'open'
      };

      await persistenceLayer.drafts.createDraft(draft);

      const draftsByStatus = await persistenceLayer.drafts.getDraftsByStatus('open');
      expect(draftsByStatus.length).toBeGreaterThan(0);
    });
  });

  describe('OperationsPersistence', () => {
    it('should add an operation to the queue', async () => {
      const operation = {
        id: 'op-1',
        reportId: 'report-1',
        userId: 'user-1',
        operationType: 'create',
        status: 'pending'
      };

      const id = await persistenceLayer.operations.addOperation(operation);
      expect(id).toBe('op-1');
    });

    it('should get all operations in FIFO order', async () => {
      const operations = [
        {
          id: 'op-2',
          reportId: 'report-1',
          userId: 'user-1',
          operationType: 'create',
          timestamp: new Date().toISOString()
        },
        {
          id: 'op-3',
          reportId: 'report-2',
          userId: 'user-1',
          operationType: 'update',
          timestamp: new Date(Date.now() + 1000).toISOString()
        }
      ];

      for (const op of operations) {
        await persistenceLayer.operations.addOperation(op);
      }

      const retrieved = await persistenceLayer.operations.getOperations();
      expect(retrieved.length).toBe(2);
      // Should be in FIFO order
      expect(retrieved[0].id).toBe('op-2');
      expect(retrieved[1].id).toBe('op-3');
    });

    it('should remove an operation', async () => {
      const operation = {
        id: 'op-4',
        reportId: 'report-1',
        userId: 'user-1',
        operationType: 'create'
      };

      await persistenceLayer.operations.addOperation(operation);
      await persistenceLayer.operations.removeOperation('op-4');

      const retrieved = await persistenceLayer.operations.getOperations();
      expect(retrieved.length).toBe(0);
    });

    it('should get operation count', async () => {
      const operations = [
        { id: 'op-5', reportId: 'report-1', userId: 'user-1', operationType: 'create' },
        { id: 'op-6', reportId: 'report-2', userId: 'user-1', operationType: 'update' }
      ];

      for (const op of operations) {
        await persistenceLayer.operations.addOperation(op);
      }

      const count = await persistenceLayer.operations.getOperationCount();
      expect(count).toBe(2);
    });

    it('should get operations by report ID', async () => {
      const operations = [
        { id: 'op-7', reportId: 'report-1', userId: 'user-1', operationType: 'create' },
        { id: 'op-8', reportId: 'report-1', userId: 'user-1', operationType: 'update' },
        { id: 'op-9', reportId: 'report-2', userId: 'user-1', operationType: 'create' }
      ];

      for (const op of operations) {
        await persistenceLayer.operations.addOperation(op);
      }

      const report1Ops = await persistenceLayer.operations.getOperationsByReportId('report-1');
      expect(report1Ops.length).toBe(2);
      expect(report1Ops.every(op => op.reportId === 'report-1')).toBe(true);
    });

    it('should update operation status', async () => {
      const operation = {
        id: 'op-10',
        reportId: 'report-1',
        userId: 'user-1',
        operationType: 'create',
        status: 'pending'
      };

      await persistenceLayer.operations.addOperation(operation);
      await persistenceLayer.operations.updateOperationStatus('op-10', 'syncing');

      const retrieved = await persistenceLayer.operations.getOperations();
      expect(retrieved[0].status).toBe('syncing');
    });

    it('should clear all operations', async () => {
      const operations = [
        { id: 'op-11', reportId: 'report-1', userId: 'user-1', operationType: 'create' },
        { id: 'op-12', reportId: 'report-2', userId: 'user-1', operationType: 'update' }
      ];

      for (const op of operations) {
        await persistenceLayer.operations.addOperation(op);
      }

      await persistenceLayer.operations.clearOperations();

      const count = await persistenceLayer.operations.getOperationCount();
      expect(count).toBe(0);
    });
  });

  describe('MetadataPersistence', () => {
    it('should create metadata for a report', async () => {
      const metadata = {
        reportId: 'report-1',
        localVersionNumber: 1,
        serverVersionNumber: 0,
        syncStatus: 'pending_initial_sync'
      };

      await persistenceLayer.metadata.createMetadata('report-1', metadata);
      const retrieved = await persistenceLayer.metadata.readMetadata('report-1');

      expect(retrieved).toBeDefined();
      expect(retrieved.reportId).toBe('report-1');
      expect(retrieved.localVersionNumber).toBe(1);
    });

    it('should read metadata by report ID', async () => {
      const metadata = {
        reportId: 'report-2',
        localVersionNumber: 1,
        serverVersionNumber: 0
      };

      await persistenceLayer.metadata.createMetadata('report-2', metadata);
      const retrieved = await persistenceLayer.metadata.readMetadata('report-2');

      expect(retrieved.reportId).toBe('report-2');
    });

    it('should update metadata', async () => {
      const metadata = {
        reportId: 'report-3',
        localVersionNumber: 1,
        serverVersionNumber: 0,
        syncStatus: 'pending_initial_sync'
      };

      await persistenceLayer.metadata.createMetadata('report-3', metadata);

      const updated = { ...metadata, localVersionNumber: 2, syncStatus: 'in_sync' };
      await persistenceLayer.metadata.updateMetadata(updated);

      const retrieved = await persistenceLayer.metadata.readMetadata('report-3');
      expect(retrieved.localVersionNumber).toBe(2);
      expect(retrieved.syncStatus).toBe('in_sync');
    });

    it('should increment local version number', async () => {
      const metadata = {
        reportId: 'report-4',
        localVersionNumber: 1,
        serverVersionNumber: 0
      };

      await persistenceLayer.metadata.createMetadata('report-4', metadata);
      await persistenceLayer.metadata.incrementLocalVersion('report-4');

      const retrieved = await persistenceLayer.metadata.readMetadata('report-4');
      expect(retrieved.localVersionNumber).toBe(2);
    });

    it('should update sync status', async () => {
      const metadata = {
        reportId: 'report-5',
        localVersionNumber: 1,
        serverVersionNumber: 0,
        syncStatus: 'pending_initial_sync'
      };

      await persistenceLayer.metadata.createMetadata('report-5', metadata);
      await persistenceLayer.metadata.updateSyncStatus('report-5', 'in_sync');

      const retrieved = await persistenceLayer.metadata.readMetadata('report-5');
      expect(retrieved.syncStatus).toBe('in_sync');
    });

    it('should get all metadata', async () => {
      const metadataList = [
        {
          reportId: 'report-6',
          localVersionNumber: 1,
          serverVersionNumber: 0
        },
        {
          reportId: 'report-7',
          localVersionNumber: 1,
          serverVersionNumber: 0
        }
      ];

      for (const metadata of metadataList) {
        await persistenceLayer.metadata.createMetadata(metadata.reportId, metadata);
      }

      const retrieved = await persistenceLayer.metadata.getAllMetadata();
      expect(retrieved.length).toBe(2);
    });

    it('should get conflicted reports', async () => {
      const metadata = {
        reportId: 'report-8',
        localVersionNumber: 2,
        serverVersionNumber: 1,
        syncStatus: 'conflict',
        hasConflict: true
      };

      await persistenceLayer.metadata.createMetadata('report-8', metadata);

      const conflicted = await persistenceLayer.metadata.getConflictedReports();
      expect(conflicted.length).toBeGreaterThan(0);
    });
  });

  describe('Error handling', () => {
    it('should throw PersistenceError on invalid report creation', async () => {
      const invalidReport = {
        // Missing id
        title: 'No ID Report'
      };

      await expect(
        persistenceLayer.reports.createReport(invalidReport)
      ).rejects.toThrow(PersistenceError);
    });

    it('should handle missing report on read', async () => {
      const result = await persistenceLayer.reports.readReport('non-existent-id');
      expect(result).toBeUndefined();
    });

    it('should throw PersistenceError with correct code', async () => {
      const invalidReport = {
        // Missing id field
        title: 'Invalid'
      };

      try {
        await persistenceLayer.reports.createReport(invalidReport);
      } catch (error) {
        expect(error).toBeInstanceOf(PersistenceError);
        expect(error.code).toBeDefined();
      }
    });
  });

  describe('Transaction support', () => {
    it('should support atomic transactions', async () => {
      const result = await persistenceLayer.executeTransaction(async (tx) => {
        const report = {
          id: 'tx-report-1',
          title: 'Transactional Report',
          description: 'Desc',
          status: 'open',
          priority: 'high',
          userId: 'user-1',
          isDeleted: false
        };

        await persistenceLayer.reports.createReport(report);

        const metadata = {
          reportId: 'tx-report-1',
          localVersionNumber: 1,
          serverVersionNumber: 0
        };

        await persistenceLayer.metadata.createMetadata('tx-report-1', metadata);

        return 'transaction_completed';
      });

      expect(result).toBe('transaction_completed');

      // Verify both were created
      const report = await persistenceLayer.reports.readReport('tx-report-1');
      const metadata = await persistenceLayer.metadata.readMetadata('tx-report-1');

      expect(report).toBeDefined();
      expect(metadata).toBeDefined();
    });
  });
});
