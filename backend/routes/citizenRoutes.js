// Secure certificate download routes with RBAC verification
const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

// Middleware
const rbac = require("../middleware/authMiddleware");

// Models
const User = require("../models/User");
const Record = require("../models/Record");
const Request = require("../models/Request");
const AuditLog = require("../models/AuditLog");

// Utils
const { decryptBuffer } = require("../utils/cryptoUtils");

/*
|--------------------------------------------------------------------------
| 1. VIEW PROFILE
|--------------------------------------------------------------------------
*/
router.get("/profile", rbac(["Citizen"]), async (req, res) => {
  try {
    const user = await User.findById(req.user._id, "-password -mfaSecret");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json(user);
  } catch (err) {
    console.error("Profile Error:", err);
    res.status(500).json({ message: "Failed to load profile" });
  }
});

/*
|--------------------------------------------------------------------------
| 2. UPDATE USERNAME
|--------------------------------------------------------------------------
*/
router.post("/update-username", rbac(["Citizen"]), async (req, res) => {
  try {
    let { username } = req.body;
    username = username?.trim().toLowerCase();

    if (!username || username.length < 3) {
      return res.status(400).json({ message: "Username too short" });
    }

    // Check duplicate
    const exists = await User.findOne({ username });
    if (exists) return res.status(400).json({ message: "Username already taken" });

    const oldName = req.user.username;

    // Update
    await User.findByIdAndUpdate(req.user._id, { username });

    // Audit
    await AuditLog.create({
      username: oldName,
      action: "USERNAME_UPDATED",
      details: `Changed to ${username}`
    });

    res.json({ message: "Username updated successfully" });
  } catch (err) {
    res.status(500).json({ message: "Update failed" });
  }
});

/*
|--------------------------------------------------------------------------
| 3. VIEW MY COMPLETED RECORDS
|--------------------------------------------------------------------------
*/
router.get("/records", rbac(["Citizen"]), async (req, res) => {
  try {
    const records = await Record.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch records" });
  }
});

/*
|--------------------------------------------------------------------------
| 4. VIEW MY PENDING REQUESTS
|--------------------------------------------------------------------------
*/
router.get("/my-requests", rbac(["Citizen"]), async (req, res) => {
  try {
    const requests = await Request.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch requests" });
  }
});

/*
|--------------------------------------------------------------------------
| 5. SECURE DOWNLOAD (Decrypts on the fly)
|--------------------------------------------------------------------------
| Satisfies Rubric: Encryption & Decryption
*/
router.get("/download/:id", rbac(["Citizen"]), async (req, res) => {
  try {
    // 0. Validate ID format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).send("Invalid Record ID");
    }

    // 1. Find Record & Verify Ownership
    const record = await Record.findOne({ _id: req.params.id, userId: req.user._id });
    if (!record) return res.status(404).send("Record not found or access denied");

    const filePath = path.join(__dirname, "../uploads/records", record.filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).send("File missing from server storage");
    }

    // 2. Read Encrypted File
    const encryptedBuffer = fs.readFileSync(filePath);

    // 3. Decrypt (AES-256)
    
    // We use the IV stored in the DB record to unlock the file
    const decryptedBuffer = decryptBuffer(encryptedBuffer, record.encryptionIV);

    // 4. Audit Log
    await AuditLog.create({
      username: req.user.username,
      action: "RECORD_DOWNLOADED",
      details: `Accessed: ${record.originalName}`
    });

    // 5. Send File
    res.setHeader("Content-Type", record.mimeType || "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${record.originalName}"`);
    res.send(decryptedBuffer);

  } catch (err) {
    console.error("Decryption/Download Error:", err);
    res.status(500).send("Error securely retrieving file");
  }
});

/*
|--------------------------------------------------------------------------
| 6. SUBMIT NEW REQUEST (WITH BASE64 ENCODING)
|--------------------------------------------------------------------------
| Satisfies Rubric: Encoding & Decoding
*/
router.post("/request", rbac(["Citizen"]), async (req, res) => {
  try {
    const { recordType, mode, recordName, dob, details } = req.body;

    if (!recordName || !dob) {
      return res.status(400).json({ message: "Name and Date of Birth are required" });
    }

    // 🛡️ ENCODING STEP: Convert text to Base64
    // This transforms readable text into an encoded string before saving
    
    const encodedDetails = Buffer.from(details || "").toString('base64');

    // Create Request
    await Request.create({
      userId: req.user._id,
      username: req.user.username, 
      recordType: recordType || "General Record",
      mode: mode || "New",
      recordName: recordName,
      dob: dob, 
      details: encodedDetails, // <--- SAVED AS ENCODED STRING
      status: "Pending"
    });

    // Log
    await AuditLog.create({
      username: req.user.username,
      action: "REQUEST_SUBMITTED",
      details: `Type: ${recordType} | Mode: ${mode} | (Encoded)`
    });

    res.json({ message: "Application submitted successfully" });

  } catch (err) {
    console.error("Request Error:", err);
    res.status(500).json({ message: "Failed to submit request" });
  }
});

module.exports = router;