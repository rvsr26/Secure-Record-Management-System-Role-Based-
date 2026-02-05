const mongoose = require("mongoose");

/* =========================================
   SECURITY CONSTANTS
   ========================================= */
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME = 15 * 60 * 1000; // 15 minutes

const UserSchema = new mongoose.Schema(
  {
    /* =========================
       IDENTITY
    ========================= */
    username: {
      type: String,
      required: true,
      unique: true, // 👈 Automatically creates index
      trim: true,
      lowercase: true,
      // Security: Prevent special characters to reduce injection risks
      match: [/^[a-z0-9_]+$/, "Username can only contain letters, numbers, and underscores"]
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please use a valid email address"]
    },

    /* =========================
       EMAIL VERIFICATION (NEW)
    ========================= */
    isEmailVerified: {
      type: Boolean,
      default: false
    },

    emailOtp: {
      type: String,
      select: false // 🔒 Hidden by default so it doesn't leak in API responses
    },

    emailOtpExpires: {
      type: Date,
      select: false // 🔒 Hidden by default
    },

    /* =========================
       AUTHENTICATION
    ========================= */
    password: {
      type: String,
      required: true,
      select: false, // 🔒 Never return password by default
      minlength: [8, "Password must be at least 8 characters"]
    },

    /* =========================
       AUTHORIZATION (RBAC)
    ========================= */
    role: {
      type: String,
      enum: ["Citizen", "Registrar", "Admin"],
      default: "Citizen",
      index: true
    },

    /* =========================
       MULTI-FACTOR AUTHENTICATION
    ========================= */
    mfaEnabled: {
      type: Boolean,
      default: false
    },

    mfaSecret: {
      type: String,
      select: false // 🔒 Keep secret hidden
    },

    /* =========================
       ACCOUNT CONTROL
    ========================= */
    disabled: {
      type: Boolean,
      default: false,
      index: true
    },

    /* =========================
       SECURITY METADATA
    ========================= */
    lastLogin: {
      type: Date,
      default: null
    },

    failedLoginAttempts: {
      type: Number,
      default: 0
    },

    lockUntil: {
      type: Date,
      default: null
    },

    /* =========================
       AUDIT
    ========================= */
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  {
    timestamps: true
  }
);

/* =========================================
   VIRTUALS & METHODS
   ========================================= */

// 1. Check if account is currently locked
UserSchema.virtual("isLocked").get(function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// 2. Helper: Increment failed attempts and lock if needed
UserSchema.methods.incrementLoginAttempts = async function () {
  if (this.lockUntil && this.lockUntil < Date.now()) {
    // If lock expired, reset
    return this.updateOne({
      $set: { failedLoginAttempts: 1 },
      $unset: { lockUntil: 1 }
    });
  }

  const updates = { $inc: { failedLoginAttempts: 1 } };

  if (this.failedLoginAttempts + 1 >= MAX_LOGIN_ATTEMPTS) {
    updates.$set = { lockUntil: Date.now() + LOCK_TIME };
  }

  return this.updateOne(updates);
};

// 3. Helper: Successful login resets counters
UserSchema.methods.resetLoginAttempts = function () {
  return this.updateOne({
    $set: { 
      failedLoginAttempts: 0, 
      lastLogin: new Date() 
    },
    $unset: { lockUntil: 1 }
  });
};

/* =========================
   INDEXES
========================= */
UserSchema.index({ role: 1, disabled: 1 });

module.exports = mongoose.model("User", UserSchema);