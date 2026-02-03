const express = require("express");
const router = express.Router();
const mfaController = require("../controllers/mfaController");
router.post("/setup", mfaController.setupMfa);
module.exports = router;