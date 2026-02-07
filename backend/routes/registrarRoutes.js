const express = require("express");
const router = express.Router();
router.get("/pending", (req, res) => res.json([]));
module.exports = router;