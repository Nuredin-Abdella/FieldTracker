const express = require("express");
const { authenticate } = require("../middleware/authMiddleware");
const SyncService = require("../services/SyncService");

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * POST /api/v1/sync
 * Process a batch of operations from a client for synchronization
 */
router.post("/", async (req, res) => {
  try {
    const { operations, deviceId } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    if (!Array.isArray(operations)) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Operations must be an array"
        }
      });
    }

    if (operations.length > 1000) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Cannot sync more than 1000 operations at once"
        }
      });
    }

    const result = await SyncService.processOperations(
      operations,
      userId,
      userRole,
      deviceId || "web"
    );

    res.status(200).json(result);
  } catch (error) {
    console.error("[SyncRoutes] Error processing sync:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: "Failed to process sync"
      }
    });
  }
});

/**
 * POST /api/v1/sync/resolve
 * Resolve a sync conflict explicitly
 */
router.post("/resolve", async (req, res, next) => {
  try {
    const { reportId, strategy, clientData } = req.body;
    if (!reportId || !strategy) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "reportId and strategy are required"
        }
      });
    }

    const resolved = await SyncService.resolveConflict(
      reportId,
      strategy,
      clientData,
      req.user.id,
      req.user.role
    );

    res.status(200).json({
      success: true,
      data: resolved,
      message: "Conflict resolved"
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/v1/sync/status
 * Get current sync status
 */
router.get("/status", async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      data: {
        isOnline: true,
        lastSyncTime: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error("[SyncRoutes] Error getting sync status:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: "Failed to get sync status"
      }
    });
  }
});

module.exports = router;
