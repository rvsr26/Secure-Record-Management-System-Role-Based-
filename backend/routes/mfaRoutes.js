const express = require("express");
const router = express.Router();
const speakeasy = require("speakeasy");
const qrcode = require("qrcode");
const User = require("../models/User");

/*
|--------------------------------------------------------------------------
| MFA SETUP (Step 1: Get QR Code)
|--------------------------------------------------------------------------
| POST /mfa/setup
| Headers: { userid: "..." }
| Response: { qrCode, secret }
*/
router.post("/setup", async (req, res) => {
  try {
    // We use the ID passed from the frontend (since they might not have a token yet)
    const userId = req.headers.userid;
    
    if (!userId) return res.status(401).json({ message: "User ID required" });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // 1. Generate Temporary Secret
    const secret = speakeasy.generateSecret({ 
      name: `SecureSystem (${user.username})` 
    });

    // 2. Save secret to user (But keep MFA disabled until verified)
    user.mfaSecret = secret.base32;
    await user.save();

    // 3. Generate QR Image
    const qrImage = await qrcode.toDataURL(secret.otpauth_url);

    res.json({ secret: secret.base32, qrCode: qrImage });

  } catch (err) {
    console.error("MFA Setup Error:", err);
    res.status(500).json({ message: "MFA Setup failed" });
  }
});

/*
|--------------------------------------------------------------------------
| MFA VERIFY SETUP (Step 2: Confirm & Enable)
|--------------------------------------------------------------------------
| POST /mfa/verify-setup
| Body: { token }
| Headers: { userid: "..." }
| Description: User scans QR code and sends OTP to confirm setup.
*/
router.post("/verify-setup", async (req, res) => {
  try {
    const { token } = req.body;
    const userId = req.headers.userid;

    if (!userId) return res.status(401).json({ message: "User ID required" });
    
    // We need to select +mfaSecret because it is hidden by default
    const user = await User.findById(userId).select("+mfaSecret");

    if (!user) return res.status(404).json({ message: "User not found" });

    // 1. Verify the Token against the Secret
    const verified = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: "base32",
      token: token
    });

    if (verified) {
      // 2. Enable MFA if code is correct
      user.mfaEnabled = true;
      await user.save();
      res.json({ message: "MFA Enabled Successfully" });
    } else {
      res.status(400).json({ message: "Invalid Code. Please try again." });
    }

  } catch (err) {
    console.error("MFA Verify Error:", err);
    res.status(500).json({ message: "Verification failed" });
  }
});

/*
|--------------------------------------------------------------------------
| MFA STATUS (Optional Helper)
|--------------------------------------------------------------------------
| GET /mfa/status
*/
router.get("/status", async (req, res) => {
  try {
    const userId = req.headers.userid;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ mfaEnabled: user.mfaEnabled });
  } catch (err) {
    res.status(500).json({ message: "Status check failed" });
  }
});

module.exports = router;