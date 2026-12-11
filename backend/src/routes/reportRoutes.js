const express = require("express");
const { validate } = require("../middleware/validationMiddleware");
const { authenticate, authorize } = require("../middleware/authMiddleware");
const { reportValidators } = require("../validators");
const ReportController = require("../controllers/ReportController");

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Create report
router.post("/", validate(reportValidators.create), ReportController.createReport);

// List reports
router.get("/", ReportController.listReports);

// Get single report
router.get("/:id", ReportController.getReport);

// Update report
router.put("/:id", validate(reportValidators.update), ReportController.updateReport);

// Change status
router.put("/:id/status", ReportController.changeStatus);

// Delete report
router.delete("/:id", ReportController.deleteReport);

// Restore report
router.post("/:id/restore", ReportController.restoreReport);

// Get activity log
router.get("/:id/activity", ReportController.getActivityLog);

module.exports = router;
