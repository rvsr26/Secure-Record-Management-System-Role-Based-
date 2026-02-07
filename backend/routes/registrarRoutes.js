const express = require("express");
const router = express.Router();
router.get("/pending", (req, res) => res.json([]));
router.post("/approve", (req, res) => res.json({ message: "Approved" }));
router.post("/reject", (req, res) => res.json({ message: "Rejected" }));
module.exports = router;