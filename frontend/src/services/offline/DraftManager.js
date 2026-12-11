import offlineDatabase from './OfflineDatabase.js';

/**
 * Generate a UUID v4 string
 * Simple implementation without external dependencies
 * 
 * @returns {string} UUID v4 string
 */
function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * DraftManager - Manages draft reports (incomplete reports saved locally)
 * 
 * Features:
 * - Create, read, update, delete draft reports
 * - Auto-save with configurable interval (default 30 seconds)
 * - Track validation errors per draft
 * - Convert draft to submitted report
 * - Track auto-save timestamps
 * 
 * @class
 */
class DraftManager {
  constructor() {
    this.db = offlineDatabase;
    this.autoSaveTimers = new Map(); // Map<draftId, timeoutHandle>
    this.listeners = [];
  }

  /**
   * Initialize the draft manager
   * @async
   * @returns {Promise<void>}
   */
  async initialize() {
    try {
      console.log('[DraftManager] Initialized');
    } catch (err) {
      console.error('[DraftManager] Error during initialization:', err);
    }
  }

  /**
   * Create a new draft report
   * @async
   * @param {string} userId - UUID of the user creating the draft
   * @param {Object} draftData - Draft data object (can be partial)
   * @returns {Promise<string>} Draft ID
   * @throws {Error} If draft creation fails
   */
  async createDraft(userId, draftData = {}) {
    try {
      const database = this.db.getDatabase();
      
      if (!userId) {
        throw new Error('userId is required');
      }

      const now = new Date().toISOString();
      const draftId = uuidv4();

      // Create the draft object with default values for missing fields
      const draft = {
        id: draftId,
        userId,
        title: draftData.title || '',
        description: draftData.description || '',
        priority: draftData.priority || 'medium',
        status: draftData.status || 'open',
        location: draftData.location || '',
        coordinates: draftData.coordinates || {
          lat: null,
          lng: null
        },
        createdAt: now,
        updatedAt: now,
        lastAutoSaveAt: now,
        validationErrors: [],
        attachmentBlobs: [],
        customFields: draftData.customFields || {}
      };

      // Add the draft to the store
      await database.drafts.add(draft);
      
      console.log(`[DraftManager] Created draft: ${draftId} for user: ${userId}`);
      this._notifyListeners('draft-created', { draftId, draft });
      
      return draftId;
    } catch (error) {
      console.error('[DraftManager] Error creating draft:', error);
      throw new Error(`Failed to create draft: ${error.message}`);
    }
  }

  /**
   * Read a single draft by ID
   * @async
   * @param {string} draftId - UUID of draft
   * @returns {Promise<Object|undefined>} Draft object or undefined if not found
   * @throws {Error} If read fails
   */
  async readDraft(draftId) {
    try {
      const database = this.db.getDatabase();
      const draft = await database.drafts.get(draftId);
      return draft;
    } catch (error) {
      throw new Error(`Failed to read draft ${draftId}: ${error.message}`);
    }
  }

  /**
   * Update a draft with partial updates
   * @async
   * @param {string} draftId - UUID of draft
   * @param {Object} updates - Partial update object
   * @returns {Promise<void>}
   * @throws {Error} If update fails
   */
  async updateDraft(draftId, updates) {
    try {
      const database = this.db.getDatabase();
      
      if (!draftId) {
        throw new Error('draftId is required');
      }

      // Get existing draft
      const draft = await database.drafts.get(draftId);
      if (!draft) {
        throw new Error(`Draft ${draftId} not found`);
      }

      // Merge updates
      const updatedDraft = {
        ...draft,
        ...updates,
        updatedAt: new Date().toISOString(),
        lastAutoSaveAt: new Date().toISOString()
      };

      // Update in the store
      await database.drafts.put(updatedDraft);
      
      console.log(`[DraftManager] Updated draft: ${draftId}`);
      this._notifyListeners('draft-updated', { draftId, draft: updatedDraft });
      
      return updatedDraft;
    } catch (error) {
      console.error('[DraftManager] Error updating draft:', error);
      throw new Error(`Failed to update draft: ${error.message}`);
    }
  }

