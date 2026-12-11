import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { OperationQueue } from '../OperationQueue.js';
import offlineDatabase from '../OfflineDatabase.js';

describe('OperationQueue', () => {
  let queue;

  beforeEach(async () => {
    // Reset database before each test
    await offlineDatabase.reset();
    
    // Create new queue instance
    queue = new OperationQueue();
    await queue.initialize();
  });

  afterEach(async () => {
    // Clean up
    await offlineDatabase.reset();
  });

  describe('enqueue', () => {
    it('should enqueue an operation with all required fields', async () => {
      const operationId = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: { title: 'Test Report' },
        metadata: { localVersionNumber: 1, serverVersionNumber: 0 }
      });

      expect(operationId).toBeDefined();
      expect(typeof operationId).toBe('string');

      // Verify operation was persisted
      const allOps = await queue.getAllOperations();
      expect(allOps.length).toBe(1);
      expect(allOps[0].id).toBe(operationId);
      expect(allOps[0].reportId).toBe('report-1');
      expect(allOps[0].operationType).toBe('create');
      expect(allOps[0].status).toBe('pending');
    });

    it('should generate unique operation IDs', async () => {
      const id1 = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      const id2 = await queue.enqueue({
        reportId: 'report-2',
        operationType: 'update',
        reportData: {}
      });

      expect(id1).not.toBe(id2);
    });

    it('should generate unique idempotency keys', async () => {
      const op1 = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      const op2 = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      const allOps = await queue.getAllOperations();
      expect(allOps[0].idempotencyKey).not.toBe(allOps[1].idempotencyKey);
    });

    it('should track retry count and status', async () => {
      const operationId = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      const allOps = await queue.getAllOperations();
      expect(allOps[0].retryCount).toBe(0);
      expect(allOps[0].lastRetryAt).toBeNull();
    });

    it('should store metadata with version numbers', async () => {
      const operationId = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'update',
        reportData: { title: 'Updated' },
        changes: { title: { oldValue: 'Old', newValue: 'Updated' } },
        metadata: {
          localVersionNumber: 2,
          serverVersionNumber: 1,
          timestamp: Date.now()
        }
      });

      const allOps = await queue.getAllOperations();
      expect(allOps[0].metadata.localVersionNumber).toBe(2);
      expect(allOps[0].metadata.serverVersionNumber).toBe(1);
    });

    it('should throw error if reportId is missing', async () => {
      await expect(
        queue.enqueue({
          operationType: 'create',
          reportData: {}
        })
      ).rejects.toThrow('Operation must have reportId');
    });

    it('should throw error if operationType is missing', async () => {
      await expect(
        queue.enqueue({
          reportId: 'report-1',
          reportData: {}
        })
      ).rejects.toThrow('Operation must have operationType');
    });

    it('should increment operation sequence number for FIFO ordering', async () => {
      const id1 = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      const id2 = await queue.enqueue({
        reportId: 'report-2',
        operationType: 'create',
        reportData: {}
      });

      const allOps = await queue.getAllOperations();
      const op1 = allOps.find(op => op.id === id1);
      const op2 = allOps.find(op => op.id === id2);

      expect(op2.operationSequenceNumber).toBeGreaterThan(op1.operationSequenceNumber);
    });

    it('should emit operation-enqueued event', async () => {
      const eventData = [];
      queue.subscribe('operation-enqueued', (data) => {
        eventData.push(data);
      });

      await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      expect(eventData.length).toBe(1);
      expect(eventData[0].reportId).toBe('report-1');
    });
  });

  describe('getQueue', () => {
    it('should return all pending operations in FIFO order', async () => {
      // Add operations with slight delays to ensure different timestamps
      await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      // Small delay to ensure createdAt differs
      await new Promise(resolve => setTimeout(resolve, 10));

      await queue.enqueue({
        reportId: 'report-2',
        operationType: 'create',
        reportData: {}
      });

      const queueOps = await queue.getQueue();
      expect(queueOps.length).toBe(2);
      expect(queueOps[0].reportId).toBe('report-1');
      expect(queueOps[1].reportId).toBe('report-2');
      expect(queueOps[0].createdAt).toBeLessThanOrEqual(queueOps[1].createdAt);
    });

    it('should not return non-pending operations', async () => {
      const id1 = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      await queue.enqueue({
        reportId: 'report-2',
        operationType: 'create',
        reportData: {}
      });

      // Mark first as completed
      await queue.markAsCompleted(id1);

      const queueOps = await queue.getQueue();
      expect(queueOps.length).toBe(1);
      expect(queueOps[0].reportId).toBe('report-2');
    });

    it('should return empty array if queue is empty', async () => {
      const queueOps = await queue.getQueue();
      expect(queueOps.length).toBe(0);
      expect(Array.isArray(queueOps)).toBe(true);
    });
  });

  describe('getCount', () => {
    it('should return accurate count of pending operations', async () => {
      expect(await queue.getCount()).toBe(0);

      await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });
      expect(await queue.getCount()).toBe(1);

      await queue.enqueue({
        reportId: 'report-2',
        operationType: 'create',
        reportData: {}
      });
      expect(await queue.getCount()).toBe(2);
    });

    it('should not count completed operations', async () => {
      const id1 = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      expect(await queue.getCount()).toBe(1);

      await queue.markAsCompleted(id1);

      expect(await queue.getCount()).toBe(0);
    });

    it('should not count failed operations', async () => {
      const id1 = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      expect(await queue.getCount()).toBe(1);

      await queue.markAsFailed(id1, 'Network error');

      expect(await queue.getCount()).toBe(0);
    });
  });

  describe('updateStatus', () => {
    it('should update operation status', async () => {
      const id = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      await queue.updateStatus(id, 'syncing');

      const allOps = await queue.getAllOperations();
      expect(allOps[0].status).toBe('syncing');
    });

    it('should validate status values', async () => {
      const id = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      await expect(
        queue.updateStatus(id, 'invalid_status')
      ).rejects.toThrow('Invalid status');
    });

    it('should emit operation-status-changed event', async () => {
      const id = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      const eventData = [];
      queue.subscribe('operation-status-changed', (data) => {
        eventData.push(data);
      });

      await queue.updateStatus(id, 'syncing');

      expect(eventData.length).toBe(1);
      expect(eventData[0].status).toBe('syncing');
    });
  });

  describe('markAsRetrying', () => {
    it('should increment retry count', async () => {
      const id = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      await queue.markAsRetrying(id, 'Network timeout');

      const allOps = await queue.getAllOperations();
      expect(allOps[0].retryCount).toBe(1);
      expect(allOps[0].status).toBe('retrying');
    });

    it('should track multiple retry attempts', async () => {
      const id = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      await queue.markAsRetrying(id, 'Attempt 1');
      await queue.markAsRetrying(id, 'Attempt 2');
      await queue.markAsRetrying(id, 'Attempt 3');

      const allOps = await queue.getAllOperations();
      expect(allOps[0].retryCount).toBe(3);
    });

    it('should update lastRetryAt timestamp', async () => {
      const id = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      const beforeRetry = Date.now();
      await queue.markAsRetrying(id, 'Error');
      const afterRetry = Date.now();

      const allOps = await queue.getAllOperations();
      expect(allOps[0].lastRetryAt).toBeGreaterThanOrEqual(beforeRetry);
      expect(allOps[0].lastRetryAt).toBeLessThanOrEqual(afterRetry);
    });

    it('should emit operation-retrying event', async () => {
      const id = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      const eventData = [];
      queue.subscribe('operation-retrying', (data) => {
        eventData.push(data);
      });

      await queue.markAsRetrying(id, 'Error');

      expect(eventData.length).toBe(1);
      expect(eventData[0].retryCount).toBe(1);
    });
  });

  describe('markAsCompleted', () => {
    it('should remove operation from queue', async () => {
      const id = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      expect(await queue.getCount()).toBe(1);

      await queue.markAsCompleted(id);

      expect(await queue.getCount()).toBe(0);
    });

    it('should emit operation-completed event', async () => {
      const id = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: { title: 'Test' }
      });

      const eventData = [];
      queue.subscribe('operation-completed', (data) => {
        eventData.push(data);
      });

      await queue.markAsCompleted(id);

      expect(eventData.length).toBe(1);
      expect(eventData[0].reportId).toBe('report-1');
    });

    it('should throw error if operation not found', async () => {
      await expect(
        queue.markAsCompleted('nonexistent-id')
      ).rejects.toThrow('not found');
    });
  });

  describe('markAsFailed', () => {
    it('should mark operation as failed with error message', async () => {
      const id = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      await queue.markAsFailed(id, 'Server error');

      const allOps = await queue.getAllOperations();
      expect(allOps[0].status).toBe('failed');
      expect(allOps[0].error).toBe('Server error');
    });

    it('should emit operation-failed event', async () => {
      const id = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      const eventData = [];
      queue.subscribe('operation-failed', (data) => {
        eventData.push(data);
      });

      await queue.markAsFailed(id, 'Validation error');

      expect(eventData.length).toBe(1);
      expect(eventData[0].error).toBe('Validation error');
    });
  });

  describe('getOperationsByReportId', () => {
    it('should return all operations for a specific report', async () => {
      const id1 = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      const id2 = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'update',
        reportData: { title: 'Updated' }
      });

      await queue.enqueue({
        reportId: 'report-2',
        operationType: 'create',
        reportData: {}
      });

      const opsForReport1 = await queue.getOperationsByReportId('report-1');
      expect(opsForReport1.length).toBe(2);
      expect(opsForReport1.every(op => op.reportId === 'report-1')).toBe(true);
    });

    it('should return operations in FIFO order', async () => {
      await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      await new Promise(resolve => setTimeout(resolve, 10));

      await queue.enqueue({
        reportId: 'report-1',
        operationType: 'update',
        reportData: {}
      });

      const ops = await queue.getOperationsByReportId('report-1');
      expect(ops.length).toBe(2);
      expect(ops[0].operationType).toBe('create');
      expect(ops[1].operationType).toBe('update');
      expect(ops[0].createdAt).toBeLessThanOrEqual(ops[1].createdAt);
    });

    it('should return empty array if no operations for report', async () => {
      const ops = await queue.getOperationsByReportId('nonexistent-report');
      expect(ops.length).toBe(0);
    });
  });

  describe('getFailedOperations', () => {
    it('should return only failed operations', async () => {
      const id1 = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      const id2 = await queue.enqueue({
        reportId: 'report-2',
        operationType: 'create',
        reportData: {}
      });

      await queue.markAsFailed(id1, 'Error 1');
      await queue.markAsFailed(id2, 'Error 2');

      const failedOps = await queue.getFailedOperations();
      expect(failedOps.length).toBe(2);
      expect(failedOps.every(op => op.status === 'failed')).toBe(true);
    });

    it('should not include non-failed operations', async () => {
      const id1 = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      await queue.enqueue({
        reportId: 'report-2',
        operationType: 'create',
        reportData: {}
      });

      await queue.markAsFailed(id1, 'Error');

      const failedOps = await queue.getFailedOperations();
      expect(failedOps.length).toBe(1);
      expect(failedOps[0].reportId).toBe('report-1');
    });
  });

  describe('hasOperations', () => {
    it('should return false when queue is empty', async () => {
      const hasOps = await queue.hasOperations();
      expect(hasOps).toBe(false);
    });

    it('should return true when queue has pending operations', async () => {
      await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      const hasOps = await queue.hasOperations();
      expect(hasOps).toBe(true);
    });

    it('should return false after all operations are removed', async () => {
      const id = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      await queue.markAsCompleted(id);

      const hasOps = await queue.hasOperations();
      expect(hasOps).toBe(false);
    });
  });

  describe('clearQueue', () => {
    it('should clear all operations', async () => {
      await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      await queue.enqueue({
        reportId: 'report-2',
        operationType: 'update',
        reportData: {}
      });

      expect(await queue.getCount()).toBe(2);

      await queue.clearQueue();

      expect(await queue.getCount()).toBe(0);
      const allOps = await queue.getAllOperations();
      expect(allOps.length).toBe(0);
    });

    it('should emit queue-cleared event', async () => {
      const eventData = [];
      queue.subscribe('queue-cleared', (data) => {
        eventData.push(data);
      });

      await queue.clearQueue();

      expect(eventData.length).toBe(1);
    });
  });

  describe('event subscriptions', () => {
    it('should allow subscriptions and emit events', async () => {
      const events = [];
      
      const unsubscribe = queue.subscribe('operation-enqueued', (data) => {
        events.push(data);
      });

      await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      expect(events.length).toBe(1);

      unsubscribe();

      await queue.enqueue({
        reportId: 'report-2',
        operationType: 'create',
        reportData: {}
      });

      expect(events.length).toBe(1); // Should still be 1 after unsubscribe
    });

    it('should handle multiple subscribers', async () => {
      const events1 = [];
      const events2 = [];

      queue.subscribe('operation-enqueued', (data) => {
        events1.push(data);
      });

      queue.subscribe('operation-enqueued', (data) => {
        events2.push(data);
      });

      await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      expect(events1.length).toBe(1);
      expect(events2.length).toBe(1);
    });
  });

  describe('persistence across sessions', () => {
    it('should restore operations after re-initialization', async () => {
      const id1 = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      await queue.enqueue({
        reportId: 'report-2',
        operationType: 'create',
        reportData: {}
      });

      // Simulate new session
      const newQueue = new OperationQueue();
      await newQueue.initialize();

      const queueOps = await newQueue.getQueue();
      expect(queueOps.length).toBe(2);
      expect(queueOps[0].reportId).toBe('report-1');
    });

    it('should maintain FIFO order across sessions', async () => {
      const id1 = await queue.enqueue({
        reportId: 'report-1',
        operationType: 'create',
        reportData: {}
      });

      await new Promise(resolve => setTimeout(resolve, 10));

      const id2 = await queue.enqueue({
        reportId: 'report-2',
        operationType: 'create',
        reportData: {}
      });

      // New session
      const newQueue = new OperationQueue();
      await newQueue.initialize();

      const ops = await newQueue.getQueue();
      expect(ops[0].id).toBe(id1);
      expect(ops[1].id).toBe(id2);
    });
  });

  describe('idempotency keys', () => {
    it('should generate consistent idempotency keys for same operation', () => {
      const reportId = 'report-1';
      const operationType = 'create';
      const timestamp = 1000;

      const key1 = queue.generateIdempotencyKey(reportId, operationType, timestamp);
      const key2 = queue.generateIdempotencyKey(reportId, operationType, timestamp);

      expect(key1).toBe(key2);
      expect(key1).toBe('report-1_create_1000');
    });

    it('should generate different keys for different operations', () => {
      const key1 = queue.generateIdempotencyKey('report-1', 'create', 1000);
      const key2 = queue.generateIdempotencyKey('report-1', 'update', 1000);
      const key3 = queue.generateIdempotencyKey('report-2', 'create', 1000);

      expect(key1).not.toBe(key2);
      expect(key1).not.toBe(key3);
      expect(key2).not.toBe(key3);
    });
  });
});
