const express = require("express");
const { validate } = require("../middleware/validationMiddleware");
const { authenticate } = require("../middleware/authMiddleware");
const { reportValidators } = require("../validators");
const ReportController = require("../controllers/ReportController");

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Create report
router.post("/", validate(reportValidators.create), ReportController.createReport);

// List reports
router.get("/", ReportController.listReports);

// Global activity feed (must come before /:id)
router.get("/activity/all", ReportController.getAllActivity);

// Get single report
router.get("/:id", ReportController.getReport);

// Update report
router.put("/:id", validate(reportValidators.update), ReportController.updateReport);

// Change status
router.put("/:id/status", validate(reportValidators.updateStatus), ReportController.changeStatus);

// Delete report
router.delete("/:id", ReportController.deleteReport);

// Restore report
router.post("/:id/restore", ReportController.restoreReport);

// Get activity log
router.get("/:id/activity", ReportController.getActivityLog);

module.exports = router;
