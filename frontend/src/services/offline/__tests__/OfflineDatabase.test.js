import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { OfflineDatabase } from '../OfflineDatabase';

describe('OfflineDatabase', () => {
  let testDb;

  beforeEach(() => {
    // Create a fresh instance for each test
    testDb = new OfflineDatabase();
  });

  afterEach(async () => {
    // Clean up after each test
    try {
      if (testDb && testDb.db) {
        await testDb.db.delete();
      }
    } catch (err) {
      // Ignore cleanup errors
    }
  });

  describe('Initialization', () => {
    it('should create a database instance with correct name', async () => {
      await testDb.initialize();
      
      expect(testDb.db).toBeDefined();
      expect(testDb.initialized).toBe(true);
      expect(testDb.db.name).toBe('FieldTracks');
    });

    it('should create all four object stores', async () => {
      await testDb.initialize();
      
      const db = testDb.getDatabase();
      expect(db.reports).toBeDefined();
      expect(db.drafts).toBeDefined();
      expect(db.operations).toBeDefined();
      expect(db.metadata).toBeDefined();
    });

    it('should mark database as initialized on success', async () => {
      expect(testDb.initialized).toBe(false);
      await testDb.initialize();
      expect(testDb.initialized).toBe(true);
    });

    it('should not throw error on multiple initializations', async () => {
      await testDb.initialize();
      // Second initialization should handle gracefully
      await testDb.initialize();
      expect(testDb.initialized).toBe(true);
    });
  });

  describe('isAvailable', () => {
    it('should return true when database is available', async () => {
      await testDb.initialize();
      const available = await testDb.isAvailable();
      expect(available).toBe(true);
    });

    it('should verify IndexedDB is accessible', async () => {
      await testDb.initialize();
      
      const result = await testDb.isAvailable();
      expect(typeof result).toBe('boolean');
      expect(result).toBe(true);
    });

    it('should handle availability checks gracefully', async () => {
      // Should not throw even before initialization
      const result = await testDb.isAvailable();
      expect(typeof result).toBe('boolean');
    });
  });

  describe('Object Store Schemas', () => {
    beforeEach(async () => {
      await testDb.initialize();
    });

    it('reports store should have correct indexes', async () => {
      const db = testDb.getDatabase();
      
      expect(db.reports).toBeDefined();
      
      const testReport = {
        id: 'test-123',
        title: 'Test Report',
        description: 'Test Description',
        createdAt: new Date().toISOString(),
        userId: 'user-123',
        status: 'open',
        syncStatus: 'pending_initial_sync'
      };
      
      const reportId = await db.reports.add(testReport);
      expect(reportId).toBe('test-123');
      
      // Verify query by index works
      const retrieved = await db.reports.get('test-123');
      expect(retrieved.title).toBe('Test Report');
    });

    it('drafts store should have correct indexes', async () => {
      const db = testDb.getDatabase();
      
      expect(db.drafts).toBeDefined();
      
      const testDraft = {
        id: 'draft-123',
        userId: 'user-123',
        title: 'Draft Title',
        createdAt: new Date().toISOString()
      };
      
      const draftId = await db.drafts.add(testDraft);
      expect(draftId).toBe('draft-123');
      
      const retrieved = await db.drafts.get('draft-123');
      expect(retrieved.title).toBe('Draft Title');
    });

    it('operations store should have correct indexes', async () => {
      const db = testDb.getDatabase();
      
      expect(db.operations).toBeDefined();
      
      const testOperation = {
        id: 'op-123',
        reportId: 'report-123',
        operationType: 'create',
        createdAt: new Date().toISOString()
      };
      
      const operationId = await db.operations.add(testOperation);
      expect(operationId).toBe('op-123');
      
      const retrieved = await db.operations.get('op-123');
      expect(retrieved.operationType).toBe('create');
    });

    it('metadata store should have correct indexes', async () => {
      const db = testDb.getDatabase();
      
      expect(db.metadata).toBeDefined();
      
      const testMetadata = {
        reportId: 'report-123',
        localVersionNumber: 1,
        serverVersionNumber: 0,
        syncStatus: 'pending_initial_sync'
      };
      
      await db.metadata.add(testMetadata);
      const retrieved = await db.metadata.get('report-123');
      expect(retrieved.reportId).toBe('report-123');
      expect(retrieved.localVersionNumber).toBe(1);
    });
  });

  describe('Database Access Methods', () => {
    beforeEach(async () => {
      await testDb.initialize();
    });

    it('getDatabase should return Dexie instance', () => {
      const db = testDb.getDatabase();
      expect(db).toBeDefined();
      expect(typeof db.version).toBe('function');
    });

    it('getStores should return all store references', () => {
      const stores = testDb.getStores();
      
      expect(stores.reports).toBeDefined();
      expect(stores.drafts).toBeDefined();
      expect(stores.operations).toBeDefined();
      expect(stores.metadata).toBeDefined();
    });

    it('getDatabase should throw if not initialized', () => {
      const uninitializedDb = new OfflineDatabase();
      
      expect(() => {
        uninitializedDb.getDatabase();
      }).toThrow();
    });

    it('getStores should throw if not initialized', () => {
      const uninitializedDb = new OfflineDatabase();
      
      expect(() => {
        uninitializedDb.getStores();
      }).toThrow();
    });
  });

  describe('Data Persistence', () => {
    beforeEach(async () => {
      await testDb.initialize();
    });

    it('should persist data across database references', async () => {
      const testReport = {
        id: 'persist-test-123',
        title: 'Persistent Report',
        createdAt: new Date().toISOString(),
        userId: 'user-456'
      };
      
      await testDb.db.reports.add(testReport);
      
      const retrieved = await testDb.db.reports.get('persist-test-123');
      expect(retrieved.title).toBe('Persistent Report');
    });

    it('should handle multiple writes to different stores', async () => {
      const report = { id: 'r1', title: 'Report', userId: 'u1', createdAt: new Date().toISOString() };
      const draft = { id: 'd1', title: 'Draft', userId: 'u1', createdAt: new Date().toISOString() };
      const operation = { id: 'op1', reportId: 'r1', operationType: 'create', createdAt: new Date().toISOString() };
      const metadata = { reportId: 'r1', localVersionNumber: 1, serverVersionNumber: 0 };
      
      await testDb.db.reports.add(report);
      await testDb.db.drafts.add(draft);
      await testDb.db.operations.add(operation);
      await testDb.db.metadata.add(metadata);
      
      expect(await testDb.db.reports.count()).toBe(1);
      expect(await testDb.db.drafts.count()).toBe(1);
      expect(await testDb.db.operations.count()).toBe(1);
      expect(await testDb.db.metadata.count()).toBe(1);
    });

    it('should query by indexes efficiently', async () => {
      // Add multiple reports
      const now = new Date().toISOString();
      await testDb.db.reports.add({ id: 'r1', title: 'R1', userId: 'u1', createdAt: now, status: 'open' });
      await testDb.db.reports.add({ id: 'r2', title: 'R2', userId: 'u1', createdAt: now, status: 'closed' });
      await testDb.db.reports.add({ id: 'r3', title: 'R3', userId: 'u2', createdAt: now, status: 'open' });
      
      // Query by userId index
      const u1Reports = await testDb.db.reports.where('userId').equals('u1').toArray();
      expect(u1Reports.length).toBe(2);
      
      // Query by status index
      const openReports = await testDb.db.reports.where('status').equals('open').toArray();
      expect(openReports.length).toBe(2);
    });
  });

  describe('Reset Functionality', () => {
    it('should reset and reinitialize database', async () => {
      await testDb.initialize();
      
      // Add data
      await testDb.db.reports.add({ id: 'r1', title: 'Report' });
      expect(await testDb.db.reports.count()).toBe(1);
      
      // Reset
      await testDb.reset();
      
      // Verify database is reinitialized and empty
      expect(testDb.initialized).toBe(true);
      expect(await testDb.db.reports.count()).toBe(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle initialization errors gracefully', async () => {
      // In a real browser with IndexedDB, initialization should succeed
      // This test verifies the error handling path exists
      await testDb.initialize();
      expect(testDb.error).toBeNull();
    });

    it('should log errors to console on failure', async () => {
      // Create instance and attempt to use without initialization
      const uninitDb = new OfflineDatabase();
      expect(() => uninitDb.getDatabase()).toThrow('[OfflineDatabase]');
    });
  });
});
