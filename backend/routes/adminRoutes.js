const express = require("express");
const router = express.Router();
router.get("/users", (req, res) => res.json([]));
router.put("/users/:id/role", (req, res) => res.json({ message: "Role updated" }));
module.exports = router;