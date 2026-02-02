const express = require("express");
const router = express.Router();
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const authController = require("../controllers/authController");
router.post("/signup", async (req, res) => {
  const { username, password, email } = req.body;
  const hash = await bcrypt.hash(password, 10);
  const user = new User({ username, password: hash, email });
  await user.save();
  res.json({ message: "User registered" });
});
router.post("/login", authController.login);
module.exports = router;