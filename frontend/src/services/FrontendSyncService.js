/**
 * Frontend Sync Service
 * Handles sync operations from the frontend
 */

import api from './api';

class FrontendSyncService {
  static async syncOperations(operations, userId) {
    try {
      const response = await api.post('/sync', { operations });
      return response.data;
    } catch (error) {
      console.error('[FrontendSyncService] Sync failed:', error);
      return {
        success: false,
        error: error.message,
        data: null
      };
    }
  }

  static async getTestSyncStatus() {
    try {
      const response = await api.get('/sync/status');
      return response.data;
    } catch (error) {
      console.error('[FrontendSyncService] Error getting sync status:', error);
      return null;
    }
  }

  static async handleSyncResult(result, updateUI) {
    if (result.success) {
      const { successCount, conflictCount, failureCount } = result.data;
      updateUI({
        type: 'sync-complete',
        success: successCount,
        conflicts: conflictCount,
        failures: failureCount
      });
      return true;
    } else {
      updateUI({
        type: 'sync-failed',
        error: result.error
      });
      return false;
    }
  }
}

export default FrontendSyncService;
