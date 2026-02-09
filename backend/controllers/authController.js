// Auth controller email triggers setup
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const bcrypt = require("bcryptjs");
const speakeasy = require("speakeasy");
const jwt = require("jsonwebtoken");

// Helper: Generate JWT Token
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role, username: user.username },
    process.env.JWT_SECRET || "supersecretkey_change_in_production",
    { expiresIn: "1h" }
  );
};

/*
|--------------------------------------------------------------------------
| USER LOGIN (STEP 1)
|--------------------------------------------------------------------------
| 1. Validate Password
| 2. Check Email Verification
| 3. Check Account Lock
| 4. Determine if MFA is needed
*/
exports.login = async (req, res) => {
  try {
    let { username, password } = req.body;
    username = username?.trim().toLowerCase();

    // 1. Basic Validation
    if (!username || !password) {
      return res.status(400).json({ message: "Missing credentials" });
    }

    // 2. Find User (Include Password & Secret & Email Status)
    const user = await User.findOne({ username }).select("+password +mfaSecret +isEmailVerified");

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // 3. 🛡️ CHECK: Is Email Verified? (NEW)
    if (user.isEmailVerified === false) {
      return res.status(403).json({ 
        message: "Email not verified. Please check your inbox (or console) for the OTP." 
      });
    }

    // 4. Check Account Lock Status
    if (user.isLocked) {
      return res.status(403).json({ 
        message: "Account is temporarily locked due to repeated failures. Try again later." 
      });
    }

    if (user.disabled) {
      return res.status(403).json({ message: "Account has been disabled by Admin." });
    }

    // 5. Verify Password
    const match = await bcrypt.compare(password, user.password);
    
    if (!match) {
      // Security: Increment failed attempts and lock if threshold reached
      await user.incrementLoginAttempts();
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // 6. Success Logic
    await user.resetLoginAttempts(); // Reset counters
    
    // Log Success
    await AuditLog.create({ username, action: "LOGIN_STEP1_SUCCESS" });

    // 7. MFA DECISION
    if (user.mfaEnabled) {
      // MFA IS ON: Don't send token yet. Ask for code.
      return res.json({
        userId: user._id,
        role: user.role,
        mfaRequired: true,
        mfaEnabled: true
      });
    } else {
      // MFA IS OFF: Send token immediately (Frontend will redirect to Setup if needed)
      const token = generateToken(user);
      return res.json({
        userId: user._id,
        role: user.role,
        token: token,
        mfaRequired: false,
        mfaEnabled: false 
      });
    }

  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ message: "Login failed" });
  }
};

/*
|--------------------------------------------------------------------------
| MFA VERIFY (STEP 2: LOGIN COMPLETION)
|--------------------------------------------------------------------------
| Only called if mfaRequired was true in Step 1
*/
exports.verifyMFA = async (req, res) => {
  try {
    const { userId, token } = req.body;

    if (!userId || !token) {
      return res.status(400).json({ message: "User ID and Token are required" });
    }

    // 🔒 Security: Must explicitly select '+mfaSecret' because it's hidden by default
    const user = await User.findById(userId).select("+mfaSecret");
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Verify token against the secret stored in DB
    const verified = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: "base32",
      token: token,
      window: 1 // Allow 30 seconds of clock drift
    });

    if (!verified) {
      await AuditLog.create({
        username: user.username,
        action: "MFA_FAILED",
        details: "Invalid OTP provided"
      });
      return res.status(400).json({ message: "Invalid MFA code" });
    }

    // ✅ Success: Issue Real JWT
    await AuditLog.create({ username: user.username, action: "LOGIN_COMPLETED" });
    
    const jwtToken = generateToken(user);

    res.json({
      message: "Login successful",
      token: jwtToken, 
      role: user.role,
      username: user.username
    });

  } catch (err) {
    console.error("MFA Verify Error:", err);
    res.status(500).json({ message: "MFA verification failed" });
  }
};

/*
|--------------------------------------------------------------------------
| LOGOUT
|--------------------------------------------------------------------------
*/
exports.logout = async (req, res) => {
  // Since JWT is stateless, logout is handled client-side by deleting the token.
  res.json({ message: "Logged out successfully" });
};

/*
|--------------------------------------------------------------------------
| PASSWORD RESET STUB
|--------------------------------------------------------------------------
*/
exports.resetPassword = async (req, res) => {
  res.status(501).json({ message: "Password reset functionality is coming soon." });
};