const express = require("express");
const router = express.Router();

const authController = require("../controller/auth.controller");
const {
    loginLimiter,
    adminLoginLimiter,
    registerLimiter,
} = require("../../../middleware/rateLimit.middleware");

// Customer registration
router.post("/register", registerLimiter, authController.register);

// Customer login
router.post("/login", loginLimiter, authController.login);

// Admin login
router.post("/admin/login", adminLoginLimiter, authController.adminLogin);

module.exports = router;
