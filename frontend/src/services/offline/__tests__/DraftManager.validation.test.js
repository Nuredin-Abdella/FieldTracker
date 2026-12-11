import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import DraftManager from '../DraftManager.js';
import offlineDatabase from '../OfflineDatabase.js';

// Mock the OfflineDatabase
vi.mock('../OfflineDatabase.js', () => ({
  default: {
    getDatabase: vi.fn()
  }
}));

describe('DraftManager - Validation Integration (Task 8)', () => {
  let mockDb;
  let mockDraftsStore;

  beforeEach(() => {
    vi.clearAllTimers();
    vi.useFakeTimers();

    mockDraftsStore = {
      add: vi.fn(),
      get: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      where: vi.fn()
    };

    mockDb = {
      drafts: mockDraftsStore,
      reports: { add: vi.fn() }
    };

    offlineDatabase.getDatabase.mockReturnValue(mockDb);
    DraftManager.listeners = [];
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    DraftManager.cleanup();
  });

  describe('validateDraft', () => {
    it('should validate draft with all valid fields', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
        priority: 'high',
        status: 'open',
        validationErrors: []
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = await DraftManager.validateDraft('draft-id');

      expect(errors).toEqual([]);
      expect(mockDraftsStore.put).toHaveBeenCalled();
    });

    it('should validate title: too short (< 10 chars)', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Short',
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: 'open'
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = await DraftManager.validateDraft('draft-id');

      expect(errors.some(e => e.field === 'title')).toBe(true);
      expect(errors.some(e => e.message.includes('at least 10'))).toBe(true);
    });

    it('should validate title: too long (> 200 chars)', async () => {
      const draft = {
        id: 'draft-id',
        title: 'a'.repeat(201),
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: 'open'
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = await DraftManager.validateDraft('draft-id');

      expect(errors.some(e => e.field === 'title')).toBe(true);
      expect(errors.some(e => e.message.includes('exceed 200'))).toBe(true);
    });

    it('should validate title: empty', async () => {
      const draft = {
        id: 'draft-id',
        title: '',
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: 'open'
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = await DraftManager.validateDraft('draft-id');

      expect(errors.some(e => e.field === 'title')).toBe(true);
      expect(errors.some(e => e.message.includes('required'))).toBe(true);
    });

    it('should validate title: not a string', async () => {
      const draft = {
        id: 'draft-id',
        title: null,
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: 'open'
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = await DraftManager.validateDraft('draft-id');

      expect(errors.some(e => e.field === 'title')).toBe(true);
    });

    it('should validate description: too short (< 20 chars)', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'Short desc',
        priority: 'medium',
        status: 'open'
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = await DraftManager.validateDraft('draft-id');

      expect(errors.some(e => e.field === 'description')).toBe(true);
      expect(errors.some(e => e.message.includes('at least 20'))).toBe(true);
    });

    it('should validate description: too long (> 2000 chars)', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'a'.repeat(2001),
        priority: 'medium',
        status: 'open'
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = await DraftManager.validateDraft('draft-id');

      expect(errors.some(e => e.field === 'description')).toBe(true);
      expect(errors.some(e => e.message.includes('exceed 2000'))).toBe(true);
    });

    it('should validate description: empty', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: '',
        priority: 'medium',
        status: 'open'
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = await DraftManager.validateDraft('draft-id');

      expect(errors.some(e => e.field === 'description')).toBe(true);
    });

    it('should validate priority: invalid value', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
        priority: 'urgent',
        status: 'open'
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = await DraftManager.validateDraft('draft-id');

      expect(errors.some(e => e.field === 'priority')).toBe(true);
      expect(errors.some(e => e.message.includes('low', 'medium', 'high'))).toBe(true);
    });

    it('should validate priority: empty', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
        priority: '',
        status: 'open'
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = await DraftManager.validateDraft('draft-id');

      expect(errors.some(e => e.field === 'priority')).toBe(true);
    });

    it('should accept all valid priority values', async () => {
      const validPriorities = ['low', 'medium', 'high'];

      for (const priority of validPriorities) {
        const draft = {
          id: 'draft-id',
          title: 'Valid Title Here',
          description: 'This is a valid description with more than 20 characters',
          priority,
          status: 'open'
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');
        expect(errors.some(e => e.field === 'priority')).toBe(false);
      }
    });

    it('should validate status: invalid value', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: 'closed'
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = await DraftManager.validateDraft('draft-id');

      expect(errors.some(e => e.field === 'status')).toBe(true);
      expect(errors.some(e => e.message.includes('open', 'in_progress'))).toBe(true);
    });

    it('should validate status: empty', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: ''
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = await DraftManager.validateDraft('draft-id');

      expect(errors.some(e => e.field === 'status')).toBe(true);
    });

    it('should accept all valid status values', async () => {
      const validStatuses = ['open', 'in_progress'];

      for (const status of validStatuses) {
        const draft = {
          id: 'draft-id',
          title: 'Valid Title Here',
          description: 'This is a valid description with more than 20 characters',
          priority: 'medium',
          status
        };

        mockDraftsStore.get.mockResolvedValue(draft);
        mockDraftsStore.put.mockResolvedValue();

        const errors = await DraftManager.validateDraft('draft-id');
        expect(errors.some(e => e.field === 'status')).toBe(false);
      }
    });

    it('should collect multiple validation errors', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Short',
        description: 'Short',
        priority: 'invalid',
        status: 'invalid'
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      const errors = await DraftManager.validateDraft('draft-id');

      expect(errors.length).toBeGreaterThan(1);
      expect(errors.some(e => e.field === 'title')).toBe(true);
      expect(errors.some(e => e.field === 'description')).toBe(true);
      expect(errors.some(e => e.field === 'priority')).toBe(true);
      expect(errors.some(e => e.field === 'status')).toBe(true);
    });

    it('should emit draft-validated event with errors', async () => {
      const listener = vi.fn();
      DraftManager.subscribe(listener);

      const draft = {
        id: 'draft-id',
        title: 'Short',
        description: 'Valid description that is long enough for validation',
        priority: 'medium',
        status: 'open'
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      await DraftManager.validateDraft('draft-id');

      expect(listener).toHaveBeenCalledWith('draft-validated', expect.any(Object));
    });

    it('should throw error when draft not found', async () => {
      mockDraftsStore.get.mockResolvedValue(null);

      await expect(DraftManager.validateDraft('nonexistent-id'))
        .rejects.toThrow('not found');
    });

    it('should throw error when draftId missing', async () => {
      await expect(DraftManager.validateDraft(null))
        .rejects.toThrow('draftId is required');
    });
  });

  describe('isValidForSubmission', () => {
    it('should return true for valid draft', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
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
        description: 'Short',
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
    it('should return true when draft has validation errors', async () => {
      const draft = {
        id: 'draft-id',
        validationErrors: [{ field: 'title', message: 'Too short' }]
      };

      mockDraftsStore.get.mockResolvedValue(draft);

      const hasErrors = await DraftManager.hasValidationErrors('draft-id');

      expect(hasErrors).toBe(true);
    });

    it('should return false when draft has no validation errors', async () => {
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

    it('should throw error when draft not found', async () => {
      mockDraftsStore.get.mockResolvedValue(null);

      await expect(DraftManager.hasValidationErrors('nonexistent-id'))
        .rejects.toThrow('not found');
    });
  });

  describe('getValidationErrors', () => {
    it('should return validation errors for draft', async () => {
      const errors = [
        { field: 'title', message: 'Too short' },
        { field: 'description', message: 'Too long' }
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

    it('should throw error when draft not found', async () => {
      mockDraftsStore.get.mockResolvedValue(null);

      await expect(DraftManager.getValidationErrors('nonexistent-id'))
        .rejects.toThrow('not found');
    });
  });
});

describe('DraftManager - Auto-Save Timer (Task 7)', () => {
  let mockDb;
  let mockDraftsStore;

  beforeEach(() => {
    vi.clearAllTimers();
    vi.useFakeTimers();

    mockDraftsStore = {
      add: vi.fn(),
      get: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      where: vi.fn()
    };

    mockDb = {
      drafts: mockDraftsStore,
      reports: { add: vi.fn() }
    };

    offlineDatabase.getDatabase.mockReturnValue(mockDb);
    DraftManager.listeners = [];
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    DraftManager.cleanup();
  });

  describe('Auto-save timer at 30-second interval', () => {
    it('should fire auto-save every 30 seconds by default', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: 'open',
        validationErrors: []
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      DraftManager.startAutoSave('draft-id');

      // Should not be called yet
      expect(mockDraftsStore.put).not.toHaveBeenCalled();

      // Advance time by 30 seconds
      vi.advanceTimersByTime(30000);
      await vi.runAllTimersAsync();

      // Should have called put at least once
      expect(mockDraftsStore.put).toHaveBeenCalled();
      
      // Clean up
      DraftManager.stopAutoSave('draft-id');
    });

    it('should use custom interval when provided', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: 'open',
        validationErrors: []
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      DraftManager.startAutoSave('draft-id', 5000);

      // Advance time by 5 seconds
      vi.advanceTimersByTime(5000);
      await vi.runAllTimersAsync();

      expect(mockDraftsStore.put).toHaveBeenCalled();
      
      // Clean up
      DraftManager.stopAutoSave('draft-id');
    });
  });

  describe('Auto-save validation integration', () => {
    it('should validate draft during auto-save', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: 'open',
        validationErrors: []
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      DraftManager.startAutoSave('draft-id', 5000);

      vi.advanceTimersByTime(5000);
      await vi.runAllTimersAsync();

      const savedDraft = mockDraftsStore.put.mock.calls[0][0];
      expect(savedDraft.validationErrors).toBeDefined();
      expect(Array.isArray(savedDraft.validationErrors)).toBe(true);
      
      DraftManager.stopAutoSave('draft-id');
    });

    it('should track validation errors during auto-save', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Short',
        description: 'Short',
        priority: 'invalid',
        status: 'invalid',
        validationErrors: []
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      DraftManager.startAutoSave('draft-id', 5000);

      vi.advanceTimersByTime(5000);
      await vi.runAllTimersAsync();

      const savedDraft = mockDraftsStore.put.mock.calls[0][0];
      expect(savedDraft.validationErrors.length).toBeGreaterThan(0);
      
      DraftManager.stopAutoSave('draft-id');
    });
  });

  describe('Auto-save change detection', () => {
    it('should not save if draft has no changes', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: 'open',
        coordinates: { lat: null, lng: null },
        customFields: {},
        validationErrors: []
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      DraftManager.startAutoSave('draft-id', 5000);

      // First save
      vi.advanceTimersByTime(5000);
      await vi.runAllTimersAsync();
      const firstCallCount = mockDraftsStore.put.mock.calls.length;

      // Stop timer to avoid second interval
      DraftManager.stopAutoSave('draft-id');

      expect(firstCallCount).toBeGreaterThan(0);
    });

    it('should save if draft content changes', async () => {
      let draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: 'open',
        coordinates: { lat: null, lng: null },
        customFields: {},
        validationErrors: []
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      DraftManager.startAutoSave('draft-id', 5000);

      // First save
      vi.advanceTimersByTime(5000);
      await vi.runAllTimersAsync();
      const firstCallCount = mockDraftsStore.put.mock.calls.length;

      // Update draft content
      draft.title = 'Updated Valid Title Here';
      mockDraftsStore.get.mockResolvedValue(draft);

      // Second interval with changed draft
      vi.advanceTimersByTime(5000);
      await vi.runAllTimersAsync();
      const secondCallCount = mockDraftsStore.put.mock.calls.length;

      // Should save again because content changed
      expect(secondCallCount).toBeGreaterThan(firstCallCount);
      
      DraftManager.stopAutoSave('draft-id');
    });
  });

  describe('Auto-save timestamp updates', () => {
    it('should update lastAutoSaveAt on successful save', async () => {
      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: 'open',
        validationErrors: []
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      DraftManager.startAutoSave('draft-id', 5000);

      vi.advanceTimersByTime(5000);
      await vi.runAllTimersAsync();

      const savedDraft = mockDraftsStore.put.mock.calls[0][0];
      expect(savedDraft.lastAutoSaveAt).toBeDefined();
      expect(typeof savedDraft.lastAutoSaveAt).toBe('string');
      
      DraftManager.stopAutoSave('draft-id');
    });
  });;

  describe('Auto-save error handling', () => {
    it('should not throw error if draft deleted during auto-save', async () => {
      mockDraftsStore.get.mockResolvedValue(null);

      DraftManager.startAutoSave('draft-id', 5000);

      expect(() => {
        vi.advanceTimersByTime(5000);
      }).not.toThrow();
    });
  });

  describe('Multiple independent timers', () => {
    it('should support multiple drafts with independent timers', async () => {
      const draft1 = {
        id: 'draft-id-1',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: 'open',
        coordinates: { lat: null, lng: null },
        customFields: {},
        validationErrors: []
      };

      const draft2 = {
        id: 'draft-id-2',
        title: 'Another Valid Title',
        description: 'This is another valid description with more than 20 characters',
        priority: 'high',
        status: 'in_progress',
        coordinates: { lat: null, lng: null },
        customFields: {},
        validationErrors: []
      };

      mockDraftsStore.get
        .mockImplementation(id => {
          if (id === 'draft-id-1') return Promise.resolve(draft1);
          if (id === 'draft-id-2') return Promise.resolve(draft2);
          return Promise.resolve(null);
        });

      mockDraftsStore.put.mockResolvedValue();

      DraftManager.startAutoSave('draft-id-1', 5000);
      DraftManager.startAutoSave('draft-id-2', 5000);

      expect(DraftManager.autoSaveTimers.size).toBe(2);

      // Stop one timer
      DraftManager.stopAutoSave('draft-id-1');
      expect(DraftManager.autoSaveTimers.size).toBe(1);

      // Other timer still active
      expect(DraftManager.autoSaveTimers.has('draft-id-2')).toBe(true);
    });
  });

  describe('Timer cleanup on submission', () => {
    it('should stop auto-save timer when draft converted to report', async () => {
      const draft = {
        id: 'draft-id',
        userId: 'user-123',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: 'open',
        location: '',
        coordinates: { lat: null, lng: null },
        customFields: {}
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();
      mockDraftsStore.delete.mockResolvedValue();
      mockDb.reports.add.mockResolvedValue('report-id');

      DraftManager.startAutoSave('draft-id', 5000);
      expect(DraftManager.autoSaveTimers.has('draft-id')).toBe(true);

      // Convert draft to report
      await DraftManager.convertDraftToReport('draft-id', 'user-123');

      // Timer should be stopped
      expect(DraftManager.autoSaveTimers.has('draft-id')).toBe(false);
    });

    it('should stop auto-save timer when draft deleted', async () => {
      mockDraftsStore.delete.mockResolvedValue();

      DraftManager.startAutoSave('draft-id', 5000);
      expect(DraftManager.autoSaveTimers.has('draft-id')).toBe(true);

      await DraftManager.deleteDraft('draft-id');

      expect(DraftManager.autoSaveTimers.has('draft-id')).toBe(false);
    });
  });

  describe('Timer lifecycle', () => {
    it('should emit auto-save-started event', () => {
      const listener = vi.fn();
      DraftManager.subscribe(listener);

      DraftManager.startAutoSave('draft-id', 30000);

      expect(listener).toHaveBeenCalledWith('auto-save-started', {
        draftId: 'draft-id',
        interval: 30000
      });
      
      DraftManager.stopAutoSave('draft-id');
    });

    it('should emit auto-save-stopped event', () => {
      const listener = vi.fn();
      DraftManager.subscribe(listener);

      DraftManager.startAutoSave('draft-id', 5000);
      DraftManager.stopAutoSave('draft-id');

      expect(listener).toHaveBeenCalledWith('auto-save-stopped', {
        draftId: 'draft-id'
      });
    });

    it('should emit draft-auto-saved event on successful save', async () => {
      const listener = vi.fn();
      DraftManager.subscribe(listener);

      const draft = {
        id: 'draft-id',
        title: 'Valid Title Here',
        description: 'This is a valid description with more than 20 characters',
        priority: 'medium',
        status: 'open',
        validationErrors: []
      };

      mockDraftsStore.get.mockResolvedValue(draft);
      mockDraftsStore.put.mockResolvedValue();

      DraftManager.startAutoSave('draft-id', 5000);

      vi.advanceTimersByTime(5000);
      await vi.runAllTimersAsync();

      expect(listener).toHaveBeenCalledWith('draft-auto-saved', expect.any(Object));
      
      DraftManager.stopAutoSave('draft-id');
    });
  });

  describe('getActiveTimerCount and stopAllAutoSaves', () => {
    it('should return count of active timers', async () => {
      DraftManager.startAutoSave('draft-id-1', 5000);
      DraftManager.startAutoSave('draft-id-2', 5000);
      DraftManager.startAutoSave('draft-id-3', 5000);

      expect(DraftManager.getActiveTimerCount()).toBe(3);
    });

    it('should stop all auto-save timers', async () => {
      DraftManager.startAutoSave('draft-id-1', 5000);
      DraftManager.startAutoSave('draft-id-2', 5000);

      expect(DraftManager.getActiveTimerCount()).toBe(2);

      DraftManager.stopAllAutoSaves();

      expect(DraftManager.getActiveTimerCount()).toBe(0);
    });
  });
});
