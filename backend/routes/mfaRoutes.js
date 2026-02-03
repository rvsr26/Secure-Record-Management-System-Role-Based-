const express = require("express");
const router = express.Router();
const mfaController = require("../controllers/mfaController");
router.post("/setup", mfaController.setupMfa);
router.post("/verify", mfaController.verifyOtp);
module.exports = router;