import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import DraftManager from '../DraftManager.js';
import offlineDatabase from '../OfflineDatabase.js';

// Mock the OfflineDatabase
vi.mock('../OfflineDatabase.js', () => ({
  default: {
    getDatabase: vi.fn()
  }
}));

describe('DraftManager', () => {
  let mockDb;
  let mockDraftsStore;
  let mockReportsStore;

  beforeEach(() => {
    // Reset all timers
    vi.clearAllTimers();
    vi.useFakeTimers();

    // Setup mock database
    mockDraftsStore = {
      add: vi.fn(),
      get: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      where: vi.fn()
    };

    mockReportsStore = {
      add: vi.fn()
    };

    mockDb = {
      drafts: mockDraftsStore,
      reports: mockReportsStore
    };

    offlineDatabase.getDatabase.mockReturnValue(mockDb);

    // Clear listeners
    DraftManager.listeners = [];
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    DraftManager.cleanup();
  });

  describe('createDraft', () => {
    it('should create a new draft with all required fields', async () => {
      const userId = 'user-123';
      const draftData = {
        title: 'Test Draft',
        description: 'Test Description'
      };

      mockDraftsStore.add.mockResolvedValue('draft-id');

      const draftId = await DraftManager.createDraft(userId, draftData);

      // draftId should be a string UUID, check it's not empty
      expect(typeof draftId).toBe('string');
      expect(draftId.length).toBeGreaterThan(0);
      expect(mockDraftsStore.add).toHaveBeenCalled();
      
      const addedDraft = mockDraftsStore.add.mock.calls[0][0];
      expect(addedDraft.userId).toBe(userId);
      expect(addedDraft.title).toBe('Test Draft');
      expect(addedDraft.description).toBe('Test Description');
      expect(addedDraft.priority).toBe('medium');
      expect(addedDraft.status).toBe('open');
      expect(addedDraft.coordinates).toEqual({ lat: null, lng: null });
      expect(addedDraft.createdAt).toBeDefined();
      expect(addedDraft.updatedAt).toBeDefined();
      expect(addedDraft.lastAutoSaveAt).toBeDefined();
      expect(addedDraft.validationErrors).toEqual([]);
    });

    it('should use default values for missing draft fields', async () => {
      const userId = 'user-123';

      mockDraftsStore.add.mockResolvedValue('draft-id');

      const draftId = await DraftManager.createDraft(userId, {});

      const addedDraft = mockDraftsStore.add.mock.calls[0][0];
      expect(addedDraft.title).toBe('');
      expect(addedDraft.description).toBe('');
      expect(addedDraft.priority).toBe('medium');
      expect(addedDraft.status).toBe('open');
      expect(addedDraft.location).toBe('');
    });

    it('should throw error when userId is missing', async () => {
      await expect(DraftManager.createDraft(null, {})).rejects.toThrow('userId is required');
      expect(mockDraftsStore.add).not.toHaveBeenCalled();
    });

    it('should emit draft-created event', async () => {
      const listener = vi.fn();
      DraftManager.subscribe(listener);

      mockDraftsStore.add.mockResolvedValue('draft-id');

      await DraftManager.createDraft('user-123', { title: 'Test' });

      expect(listener).toHaveBeenCalledWith('draft-created', expect.objectContaining({
        draftId: expect.any(String)
      }));
    });
  });

  describe('readDraft', () => {
    it('should read a draft by ID', async () => {
      const draft = { id: 'draft-id', title: 'Test' };
      mockDraftsStore.get.mockResolvedValue(draft);

      const result = await DraftManager.readDraft('draft-id');

      expect(result).toEqual(draft);
      expect(mockDraftsStore.get).toHaveBeenCalledWith('draft-id');
    });

    it('should return undefined if draft not found', async () => {
      mockDraftsStore.get.mockResolvedValue(undefined);

      const result = await DraftManager.readDraft('nonexistent-id');

      expect(result).toBeUndefined();
    });
  });

  describe('updateDraft', () => {
    it('should update a draft with partial updates', async () => {
      const existingDraft = {
        id: 'draft-id',
        title: 'Old Title',
        description: 'Old Description'
      };

      mockDraftsStore.get.mockResolvedValue(existingDraft);
      mockDraftsStore.put.mockResolvedValue();

      await DraftManager.updateDraft('draft-id', {
        title: 'New Title'
      });

      expect(mockDraftsStore.put).toHaveBeenCalled();
      const updatedDraft = mockDraftsStore.put.mock.calls[0][0];
      expect(updatedDraft.title).toBe('New Title');
      expect(updatedDraft.description).toBe('Old Description');
      expect(updatedDraft.updatedAt).toBeDefined();
      expect(updatedDraft.lastAutoSaveAt).toBeDefined();
    });

    it('should throw error when draft not found', async () => {
      mockDraftsStore.get.mockResolvedValue(null);

      await expect(DraftManager.updateDraft('nonexistent-id', {}))
        .rejects.toThrow('not found');
    });

    it('should throw error when draftId is missing', async () => {
      await expect(DraftManager.updateDraft(null, {}))
        .rejects.toThrow('draftId is required');
    });

    it('should emit draft-updated event', async () => {
      const listener = vi.fn();
      DraftManager.subscribe(listener);

      const existingDraft = { id: 'draft-id', title: 'Test' };
      mockDraftsStore.get.mockResolvedValue(existingDraft);
      mockDraftsStore.put.mockResolvedValue();

      await DraftManager.updateDraft('draft-id', { title: 'Updated' });

      expect(listener).toHaveBeenCalledWith('draft-updated', expect.any(Object));
    });
  });

  describe('deleteDraft', () => {
    it('should delete a draft permanently', async () => {
      mockDraftsStore.delete.mockResolvedValue();

      await DraftManager.deleteDraft('draft-id');

      expect(mockDraftsStore.delete).toHaveBeenCalledWith('draft-id');
    });

    it('should stop auto-save timer when deleting', async () => {
      mockDraftsStore.delete.mockResolvedValue();

      // Start a timer
      const stopAutoSaveSpy = vi.spyOn(DraftManager, 'stopAutoSave');
      
      await DraftManager.deleteDraft('draft-id');

      expect(stopAutoSaveSpy).toHaveBeenCalledWith('draft-id');
    });

    it('should throw error when draftId is missing', async () => {
      await expect(DraftManager.deleteDraft(null))
        .rejects.toThrow('draftId is required');
    });

    it('should emit draft-deleted event', async () => {
      const listener = vi.fn();
      DraftManager.subscribe(listener);

      mockDraftsStore.delete.mockResolvedValue();

      await DraftManager.deleteDraft('draft-id');

      expect(listener).toHaveBeenCalledWith('draft-deleted', { draftId: 'draft-id' });
    });
  });

  describe('getAllDrafts', () => {
    it('should get all drafts for a user sorted by updatedAt', async () => {
      const drafts = [
        { id: 'draft-1', userId: 'user-123', updatedAt: '2024-01-01T10:00:00Z' },
        { id: 'draft-2', userId: 'user-123', updatedAt: '2024-01-01T12:00:00Z' },
        { id: 'draft-3', userId: 'user-123', updatedAt: '2024-01-01T11:00:00Z' }
      ];

      const whereChain = {
        equals: vi.fn().mockReturnValue({
          toArray: vi.fn().mockResolvedValue(drafts)
        })
      };
      mockDraftsStore.where.mockReturnValue(whereChain);

      const result = await DraftManager.getAllDrafts('user-123');

      expect(mockDraftsStore.where).toHaveBeenCalledWith('userId');
      expect(whereChain.equals).toHaveBeenCalledWith('user-123');
      
      // Should be sorted by updatedAt descending
      expect(result[0].id).toBe('draft-2');
      expect(result[1].id).toBe('draft-3');
      expect(result[2].id).toBe('draft-1');
    });

    it('should throw error when userId is missing', async () => {
      await expect(DraftManager.getAllDrafts(null))
        .rejects.toThrow('userId is required');
    });
  });

  describe('getDraftCount', () => {
    it('should return draft count for a user', async () => {
      const countChain = {
        equals: vi.fn().mockReturnValue({
          count: vi.fn().mockResolvedValue(3)
        })
      };
      mockDraftsStore.where.mockReturnValue(countChain);

      const count = await DraftManager.getDraftCount('user-123');

      expect(count).toBe(3);
      expect(mockDraftsStore.where).toHaveBeenCalledWith('userId');
      expect(countChain.equals).toHaveBeenCalledWith('user-123');
    });

    it('should throw error when userId is missing', async () => {
      await expect(DraftManager.getDraftCount(null))
        .rejects.toThrow('userId is required');
    });
  });

  describe('convertDraftToReport', () => {
    it('should convert draft to report with all fields', async () => {
      const draft = {
        id: 'draft-id',
        userId: 'user-123',
        title: 'Test Report',
        description: 'Test Description',
        priority: 'high',
        status: 'in_progress',
        location: 'Field A',
        coordinates: { lat: 10.5, lng: 20.5 },
        customFields: { field1: 'value1' }
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockReportsStore.add.mockResolvedValue('report-id');
      mockDraftsStore.delete.mockResolvedValue();

      const report = await DraftManager.convertDraftToReport('draft-id', 'user-123');

      expect(report.title).toBe('Test Report');
      expect(report.description).toBe('Test Description');
      expect(report.priority).toBe('high');
      expect(report.status).toBe('in_progress');
      expect(report.location).toBe('Field A');
      expect(report.coordinates).toEqual({ lat: 10.5, lng: 20.5 });
      expect(report.creator.id).toBe('user-123');
      expect(report.creator.role).toBe('fieldworker');
      expect(report.assignee.id).toBeNull();
      expect(report.isDeleted).toBe(false);
      
      // Offline fields
      expect(report.localVersionNumber).toBe(1);
      expect(report.serverVersionNumber).toBe(0);
      expect(report.syncStatus).toBe('pending_initial_sync');
    });

    it('should stop auto-save timer before conversion', async () => {
      const stopSpy = vi.spyOn(DraftManager, 'stopAutoSave');

      const draft = {
        id: 'draft-id',
        userId: 'user-123',
        title: 'Test',
        description: 'Test',
        priority: 'medium',
        status: 'open',
        location: '',
        coordinates: { lat: null, lng: null }
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockReportsStore.add.mockResolvedValue('report-id');
      mockDraftsStore.delete.mockResolvedValue();

      await DraftManager.convertDraftToReport('draft-id', 'user-123');

      expect(stopSpy).toHaveBeenCalledWith('draft-id');
    });

    it('should delete draft after creating report', async () => {
      const draft = {
        id: 'draft-id',
        userId: 'user-123',
        title: 'Test',
        description: 'Test',
        priority: 'medium',
        status: 'open',
        location: '',
        coordinates: { lat: null, lng: null }
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockReportsStore.add.mockResolvedValue('report-id');
      mockDraftsStore.delete.mockResolvedValue();

      await DraftManager.convertDraftToReport('draft-id', 'user-123');

      expect(mockReportsStore.add).toHaveBeenCalled();
      expect(mockDraftsStore.delete).toHaveBeenCalledWith('draft-id');
    });

    it('should throw error when draft not found', async () => {
      mockDraftsStore.get.mockResolvedValue(null);

      await expect(DraftManager.convertDraftToReport('nonexistent-id', 'user-123'))
        .rejects.toThrow('not found');
    });

    it('should throw error when draftId missing', async () => {
      await expect(DraftManager.convertDraftToReport(null, 'user-123'))
        .rejects.toThrow('draftId is required');
    });

    it('should throw error when userId missing', async () => {
      await expect(DraftManager.convertDraftToReport('draft-id', null))
        .rejects.toThrow('userId is required');
    });

    it('should emit draft-converted event', async () => {
      const listener = vi.fn();
      DraftManager.subscribe(listener);

      const draft = {
        id: 'draft-id',
        userId: 'user-123',
        title: 'Test',
        description: 'Test',
        priority: 'medium',
        status: 'open',
        location: '',
        coordinates: { lat: null, lng: null }
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockReportsStore.add.mockResolvedValue('report-id');
      mockDraftsStore.delete.mockResolvedValue();

      await DraftManager.convertDraftToReport('draft-id', 'user-123');

      expect(listener).toHaveBeenCalledWith('draft-converted', expect.objectContaining({
        draftId: 'draft-id'
      }));
    });
  });

  describe('setValidationErrors', () => {
    it('should set validation errors for a draft', async () => {
      const draft = { id: 'draft-id', validationErrors: [] };
      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = [
        { field: 'title', message: 'Title too short' },
        { field: 'description', message: 'Description required' }
      ];

      await DraftManager.setValidationErrors('draft-id', errors);

      const updatedDraft = mockDraftsStore.put.mock.calls[0][0];
      expect(updatedDraft.validationErrors).toEqual(errors);
    });

    it('should throw error when draft not found', async () => {
      mockDraftsStore.get.mockResolvedValue(null);

      await expect(DraftManager.setValidationErrors('nonexistent-id', []))
        .rejects.toThrow('not found');
    });

    it('should emit validation-errors-set event', async () => {
      const listener = vi.fn();
      DraftManager.subscribe(listener);

      const draft = { id: 'draft-id', validationErrors: [] };
      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = [{ field: 'title', message: 'Invalid' }];
      await DraftManager.setValidationErrors('draft-id', errors);

      expect(listener).toHaveBeenCalledWith('draft-validation-errors-set', expect.any(Object));
    });
  });

  describe('clearValidationErrors', () => {
    it('should clear validation errors for a draft', async () => {
      const draft = {
        id: 'draft-id',
        validationErrors: [{ field: 'title', message: 'Error' }]
      };
      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      await DraftManager.clearValidationErrors('draft-id');

      const updatedDraft = mockDraftsStore.put.mock.calls[0][0];
      expect(updatedDraft.validationErrors).toEqual([]);
    });

    it('should throw error when draft not found', async () => {
      mockDraftsStore.get.mockResolvedValue(null);

      await expect(DraftManager.clearValidationErrors('nonexistent-id'))
        .rejects.toThrow('not found');
    });

    it('should emit validation-errors-cleared event', async () => {
      const listener = vi.fn();
      DraftManager.subscribe(listener);

      const draft = { id: 'draft-id', validationErrors: [] };
      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      await DraftManager.clearValidationErrors('draft-id');

      expect(listener).toHaveBeenCalledWith('draft-validation-errors-cleared', expect.any(Object));
    });
  });

  describe('updateAutoSaveTimestamp', () => {
    it('should update auto-save timestamp', async () => {
      const draft = { id: 'draft-id', updatedAt: '2024-01-01T10:00:00Z' };
      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const beforeTime = new Date().toISOString();
      await DraftManager.updateAutoSaveTimestamp('draft-id');
      const afterTime = new Date().toISOString();

      const updatedDraft = mockDraftsStore.put.mock.calls[0][0];
      expect(updatedDraft.lastAutoSaveAt).toBeDefined();
      expect(updatedDraft.updatedAt).toBeDefined();
    });

    it('should emit auto-save event', async () => {
      const listener = vi.fn();
      DraftManager.subscribe(listener);

      const draft = { id: 'draft-id' };
      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      await DraftManager.updateAutoSaveTimestamp('draft-id');

      expect(listener).toHaveBeenCalledWith('draft-auto-save', expect.any(Object));
    });
  });

  describe('startAutoSave', () => {
    it('should start auto-save timer at specified interval', async () => {
      DraftManager.startAutoSave('draft-id', 5000);

      expect(DraftManager.autoSaveTimers.has('draft-id')).toBe(true);
    });

    it('should use default 30 second interval', () => {
      DraftManager.startAutoSave('draft-id');

      expect(DraftManager.autoSaveTimers.has('draft-id')).toBe(true);
    });

    it('should stop existing timer when starting new one', () => {
      DraftManager.startAutoSave('draft-id', 5000);
      const firstTimerId = DraftManager.autoSaveTimers.get('draft-id');

      DraftManager.startAutoSave('draft-id', 5000);
      const secondTimerId = DraftManager.autoSaveTimers.get('draft-id');

      expect(firstTimerId).not.toBe(secondTimerId);
    });

    it('should emit auto-save-started event', () => {
      const listener = vi.fn();
      DraftManager.subscribe(listener);

      DraftManager.startAutoSave('draft-id', 30000);

      expect(listener).toHaveBeenCalledWith('auto-save-started', expect.objectContaining({
        draftId: 'draft-id',
        interval: 30000
      }));
    });

    it('should not throw error when draftId missing', () => {
      expect(() => DraftManager.startAutoSave(null, 30000)).not.toThrow();
    });
  });

  describe('stopAutoSave', () => {
    it('should stop auto-save timer', async () => {
      const draft = { id: 'draft-id' };
      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      DraftManager.startAutoSave('draft-id', 5000);
      expect(DraftManager.autoSaveTimers.has('draft-id')).toBe(true);

      DraftManager.stopAutoSave('draft-id');
      expect(DraftManager.autoSaveTimers.has('draft-id')).toBe(false);
    });

    it('should emit auto-save-stopped event', async () => {
      const listener = vi.fn();
      DraftManager.subscribe(listener);

      const draft = { id: 'draft-id' };
      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      DraftManager.startAutoSave('draft-id', 5000);
      DraftManager.stopAutoSave('draft-id');

      expect(listener).toHaveBeenCalledWith('auto-save-stopped', { draftId: 'draft-id' });
    });

    it('should not throw error when draftId missing', () => {
      expect(() => DraftManager.stopAutoSave(null)).not.toThrow();
    });

    it('should not throw error when timer not found', () => {
      expect(() => DraftManager.stopAutoSave('nonexistent-id')).not.toThrow();
    });
  });

  describe('subscribe', () => {
    it('should register and call listener on events', async () => {
      const listener = vi.fn();
      DraftManager.subscribe(listener);

      mockDraftsStore.add.mockResolvedValue('draft-id');
      await DraftManager.createDraft('user-123', {});

      expect(listener).toHaveBeenCalled();
    });

    it('should return unsubscribe function', () => {
      const listener = vi.fn();
      const unsubscribe = DraftManager.subscribe(listener);

      expect(typeof unsubscribe).toBe('function');

      mockDraftsStore.add.mockResolvedValue('draft-id');
      
      unsubscribe();
      DraftManager.createDraft('user-123', {});

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('cleanup', () => {
    it('should stop all auto-save timers', async () => {
      const draft = { id: 'draft-id' };
      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      DraftManager.startAutoSave('draft-id-1', 5000);
      DraftManager.startAutoSave('draft-id-2', 5000);

      expect(DraftManager.autoSaveTimers.size).toBe(2);

      DraftManager.cleanup();

      expect(DraftManager.autoSaveTimers.size).toBe(0);
    });

    it('should clear all listeners', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      DraftManager.subscribe(listener1);
      DraftManager.subscribe(listener2);

      expect(DraftManager.listeners.length).toBe(2);

      DraftManager.cleanup();

      expect(DraftManager.listeners.length).toBe(0);
    });
  });

  describe('Draft Validation - Integration Tests', () => {
    describe('validateDraft', () => {
      it('should validate valid draft and return no errors', async () => {
        const draft = {
          id: 'draft-id',
          title: 'Valid Test Title',
          description: 'This is a valid description with enough characters',
          priority: 'high',
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');

        expect(errors).toEqual([]);
        expect(mockDraftsStore.put).toHaveBeenCalled();
      });

      it('should catch invalid title - too short', async () => {
        const draft = {
          id: 'draft-id',
          title: 'Short',
          description: 'This is a valid description with enough characters',
          priority: 'high',
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');

        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some(e => e.field === 'title')).toBe(true);
        expect(errors.some(e => e.message.includes('at least 10 characters'))).toBe(true);
      });

      it('should catch invalid title - too long', async () => {
        const draft = {
          id: 'draft-id',
          title: 'A'.repeat(201),
          description: 'This is a valid description with enough characters',
          priority: 'high',
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');

        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some(e => e.field === 'title')).toBe(true);
        expect(errors.some(e => e.message.includes('not exceed 200 characters'))).toBe(true);
      });

      it('should catch missing title', async () => {
        const draft = {
          id: 'draft-id',
          title: '',
          description: 'This is a valid description with enough characters',
          priority: 'high',
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');

        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some(e => e.field === 'title')).toBe(true);
        expect(errors.some(e => e.message.includes('Title is required'))).toBe(true);
      });

      it('should catch invalid description - too short', async () => {
        const draft = {
          id: 'draft-id',
          title: 'Valid Test Title',
          description: 'Too short',
          priority: 'high',
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');

        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some(e => e.field === 'description')).toBe(true);
        expect(errors.some(e => e.message.includes('at least 20 characters'))).toBe(true);
      });

      it('should catch invalid description - too long', async () => {
        const draft = {
          id: 'draft-id',
          title: 'Valid Test Title',
          description: 'A'.repeat(2001),
          priority: 'high',
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');

        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some(e => e.field === 'description')).toBe(true);
        expect(errors.some(e => e.message.includes('not exceed 2000 characters'))).toBe(true);
      });

      it('should catch missing description', async () => {
        const draft = {
          id: 'draft-id',
          title: 'Valid Test Title',
          description: '',
          priority: 'high',
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');

        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some(e => e.field === 'description')).toBe(true);
        expect(errors.some(e => e.message.includes('Description is required'))).toBe(true);
      });

      it('should catch invalid priority value', async () => {
        const draft = {
          id: 'draft-id',
          title: 'Valid Test Title',
          description: 'This is a valid description with enough characters',
          priority: 'invalid_priority',
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');

        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some(e => e.field === 'priority')).toBe(true);
        expect(errors.some(e => e.message.includes('low', 'medium', 'high'))).toBe(true);
      });

      it('should validate valid priority values', async () => {
        const validPriorities = ['low', 'medium', 'high'];
        
        for (const priority of validPriorities) {
          const draft = {
            id: 'draft-id',
            title: 'Valid Test Title',
            description: 'This is a valid description with enough characters',
            priority,
            status: 'open'
          };

          mockDraftsStore.get.mockResolvedValue(draft);
          mockDraftsStore.put.mockResolvedValue();

          const errors = await DraftManager.validateDraft('draft-id');

          const priorityErrors = errors.filter(e => e.field === 'priority');
          expect(priorityErrors.length).toBe(0);
        }
      });

      it('should catch invalid status value', async () => {
        const draft = {
          id: 'draft-id',
          title: 'Valid Test Title',
          description: 'This is a valid description with enough characters',
          priority: 'high',
          status: 'invalid_status'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');

        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some(e => e.field === 'status')).toBe(true);
        expect(errors.some(e => e.message.includes('open', 'in_progress'))).toBe(true);
      });

      it('should validate valid status values', async () => {
        const validStatuses = ['open', 'in_progress'];
        
        for (const status of validStatuses) {
          const draft = {
            id: 'draft-id',
            title: 'Valid Test Title',
            description: 'This is a valid description with enough characters',
            priority: 'high',
            status
          };

          mockDraftsStore.get.mockResolvedValue(draft);
          mockDraftsStore.put.mockResolvedValue();

          const errors = await DraftManager.validateDraft('draft-id');

          const statusErrors = errors.filter(e => e.field === 'status');
          expect(statusErrors.length).toBe(0);
        }
      });

      it('should update draft with validation errors', async () => {
        const draft = {
          id: 'draft-id',
          title: 'Short',
          description: 'Too short',
          priority: 'invalid',
          status: 'invalid'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        await DraftManager.validateDraft('draft-id');

        expect(mockDraftsStore.put).toHaveBeenCalled();
        const updatedDraft = mockDraftsStore.put.mock.calls[0][0];
        expect(updatedDraft.validationErrors).toEqual(expect.arrayContaining([
          expect.objectContaining({ field: 'title' }),
          expect.objectContaining({ field: 'description' }),
          expect.objectContaining({ field: 'priority' }),
          expect.objectContaining({ field: 'status' })
        ]));
      });

      it('should emit validation event', async () => {
        const listener = vi.fn();
        DraftManager.subscribe(listener);

        const draft = {
          id: 'draft-id',
          title: 'Valid Test Title',
          description: 'This is a valid description with enough characters',
          priority: 'high',
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        await DraftManager.validateDraft('draft-id');

        expect(listener).toHaveBeenCalledWith('draft-validated', expect.objectContaining({
          draftId: 'draft-id',
          errors: expect.any(Array)
        }));
      });
    });

    describe('isValidForSubmission', () => {
      it('should return true for valid draft', async () => {
        const draft = {
          id: 'draft-id',
          title: 'Valid Test Title',
          description: 'This is a valid description with enough characters',
          priority: 'high',
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);

        const isValid = await DraftManager.isValidForSubmission('draft-id');

        expect(isValid).toBe(true);
      });

      it('should return false for invalid draft', async () => {
        const draft = {
          id: 'draft-id',
          title: 'Short',
          description: 'Too short',
          priority: 'invalid',
          status: 'invalid'
        };

        mockDraftsStore.get.mockResolvedValue(draft);

        const isValid = await DraftManager.isValidForSubmission('draft-id');

        expect(isValid).toBe(false);
      });

      it('should throw error when draft not found', async () => {
        mockDraftsStore.get.mockResolvedValue(null);

        await expect(DraftManager.isValidForSubmission('nonexistent-id'))
          .rejects.toThrow('not found');
      });
    });

    describe('hasValidationErrors', () => {
      it('should return true when draft has errors', async () => {
        const draft = {
          id: 'draft-id',
          validationErrors: [{ field: 'title', message: 'Invalid' }]
        };

        mockDraftsStore.get.mockResolvedValue(draft);

        const hasErrors = await DraftManager.hasValidationErrors('draft-id');

        expect(hasErrors).toBe(true);
      });

      it('should return false when draft has no errors', async () => {
        const draft = {
          id: 'draft-id',
          validationErrors: []
        };

        mockDraftsStore.get.mockResolvedValue(draft);

        const hasErrors = await DraftManager.hasValidationErrors('draft-id');

        expect(hasErrors).toBe(false);
      });

      it('should return false when validationErrors is undefined', async () => {
        const draft = {
          id: 'draft-id'
        };

        mockDraftsStore.get.mockResolvedValue(draft);

        const hasErrors = await DraftManager.hasValidationErrors('draft-id');

        expect(hasErrors).toBe(false);
      });
    });

    describe('getValidationErrors', () => {
      it('should return validation errors for draft', async () => {
        const errors = [
          { field: 'title', message: 'Too short' },
          { field: 'description', message: 'Too short' }
        ];
        const draft = {
          id: 'draft-id',
          validationErrors: errors
        };

        mockDraftsStore.get.mockResolvedValue(draft);

        const result = await DraftManager.getValidationErrors('draft-id');

        expect(result).toEqual(errors);
      });

      it('should return empty array when no errors', async () => {
        const draft = {
          id: 'draft-id',
          validationErrors: []
        };

        mockDraftsStore.get.mockResolvedValue(draft);

        const result = await DraftManager.getValidationErrors('draft-id');

        expect(result).toEqual([]);
      });

      it('should return empty array when validationErrors undefined', async () => {
        const draft = {
          id: 'draft-id'
        };

        mockDraftsStore.get.mockResolvedValue(draft);

        const result = await DraftManager.getValidationErrors('draft-id');

        expect(result).toEqual([]);
      });
    });

    describe('Auto-save validation integration', () => {
      it('should validate draft during auto-save and collect all errors', async () => {
        const draft = {
          id: 'draft-id',
          userId: 'user-123',
          title: 'Short',
          description: 'Too short',
          priority: 'invalid',
          status: 'invalid',
          location: '',
          coordinates: { lat: null, lng: null },
          customFields: {}
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        // Start auto-save with short interval
        DraftManager.startAutoSave('draft-id', 10);

        // Wait for auto-save to trigger
        await vi.advanceTimersByTimeAsync(15);

        // Check that validation errors were stored
        const putCalls = mockDraftsStore.put.mock.calls;
        expect(putCalls.length).toBeGreaterThan(0);

        const savedDraft = putCalls[0][0];
        expect(savedDraft.validationErrors).toBeDefined();
        expect(Array.isArray(savedDraft.validationErrors)).toBe(true);
        expect(savedDraft.validationErrors.length).toBeGreaterThan(0);
      });

      it('should not block auto-save when validation fails', async () => {
        const draft = {
          id: 'draft-id',
          userId: 'user-123',
          title: 'Short',
          description: 'Too short',
          priority: 'invalid',
          status: 'invalid',
          location: '',
          coordinates: { lat: null, lng: null },
          customFields: {}
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        DraftManager.startAutoSave('draft-id', 10);

        await vi.advanceTimersByTimeAsync(15);

        // Auto-save should still save to database despite validation errors
        expect(mockDraftsStore.put).toHaveBeenCalled();
      });
    });

    describe('Edge cases - boundary testing', () => {
      it('should accept title with exactly 10 characters (minimum)', async () => {
        const draft = {
          id: 'draft-id',
          title: '1234567890',
          description: 'This is a valid description with enough characters',
          priority: 'medium',
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');

        const titleErrors = errors.filter(e => e.field === 'title');
        expect(titleErrors.length).toBe(0);
      });

      it('should accept title with exactly 200 characters (maximum)', async () => {
        const draft = {
          id: 'draft-id',
          title: 'A'.repeat(200),
          description: 'This is a valid description with enough characters',
          priority: 'medium',
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');

        const titleErrors = errors.filter(e => e.field === 'title');
        expect(titleErrors.length).toBe(0);
      });

      it('should accept description with exactly 20 characters (minimum)', async () => {
        const draft = {
          id: 'draft-id',
          title: 'Valid Test Title',
          description: '12345678901234567890',
          priority: 'medium',
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');

        const descriptionErrors = errors.filter(e => e.field === 'description');
        expect(descriptionErrors.length).toBe(0);
      });

      it('should accept description with exactly 2000 characters (maximum)', async () => {
        const draft = {
          id: 'draft-id',
          title: 'Valid Test Title',
          description: 'A'.repeat(2000),
          priority: 'medium',
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');

        const descriptionErrors = errors.filter(e => e.field === 'description');
        expect(descriptionErrors.length).toBe(0);
      });

      it('should collect multiple validation errors simultaneously', async () => {
        const draft = {
          id: 'draft-id',
          title: 'Short',
          description: 'Too short',
          priority: 'critical',
          status: 'completed'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');

        // Should have errors for all 4 fields
        expect(errors.length).toBe(4);
        expect(errors.filter(e => e.field === 'title').length).toBe(1);
        expect(errors.filter(e => e.field === 'description').length).toBe(1);
        expect(errors.filter(e => e.field === 'priority').length).toBe(1);
        expect(errors.filter(e => e.field === 'status').length).toBe(1);
      });
    });
  });
});