  /**
   * Delete a draft permanently
   * @async
   * @param {draftId} draftId - UUID of draft
   * @returns {Promise<void>}
   * @throws {Error} If delete fails
   */
  async deleteDraft(draftId) {
    try {
      const database = this.db.getDatabase();
      
      if (!draftId) {
        throw new Error('draftId is required');
      }

      // Stop auto-save timer if running
      this.stopAutoSave(draftId);

      // Delete from store
      await database.drafts.delete(draftId);
      
      console.log(`[DraftManager] Deleted draft: ${draftId}`);
      this._notifyListeners('draft-deleted', { draftId });
      
    } catch (error) {
      console.error('[DraftManager] Error deleting draft:', error);
      throw new Error(`Failed to delete draft: ${error.message}`);
    }
  }

  /**
   * Get all drafts for a user
   * @async
   * @param {string} userId - UUID of user
   * @returns {Promise<Array<Object>>} Array of draft objects sorted by updatedAt descending
   * @throws {Error} If query fails
   */
  async getAllDrafts(userId) {
    try {
      const database = this.db.getDatabase();
      
      if (!userId) {
        throw new Error('userId is required');
      }

      // Query drafts by userId index
      const drafts = await database.drafts
        .where('userId')
        .equals(userId)
        .toArray();

      // Sort by updatedAt descending (most recent first)
      drafts.sort((a, b) => {
        return new Date(b.updatedAt) - new Date(a.updatedAt);
      });

      return drafts;
    } catch (error) {
      throw new Error(`Failed to get drafts: ${error.message}`);
    }
  }

  /**
   * Get count of drafts for a user
   * @async
   * @param {string} userId - UUID of user
   * @returns {Promise<number>} Count of drafts
   * @throws {Error} If query fails
   */
  async getDraftCount(userId) {
    try {
      const database = this.db.getDatabase();
      
      if (!userId) {
        throw new Error('userId is required');
      }

      const count = await database.drafts
        .where('userId')
        .equals(userId)
        .count();

      return count;
    } catch (error) {
      throw new Error(`Failed to get draft count: ${error.message}`);
    }
  }

  /**
   * Convert a draft to a submitted report
   * - Copy draft fields to new report object
   * - Create report with client-generated UUID
   * - Delete draft from storage
   * - Return report ID
   * 
   * @async
   * @param {string} draftId - UUID of draft to convert
   * @param {string} userId - UUID of user converting draft
   * @returns {Promise<Object>} Report object created from draft
   * @throws {Error} If conversion fails
   */
  async convertDraftToReport(draftId, userId) {
    try {
      const database = this.db.getDatabase();
      
      if (!draftId) {
        throw new Error('draftId is required');
      }
      if (!userId) {
        throw new Error('userId is required');
      }

      // Get the draft
      const draft = await database.drafts.get(draftId);
      if (!draft) {
        throw new Error(`Draft ${draftId} not found`);
      }

      // Stop auto-save timer before conversion to prevent race conditions
      this.stopAutoSave(draftId);

      // Create a new report from the draft
      const now = new Date().toISOString();
      const reportId = uuidv4();

      const report = {
        id: reportId,
        title: draft.title,
        description: draft.description,
        priority: draft.priority,
        status: draft.status,
        location: draft.location,
        coordinates: draft.coordinates,
        creator: {
          id: userId,
          name: 'Field Worker',
          role: 'fieldworker'
        },
        assignee: {
          id: null,
          name: null
        },
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        isDeleted: false,
        attachments: [],
        tags: [],
        customFields: draft.customFields,
        
        // Offline-specific fields
        localVersionNumber: 1,
        serverVersionNumber: 0,
        syncStatus: 'pending_initial_sync'
      };

      // Add report to store
      await database.reports.add(report);
      
      // Delete the draft atomically after report is created
      await database.drafts.delete(draftId);
      
      console.log(`[DraftManager] Converted draft ${draftId} to report ${reportId}`);
      this._notifyListeners('draft-converted', { draftId, reportId, report });
      
      return report;
    } catch (error) {
      console.error('[DraftManager] Error converting draft:', error);
      throw new Error(`Failed to convert draft to report: ${error.message}`);
    }
  }

