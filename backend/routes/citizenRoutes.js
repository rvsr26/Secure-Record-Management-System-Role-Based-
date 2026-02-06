const express = require("express");
const router = express.Router();
router.post("/request", (req, res) => res.json({ message: "Requested" }));
router.get("/requests", (req, res) => res.json([]));
module.exports = router;