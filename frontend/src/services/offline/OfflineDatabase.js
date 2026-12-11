import Dexie from 'dexie';

/**
 * OfflineDatabase - Singleton instance for managing IndexedDB with Dexie.js
 * 
 * Manages four object stores:
 * - reports: Complete report objects with indexes for efficient querying
 * - drafts: Partial report objects being edited locally
 * - operations: Queued operations (create/update/delete) pending synchronization
 * - metadata: Sync metadata tracking version numbers and sync state
 * 
 * @class
 */
class OfflineDatabase {
  constructor() {
    this.db = null;
    this.initialized = false;
    this.error = null;
  }

  /**
   * Initialize the Dexie database with schema definition
   * Creates all object stores and indexes if they don't exist
   * 
   * @async
   * @returns {Promise<void>}
   * @throws {Error} If IndexedDB is not available or initialization fails
   */
  async initialize() {
    try {
      // Create database instance
      this.db = new Dexie('FieldTracks');

      // Define schema with version and object stores
      this.db.version(1).stores({
        // Reports store: indexed by id (key), createdAt, userId, status, syncStatus
        reports: 'id, createdAt, userId, status, syncStatus',
        
        // Drafts store: indexed by id (key), createdAt, userId
        drafts: 'id, createdAt, userId',
        
        // Operations store: indexed by id (key), createdAt, reportId, operationType, status
        operations: 'id, createdAt, reportId, operationType, status',
        
        // Metadata store: indexed by reportId (key), syncStatus
        metadata: 'reportId, syncStatus'
      });

      // Open the database to verify it works
      await this.db.open();

      this.initialized = true;
      this.error = null;

      console.log('[OfflineDatabase] Successfully initialized FieldTracks database');
    } catch (err) {
      this.error = err;
      this.initialized = false;
      
      const errorMessage = `[OfflineDatabase] Initialization failed: ${err.message}`;
      console.error(errorMessage);
      
      throw new Error(errorMessage);
    }
  }

  /**
   * Check if IndexedDB is available and the database is initialized
   * 
   * @async
   * @returns {Promise<boolean>} True if IndexedDB is accessible and ready, false otherwise
   */
  async isAvailable() {
    try {
      // Check if the browser supports IndexedDB
      if (!('indexedDB' in window)) {
        console.warn('[OfflineDatabase] IndexedDB not available in this browser');
        return false;
      }

      // Check if database is initialized
      if (!this.initialized || !this.db) {
        // Attempt to reinitialize if not already done
        if (!this.initialized) {
          await this.initialize();
        }
        return this.initialized;
      }

      // Try to access the database to verify it's truly available
      // This catches cases where IndexedDB might be disabled or quota exceeded
      const count = await this.db.reports.count();
      return true;
    } catch (err) {
      console.error('[OfflineDatabase] IndexedDB availability check failed:', err.message);
      return false;
    }
  }

  /**
   * Get the Dexie database instance
   * Note: Ensure initialize() has been called before accessing the database
   * 
   * @returns {Dexie} The Dexie database instance
   */
  getDatabase() {
    if (!this.db) {
      throw new Error('[OfflineDatabase] Database not initialized. Call initialize() first.');
    }
    return this.db;
  }

  /**
   * Get all object stores from the database
   * Provides access to: reports, drafts, operations, metadata
   * 
   * @returns {Object} Object with references to all stores
   */
  getStores() {
    if (!this.db) {
      throw new Error('[OfflineDatabase] Database not initialized. Call initialize() first.');
    }
    return {
      reports: this.db.reports,
      drafts: this.db.drafts,
      operations: this.db.operations,
      metadata: this.db.metadata
    };
  }

  /**
   * Reset database (for testing purposes only)
   * Deletes all data and reinitializes the database
   * 
   * @async
   * @returns {Promise<void>}
   */
  async reset() {
    try {
      if (this.db) {
        await this.db.delete();
        this.db = null;
        this.initialized = false;
      }
      await this.initialize();
      console.log('[OfflineDatabase] Database reset successfully');
    } catch (err) {
      console.error('[OfflineDatabase] Error during reset:', err.message);
      throw err;
    }
  }
}

// Export a singleton instance
const offlineDatabase = new OfflineDatabase();

export default offlineDatabase;
export { OfflineDatabase };
