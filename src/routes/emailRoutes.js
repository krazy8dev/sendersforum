const express = require("express");
const router = express.Router();
const emailController = require("../controllers/emailController");

// POST /api/email/send-bulk
router.post("/send-bulk", emailController.sendBulk);

module.exports = router;
