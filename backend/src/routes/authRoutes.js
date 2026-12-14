const express = require("express");
const { validate } = require("../middleware/validationMiddleware");
const { authenticate, authorize } = require("../middleware/authMiddleware");
const { authValidators } = require("../validators");
const AuthController = require("../controllers/AuthController");

const router = express.Router();

router.post("/register", validate(authValidators.register), AuthController.register);
router.post("/login", validate(authValidators.login), AuthController.login);
router.post("/refresh", validate(authValidators.refreshToken), AuthController.refreshToken);
router.post("/logout", authenticate, AuthController.logout);
router.get("/me", authenticate, AuthController.getProfile);
router.get("/profile", authenticate, AuthController.getProfile);
router.post(
  "/change-password",
  authenticate,
  validate(authValidators.changePassword),
  AuthController.changePassword
);
router.get("/users", authenticate, authorize("coordinator", "admin"), AuthController.listUsers);

module.exports = router;
