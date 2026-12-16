const express = require("express");
const { authenticate, requireAdmin } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/validationMiddleware");
const { adminValidators } = require("../validators");
const AdminController = require("../controllers/AdminController");

const router = express.Router();

// All admin routes require authenticated Administrator role
router.use(authenticate, requireAdmin);

// Dashboard overview endpoints
router.get("/dashboard/stats", AdminController.getDashboardStats);
router.get("/dashboard/recent-users", AdminController.getRecentUsers);
router.get("/dashboard/recent-activity", AdminController.getRecentActivity);

// User management endpoints
router.get("/users", AdminController.listUsers);
router.get("/users/:id", AdminController.getUserDetails);
router.post("/users", validate(adminValidators.createUser), AdminController.createUser);
router.patch("/users/:id", validate(adminValidators.updateUser), AdminController.updateUser);
router.patch(
  "/users/:id/status",
  validate(adminValidators.updateUserStatus),
  AdminController.updateUserStatus
);
router.post(
  "/users/:id/reset-password",
  validate(adminValidators.resetPassword),
  AdminController.resetUserPassword
);
router.delete(
  "/users/:id",
  validate(adminValidators.deleteUser),
  AdminController.deleteUser
);

// Registration approval endpoints
router.get("/registrations", AdminController.listRegistrations);
router.patch("/registrations/:id/approve", AdminController.approveRegistration);
router.patch(
  "/registrations/:id/reject",
  validate(adminValidators.rejectRegistration),
  AdminController.rejectRegistration
);

// Monitoring & system settings endpoints
router.get("/reports", AdminController.listReports);
router.get("/activity", AdminController.listActivity);
router.get("/sync", AdminController.getSyncMonitoring);
router.get("/settings", AdminController.getSettings);
router.patch("/settings", validate(adminValidators.updateSettings), AdminController.updateSettings);

module.exports = router;
