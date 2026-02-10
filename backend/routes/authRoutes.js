const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { sendVerificationOtp } = require("../utils/emailService");
const authController = require("../controllers/authController");

/*
|--------------------------------------------------------------------------
| 1. REGISTER (STEP 1: SEND OTP)
|--------------------------------------------------------------------------
| - Checks password strength (Must be before hashing)
| - Checks for duplicates
| - Creates "Unverified" user
| - Sends 6-digit OTP to email
*/
router.post("/signup", async (req, res) => {
  try {
    const { username, password, email, role } = req.body;

    // 0. 🛡️ PASSWORD VALIDATION (Must be BEFORE hashing)
    if (!password || password.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters long" });
    }

    // 1. Check Duplicates
    if (await User.findOne({ $or: [{ username }, { email }] })) {
      return res.status(400).json({ message: "Username or Email already exists" });
    }

    // 2. Generate 6-Digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = Date.now() + 10 * 60 * 1000; // 10 Minutes

    // 🛠️ DEBUG: PRINT OTP TO CONSOLE (For Lab Testing)
    console.log("========================================");
    console.log(`🔐 DEBUG OTP for ${email}: ${otp}`);
    console.log("========================================");

    // 3. Create User (Unverified)
    const newUser = new User({
      username,
      email,
      password: await bcrypt.hash(password, 10),
      role: role || "Citizen",
      isEmailVerified: false, // 🔒 Block login until verified
      emailOtp: otp,
      emailOtpExpires: otpExpires
    });

    await newUser.save();

    // 4. Send Email (Wrapped in try/catch so registration succeeds even if email fails)
    try {
      await sendVerificationOtp(email, otp);
    } catch (emailErr) {
      console.log("⚠️ Email failed to send (using console OTP instead):", emailErr.message);
    }

    res.json({ 
      message: "OTP sent (Check Console or Email)", 
      requireOtp: true, 
      email: email 
    });

  } catch (err) {
    console.error("Registration Error:", err);
    res.status(500).json({ message: "Registration failed" });
  }
});

/*
|--------------------------------------------------------------------------
| 2. VERIFY EMAIL OTP (STEP 2: ACTIVATE ACCOUNT)
|--------------------------------------------------------------------------
| - Validates OTP
| - Marks account as verified
| - Clears OTP fields
| - 🟢 RETURNS userId so frontend can start MFA Setup immediately
*/
router.post("/verify-email", async (req, res) => {
  try {
    const { email, otp } = req.body;

    // 1. Find User (Include hidden OTP fields)
    const user = await User.findOne({ email }).select("+emailOtp +emailOtpExpires");

    if (!user) return res.status(400).json({ message: "User not found" });

    // 2. Check Validations
    if (user.isEmailVerified) return res.json({ message: "Already verified", userId: user._id });

    if (user.emailOtp !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    if (Date.now() > user.emailOtpExpires) {
      return res.status(400).json({ message: "OTP Expired. Please register again." });
    }

    // 3. Activate User
    user.isEmailVerified = true;
    user.emailOtp = undefined;
    user.emailOtpExpires = undefined;
    await user.save();

    // ✅ FIX: Return userId here!
    res.json({ 
        message: "Account Verified! Starting MFA Setup...",
        userId: user._id 
    });

  } catch (err) {
    console.error("Verify Error:", err);
    res.status(500).json({ message: "Verification failed" });
  }
});

/*
|--------------------------------------------------------------------------
| 3. USER LOGIN
|--------------------------------------------------------------------------
| - Checks Password
| - Checks Email Verification
| - Checks Account Lock Status
| - Returns MFA requirement if enabled
*/
router.post("/login", authController.login);

/*
|--------------------------------------------------------------------------
| 4. MFA VERIFICATION (STEP 3)
|--------------------------------------------------------------------------
| - Verify Google Authenticator Code
| - Issue JWT Token
*/
router.post("/verify-mfa", authController.verifyMFA);

/*
|--------------------------------------------------------------------------
| 5. LOGOUT
|--------------------------------------------------------------------------
*/
router.post("/logout", authController.logout);

/*
|--------------------------------------------------------------------------
| 6. RESET PASSWORD (OPTIONAL)
|--------------------------------------------------------------------------
*/
router.post("/reset-password", authController.resetPassword);

module.exports = router;