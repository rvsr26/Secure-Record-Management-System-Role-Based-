const speakeasy = require("speakeasy");
const QRCode = require("qrcode");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");

/*
|--------------------------------------------------------------------------
| MFA SETUP (Initializes secret and generates QR)
|--------------------------------------------------------------------------
*/
exports.setup = async (req, res) => {
  try {
    // We use req.user here because setup happens while logged in
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await User.findById(req.user._id);

    // Generate secret with otpauth_url for QR code
    const secret = speakeasy.generateSecret({ 
        length: 20,
        name: `SecureApp:${user.username}` 
    });

    user.mfaSecret = secret.base32;
    user.mfaEnabled = false; // Stay false until they verify the first code
    await user.save();

    const qrCode = await QRCode.toDataURL(secret.otpauth_url);

    await AuditLog.create({
      username: user.username,
      action: "MFA_SETUP_STARTED"
    });

    res.json({
      qrCode,
      secret: secret.base32
    });
  } catch (err) {
    console.error("MFA Setup Error:", err);
    res.status(500).json({ message: "MFA setup failed" });
  }
};

/*
|--------------------------------------------------------------------------
| MFA VERIFY (The Fix for 400 Bad Request)
|--------------------------------------------------------------------------
*/
exports.verify = async (req, res) => {
  try {
    // 1. Get data from body (supports both Login flow and Setup flow)
    const { otp, userId } = req.body;

    if (!otp) {
      return res.status(400).json({ message: "OTP is required" });
    }

    // 2. Find the user (either from the session or from the userId in the body)
    const id = req.user ? req.user._id : userId;
    
    if (!id) {
      return res.status(400).json({ message: "User identification missing" });
    }

    const user = await User.findById(id);
    if (!user || !user.mfaSecret) {
      return res.status(400).json({ message: "MFA not initialized for this user" });
    }

    // 3. Verify the token
    const valid = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: "base32",
      token: otp,
      window: 1 // allows 30s before/after for sync issues
    });

    if (!valid) {
      await AuditLog.create({
        username: user.username,
        action: "MFA_VERIFY_FAILED"
      });
      return res.status(401).json({ message: "Invalid OTP code" });
    }

    // 4. Success Logic
    const wasEnabled = user.mfaEnabled;
    user.mfaEnabled = true; // Mark as enabled once verified
    await user.save();

    await AuditLog.create({
      username: user.username,
      action: wasEnabled ? "MFA_LOGIN_SUCCESS" : "MFA_ENABLED"
    });

    // In a real app, generate your JWT here if this is a login flow
    res.json({ 
        message: "MFA verified successfully",
        success: true,
        role: user.role
    });

  } catch (err) {
    console.error("MFA Verify Error:", err);
    res.status(500).json({ message: "MFA verification failed" });
  }
};

/*
|--------------------------------------------------------------------------
| MFA DISABLE
|--------------------------------------------------------------------------
*/
exports.disable = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ message: "Unauthorized" });

    const { otp } = req.body;
    const user = await User.findById(req.user._id);

    const valid = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: "base32",
      token: otp,
      window: 1
    });

    if (!valid) return res.status(401).json({ message: "Invalid OTP" });

    user.mfaEnabled = false;
    user.mfaSecret = null;
    await user.save();

    await AuditLog.create({
      username: user.username,
      action: "MFA_DISABLED"
    });

    res.json({ message: "MFA disabled successfully" });
  } catch (err) {
    console.error("MFA Disable Error:", err);
    res.status(500).json({ message: "Failed to disable MFA" });
  }
};

/*
|--------------------------------------------------------------------------
| MFA STATUS
|--------------------------------------------------------------------------
*/
exports.status = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ message: "Unauthorized" });
    res.json({ mfaEnabled: req.user.mfaEnabled });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch status" });
  }
};