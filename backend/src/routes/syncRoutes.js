const express = require("express");
const { authenticate } = require("../middleware/authMiddleware");
const SyncService = require("../services/SyncService");

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * POST /api/sync
 * Process a batch of operations from a client for synchronization
 * 
 * Request body:
 * {
 *   operations: [
 *     {
 *       id: uuid,
 *       reportId: uuid,
 *       operationType: "create|update|delete",
 *       reportData: {...},
 *       localVersionNumber: number,
 *       serverVersionNumber: number,
 *       idempotencyKey: string
 *     }
 *   ]
 * }
 * 
 * Response:
 * {
 *   success: boolean,
 *   data: {
 *     syncId: uuid,
 *     processedCount: number,
 *     successCount: number,
 *     conflictCount: number,
 *     failureCount: number,
 *     results: [
 *       {
 *         operationId: uuid,
 *         status: "success|conflict|failure",
 *         reportId: uuid,
 *         serverVersion: number,
 *         conflict: {...},
 *         error: string
 *       }
 *     ]
 *   }
 * }
 */
router.post("/", async (req, res) => {
  try {
    const { operations } = req.body;
    const userId = req.user.id;

    // Validate request
    if (!Array.isArray(operations)) {
      return res.status(400).json({
        success: false,
        error: "Operations must be an array"
      });
    }

    if (operations.length > 1000) {
      return res.status(400).json({
        success: false,
        error: "Cannot sync more than 1000 operations at once"
      });
    }

    // Process operations
    const result = await SyncService.processOperations(operations, userId);

    res.status(200).json(result);
  } catch (error) {
    console.error("[SyncRoutes] Error processing sync:", error);
    res.status(500).json({
      success: false,
      error: "Failed to process sync",
      details: error.message
    });
  }
});

/**
 * GET /api/sync/status
 * Get current sync status and pending operations count
 */
router.get("/status", async (req, res) => {
  try {
    const userId = req.user.id;

    res.status(200).json({
      success: true,
      data: {
        isOnline: true,
        lastSyncTime: new Date(),
        pendingOperations: 0
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to get sync status"
    });
  }
});

module.exports = router;
