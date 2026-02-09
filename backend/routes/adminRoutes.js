// Added administrative audit logging logic in admin routes
const express = require("express");
const router = express.Router();
const fs = require("fs"); 
const path = require("path");
const speakeasy = require("speakeasy");
const qrcode = require("qrcode");

// Models
const User = require("../models/User");
const Record = require("../models/Record");
const AuditLog = require("../models/AuditLog");

// Middleware & Utils
const rbac = require("../middleware/authMiddleware"); 
const { sendMFAEmail } = require("../utils/emailService"); // 📧 Ensure this file exists

/*
|--------------------------------------------------------------------------
| GET ALL USERS
|--------------------------------------------------------------------------
*/
router.get("/users", rbac(["Admin"]), async (req, res) => {
  try {
    const users = await User.find()
      .select("-password -mfaSecret -__v") 
      .sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.error("ADMIN USERS ERROR:", err);
    res.status(500).json({ message: "Failed to fetch users" });
  }
});

/*
|--------------------------------------------------------------------------
| GET ALL RECORDS (With User Details)
|--------------------------------------------------------------------------
*/
router.get("/records", rbac(["Admin"]), async (req, res) => {
  try {
    const records = await Record.find()
      .populate("userId", "username email") 
      .sort({ createdAt: -1 });
      
    res.json(records);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch records" });
  }
});

/*
|--------------------------------------------------------------------------
| ENABLE / DISABLE USER
|--------------------------------------------------------------------------
*/
router.post("/toggle-user", rbac(["Admin"]), async (req, res) => {
  try {
    const { username, disabled } = req.body;

    if (username === req.user.username) {
      return res.status(400).json({ message: "You cannot disable your own account" });
    }

    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ message: "User not found" });

    user.disabled = disabled;
    
    // If disabling, reset counters
    if (disabled) {
        user.failedLoginAttempts = 0;
    }
    
    await user.save();

    await AuditLog.create({
      username: req.user.username,
      action: disabled ? "USER_DISABLED" : "USER_ENABLED",
      details: `Target user: ${username}`
    });

    res.json({ message: `User ${disabled ? 'disabled' : 'enabled'} successfully` });
  } catch (err) {
    console.error("TOGGLE USER ERROR:", err);
    res.status(500).json({ message: "Operation failed" });
  }
});

/*
|--------------------------------------------------------------------------
| DELETE USER (SECURE FILE CLEANUP)
|--------------------------------------------------------------------------
*/
router.post("/delete-user", rbac(["Admin"]), async (req, res) => {
  try {
    const { username } = req.body;

    if (username === req.user.username) {
      return res.status(400).json({ message: "You cannot delete your own account" });
    }

    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ message: "User not found" });

    // 1. Find all records owned by this user
    const userRecords = await Record.find({ userId: user._id });

    // 2. Delete actual ENCRYPTED files from the disk
    // 🛠️ FIX: We use 'filename' now, not 'filePath'
    const uploadDir = path.join(process.cwd(), "uploads", "records");
    
    userRecords.forEach((record) => {
      if (record.filename) {
        const fullPath = path.join(uploadDir, record.filename);
        if (fs.existsSync(fullPath)) {
          try {
            fs.unlinkSync(fullPath); // Delete .enc file
          } catch (e) {
            console.error(`Failed to delete file: ${fullPath}`, e);
          }
        }
      }
    });

    // 3. Delete Database Entries
    await Record.deleteMany({ userId: user._id });
    await User.deleteOne({ _id: user._id });

    await AuditLog.create({
      username: req.user.username,
      action: "USER_DELETED",
      details: `Deleted user: ${username} and ${userRecords.length} records`
    });

    res.json({ message: "User and associated files deleted successfully" });
  } catch (err) {
    console.error("DELETE USER ERROR:", err);
    res.status(500).json({ message: "Delete failed" });
  }
});

/*
|--------------------------------------------------------------------------
| ASSIGN ROLE
|--------------------------------------------------------------------------
*/
router.post("/assign-role", rbac(["Admin"]), async (req, res) => {
  try {
    const { username, role } = req.body;

    if (!["Citizen", "Registrar", "Admin"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ message: "User not found" });

    const oldRole = user.role;
    user.role = role;
    await user.save();

    await AuditLog.create({
      username: req.user.username,
      action: "ROLE_UPDATED",
      details: `User: ${username} | ${oldRole} -> ${role}`
    });

    res.json({ message: "Role updated successfully" });
  } catch (err) {
    console.error("ROLE UPDATE ERROR:", err);
    res.status(500).json({ message: "Role update failed" });
  }
});

/*
|--------------------------------------------------------------------------
| AUDIT LOGS
|--------------------------------------------------------------------------
*/
router.get("/audit", rbac(["Admin"]), async (req, res) => {
  try {
    const filter = req.query.user ? { username: req.query.user } : {};

    const logs = await AuditLog.find(filter)
      .sort({ createdAt: -1 }) 
      .limit(500);

    res.json(logs);
  } catch (err) {
    console.error("AUDIT LOG ERROR:", err);
    res.status(500).json({ message: "Failed to load audit logs" });
  }
});

/*
|--------------------------------------------------------------------------
| RESET MFA (EMAIL NEW SECRET)
|--------------------------------------------------------------------------
| Generates new secret -> Creates QR -> Emails User
*/
router.post("/reset-mfa", rbac(["Admin"]), async (req, res) => {
  try {
    const { username } = req.body;
    
    // 1. Find User
    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ message: "User not found" });

    // ⚠️ Requirement Check: Does user have an email?
    if (!user.email) {
      return res.status(400).json({ 
        message: "Cannot email QR Code: User profile has no email address." 
      });
    }

    // 2. Generate NEW Secret
    const secret = speakeasy.generateSecret({ name: `SecureLab (${username})` });

    // 3. Generate QR Code Image
    const qrCodeDataUrl = await qrcode.toDataURL(secret.otpauth_url);

    // 4. Send Email
    // We import this function from utils/emailService.js
    await sendMFAEmail(user.email, user.username, qrCodeDataUrl, secret.base32);

    // 5. Update Database
    // We enable MFA immediately so they can scan and login
    user.mfaSecret = secret.base32;
    user.mfaEnabled = true; 
    await user.save();

    await AuditLog.create({
      username: req.user.username,
      action: "MFA_RESET_EMAILED",
      details: `Sent new MFA credentials to ${user.email}`
    });

    res.json({ message: `MFA Reset & Credentials sent to ${user.email}` });

  } catch (err) {
    console.error("MFA RESET ERROR:", err);
    res.status(500).json({ message: "MFA reset failed: " + err.message });
  }
});

module.exports = router;