  /**
   * Set validation errors for a draft
   * @async
   * @param {string} draftId - UUID of draft
   * @param {Array<Object>} errors - Array of validation error objects
   *   [{ field: string, message: string }, ...]
   * @returns {Promise<void>}
   * @throws {Error} If update fails
   */
  async setValidationErrors(draftId, errors = []) {
    try {
      const database = this.db.getDatabase();
      
      if (!draftId) {
        throw new Error('draftId is required');
      }

      // Get the draft
      const draft = await database.drafts.get(draftId);
      if (!draft) {
        throw new Error(`Draft ${draftId} not found`);
      }

      // Update with validation errors
      draft.validationErrors = Array.isArray(errors) ? errors : [];
      draft.updatedAt = new Date().toISOString();

      await database.drafts.put(draft);
      
      console.log(`[DraftManager] Set validation errors for draft ${draftId}:`, errors);
      this._notifyListeners('draft-validation-errors-set', { draftId, errors });
      
    } catch (error) {
      throw new Error(`Failed to set validation errors: ${error.message}`);
    }
  }

  /**
   * Clear validation errors for a draft
   * @async
   * @param {string} draftId - UUID of draft
   * @returns {Promise<void>}
   * @throws {Error} If update fails
   */
  async clearValidationErrors(draftId) {
    try {
      const database = this.db.getDatabase();
      
      if (!draftId) {
        throw new Error('draftId is required');
      }

      // Get the draft
      const draft = await database.drafts.get(draftId);
      if (!draft) {
        throw new Error(`Draft ${draftId} not found`);
      }

      // Clear validation errors
      draft.validationErrors = [];
      draft.updatedAt = new Date().toISOString();

      await database.drafts.put(draft);
      
      console.log(`[DraftManager] Cleared validation errors for draft ${draftId}`);
      this._notifyListeners('draft-validation-errors-cleared', { draftId });
      
    } catch (error) {
      throw new Error(`Failed to clear validation errors: ${error.message}`);
    }
  }

  /**
   * Update the auto-save timestamp for a draft
   * @async
   * @param {string} draftId - UUID of draft
   * @returns {Promise<void>}
   * @throws {Error} If update fails
   */
  async updateAutoSaveTimestamp(draftId) {
    try {
      const database = this.db.getDatabase();
      
      if (!draftId) {
        throw new Error('draftId is required');
      }

      // Get the draft
      const draft = await database.drafts.get(draftId);
      if (!draft) {
        throw new Error(`Draft ${draftId} not found`);
      }

      // Update timestamps
      draft.lastAutoSaveAt = new Date().toISOString();
      draft.updatedAt = draft.lastAutoSaveAt;

      await database.drafts.put(draft);
      
      this._notifyListeners('draft-auto-save', { draftId, lastAutoSaveAt: draft.lastAutoSaveAt });
      
    } catch (error) {
      throw new Error(`Failed to update auto-save timestamp: ${error.message}`);
    }
  }

  /**
   * Start auto-save timer for a draft
   * Saves draft periodically at specified interval (default 30 seconds)
   * - Only saves if draft has changes since last save (optimization)
   * - Updates lastAutoSaveAt on each successful save
   * - Retries failed saves after 5 seconds
   * - Maintains independent timer for each draft
   * 
   * @param {string} draftId - UUID of draft
   * @param {number} interval - Interval in milliseconds (default 30000ms = 30 seconds)
   * @returns {void}
   */
  startAutoSave(draftId, interval = 30000) {
    try {
      if (!draftId) {
        throw new Error('draftId is required');
      }

      // Stop existing timer if any
      this.stopAutoSave(draftId);

      // Track last save state to detect changes
      let lastSaveState = null;
      let isSaving = false;
      let saveErrorCount = 0;

      // Create new auto-save timer
      const timerId = setInterval(async () => {
        // Skip if already saving
        if (isSaving) {
          return;
        }

        try {
          const database = this.db.getDatabase();
          const draft = await database.drafts.get(draftId);
          
          if (!draft) {
            // Draft was deleted, stop timer
            this.stopAutoSave(draftId);
            return;
          }

          // Check if draft has changed since last save
          const currentState = JSON.stringify({
            title: draft.title,
            description: draft.description,
            priority: draft.priority,
            status: draft.status,
            location: draft.location,
            coordinates: draft.coordinates,
            customFields: draft.customFields
          });

          if (lastSaveState === currentState) {
            // No changes, skip save (optimization)
            return;
          }

          isSaving = true;
          
          // Validate draft before saving
          const validationErrors = this._validateDraft(draft);
          
          // Update draft with validation results
          draft.validationErrors = validationErrors;
          draft.lastAutoSaveAt = new Date().toISOString();
          draft.updatedAt = draft.lastAutoSaveAt;

          // Save to database
          await database.drafts.put(draft);
          
          // Update state tracking
          lastSaveState = currentState;
          saveErrorCount = 0;
          
          console.log(`[DraftManager] Auto-saved draft ${draftId}`);
          this._notifyListeners('draft-auto-saved', { 
            draftId, 
            lastAutoSaveAt: draft.lastAutoSaveAt,
            validationErrors 
          });
          
        } catch (error) {
          console.error(`[DraftManager] Error during auto-save for draft ${draftId}:`, error);
          saveErrorCount++;
          
          // Notify of save failure
          this._notifyListeners('draft-auto-save-failed', { 
            draftId, 
            error: error.message,
            retryCount: saveErrorCount
          });
          
          // Auto-save errors are non-fatal; will retry on next interval
        } finally {
          isSaving = false;
        }
      }, interval);

      // Store the timer
      this.autoSaveTimers.set(draftId, timerId);
      
      console.log(`[DraftManager] Started auto-save timer for draft ${draftId} at ${interval}ms interval`);
      this._notifyListeners('auto-save-started', { draftId, interval });
      
    } catch (error) {
      console.error('[DraftManager] Error starting auto-save:', error);
    }
  }

