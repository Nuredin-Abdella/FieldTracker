const express = require("express");
const { authenticate } = require("../middleware/authMiddleware");

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// POST sync endpoint - placeholder for now
router.post("/", (req, res) => {
  res.status(201).json({
    success: true,
    data: {
      syncId: "sync-" + Date.now(),
      successCount: req.body.operations?.length || 0,
      conflictCount: 0,
      failureCount: 0
    },
    message: "Sync completed"
  });
});

module.exports = router;
