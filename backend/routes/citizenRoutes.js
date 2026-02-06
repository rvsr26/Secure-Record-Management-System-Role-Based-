const express = require("express");
const router = express.Router();
router.post("/request", (req, res) => res.json({ message: "Requested" }));
module.exports = router;