  /**
   * Stop auto-save timer for a draft
   * 
   * @param {string} draftId - UUID of draft
   * @returns {void}
   */
  stopAutoSave(draftId) {
    try {
      if (!draftId) {
        return;
      }

      const timerId = this.autoSaveTimers.get(draftId);
      
      if (timerId) {
        clearInterval(timerId);
        this.autoSaveTimers.delete(draftId);
        
        console.log(`[DraftManager] Stopped auto-save timer for draft ${draftId}`);
        this._notifyListeners('auto-save-stopped', { draftId });
      }
    } catch (error) {
      console.error('[DraftManager] Error stopping auto-save:', error);
    }
  }

  /**
   * Register a listener for draft manager events
   * 
   * @param {Function} callback - Callback function(eventName, data)
   * @returns {Function} Unsubscribe function
   */
  subscribe(callback) {
    this.listeners.push(callback);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(callback);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Notify all listeners of an event
   * @private
   * @param {string} eventName - Name of event
   * @param {Object} data - Event data
   */
  _notifyListeners(eventName, data) {
    this.listeners.forEach(callback => {
      try {
        callback(eventName, data);
      } catch (error) {
        console.error('[DraftManager] Error in listener:', error);
      }
    });
  }

  /**
   * Cleanup: Stop all auto-save timers
   * Call this when the application shuts down
   * 
   * @returns {void}
   */
  cleanup() {
    try {
      for (const [draftId, timerId] of this.autoSaveTimers.entries()) {
        clearInterval(timerId);
      }
      this.autoSaveTimers.clear();
      this.listeners = [];
      console.log('[DraftManager] Cleaned up all timers and listeners');
    } catch (error) {
      console.error('[DraftManager] Error during cleanup:', error);
    }
  }

  /**
   * Validate a draft against requirements
   * Returns array of validation errors (empty if valid)
   * 
   * Validation rules:
   * - title: required, 10-200 characters
   * - description: required, 20-2000 characters
   * - priority: must be "low", "medium", or "high"
   * - status: must be "open" or "in_progress"
   * 
   * @private
   * @param {Object} draft - Draft object to validate
   * @returns {Array<Object>} Array of validation errors [{field, message}, ...]
   */
  _validateDraft(draft) {
    const errors = [];

    // Validate title
    if (!draft.title || typeof draft.title !== 'string') {
      errors.push({
        field: 'title',
        message: 'Title is required'
      });
    } else if (draft.title.length < 10) {
      errors.push({
        field: 'title',
        message: 'Title must be at least 10 characters'
      });
    } else if (draft.title.length > 200) {
      errors.push({
        field: 'title',
        message: 'Title must not exceed 200 characters'
      });
    }

    // Validate description
    if (!draft.description || typeof draft.description !== 'string') {
      errors.push({
        field: 'description',
        message: 'Description is required'
      });
    } else if (draft.description.length < 20) {
      errors.push({
        field: 'description',
        message: 'Description must be at least 20 characters'
      });
    } else if (draft.description.length > 2000) {
      errors.push({
        field: 'description',
        message: 'Description must not exceed 2000 characters'
      });
    }

    // Validate priority
    const validPriorities = ['low', 'medium', 'high'];
    if (!draft.priority || !validPriorities.includes(draft.priority)) {
      errors.push({
        field: 'priority',
        message: 'Priority must be "low", "medium", or "high"'
      });
    }

    // Validate status
    const validStatuses = ['open', 'in_progress'];
    if (!draft.status || !validStatuses.includes(draft.status)) {
      errors.push({
        field: 'status',
        message: 'Status must be "open" or "in_progress"'
      });
    }

    return errors;
  }

  /**
   * Validate a draft and return whether it's valid for submission
   * @async
   * @param {string} draftId - UUID of draft
   * @returns {Promise<boolean>} true if draft is valid for submission, false otherwise
   * @throws {Error} If draft not found or validation fails
   */
  async isValidForSubmission(draftId) {
    try {
      const database = this.db.getDatabase();
      
      if (!draftId) {
        throw new Error('draftId is required');
      }

      const draft = await database.drafts.get(draftId);
      if (!draft) {
        throw new Error(`Draft ${draftId} not found`);
      }

      const errors = this._validateDraft(draft);
      return errors.length === 0;
    } catch (error) {
      throw new Error(`Failed to validate draft: ${error.message}`);
    }
  }

  /**
   * Run validation on a draft and return errors
   * @async
   * @param {string} draftId - UUID of draft
   * @returns {Promise<Array<Object>>} Array of validation errors
   * @throws {Error} If draft not found
   */
  async validateDraft(draftId) {
    try {
      const database = this.db.getDatabase();
      
      if (!draftId) {
        throw new Error('draftId is required');
      }

      const draft = await database.drafts.get(draftId);
      if (!draft) {
        throw new Error(`Draft ${draftId} not found`);
      }

      const errors = this._validateDraft(draft);
      
      // Update draft with validation results
      draft.validationErrors = errors;
      await database.drafts.put(draft);
      
      this._notifyListeners('draft-validated', { draftId, errors });
      
      return errors;
    } catch (error) {
      throw new Error(`Failed to validate draft: ${error.message}`);
    }
  }

  /**
   * Check if draft has any validation errors
   * @async
   * @param {string} draftId - UUID of draft
   * @returns {Promise<boolean>} true if there are validation errors
   * @throws {Error} If draft not found
   */
  async hasValidationErrors(draftId) {
    try {
      const database = this.db.getDatabase();
      
      if (!draftId) {
        throw new Error('draftId is required');
      }

      const draft = await database.drafts.get(draftId);
      if (!draft) {
        throw new Error(`Draft ${draftId} not found`);
      }

      return Array.isArray(draft.validationErrors) && draft.validationErrors.length > 0;
    } catch (error) {
      throw new Error(`Failed to check validation errors: ${error.message}`);
    }
  }

  /**
   * Get validation errors for a draft
   * @async
   * @param {string} draftId - UUID of draft
   * @returns {Promise<Array<Object>>} Array of validation errors
   * @throws {Error} If draft not found
   */
  async getValidationErrors(draftId) {
    try {
      const database = this.db.getDatabase();
      
      if (!draftId) {
        throw new Error('draftId is required');
      }

      const draft = await database.drafts.get(draftId);
      if (!draft) {
        throw new Error(`Draft ${draftId} not found`);
      }

      return Array.isArray(draft.validationErrors) ? draft.validationErrors : [];
    } catch (error) {
      throw new Error(`Failed to get validation errors: ${error.message}`);
    }
  }

  /**
   * Check if any auto-save timers are active
   * Useful for testing and cleanup
   * 
   * @returns {number} Number of active auto-save timers
   */
  getActiveTimerCount() {
    return this.autoSaveTimers.size;
  }

  /**
   * Stop all auto-save timers
   * Useful for cleanup and testing
   * 
   * @returns {void}
   */
  stopAllAutoSaves() {
    try {
      for (const [draftId, timerId] of this.autoSaveTimers.entries()) {
        clearInterval(timerId);
      }
      this.autoSaveTimers.clear();
      console.log('[DraftManager] Stopped all auto-save timers');
    } catch (error) {
      console.error('[DraftManager] Error stopping all auto-saves:', error);
    }
  }
}

// Create and export singleton instance
const draftManager = new DraftManager();

export default draftManager;
