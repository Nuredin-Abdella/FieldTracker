const express = require("express");
const { validate } = require("../middleware/validationMiddleware");
const { authenticate } = require("../middleware/authMiddleware");
const { authValidators } = require("../validators");
const AuthController = require("../controllers/AuthController");

const router = express.Router();

router.post("/register", validate(authValidators.register), AuthController.register);
router.post("/login", validate(authValidators.login), AuthController.login);
router.get("/profile", authenticate, AuthController.getProfile);

module.exports = router;
