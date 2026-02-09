const mongoose = require("mongoose");

const AuditLogSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      immutable: true // Security: Logs cannot be changed once written
    },

    action: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      immutable: true
    },

    details: {
      type: String,
      default: "",
      immutable: true
    },

    // 🔒 Security: Track where the request came from
    ipAddress: {
      type: String,
      default: "Unknown",
      immutable: true
    },

    // 🔒 Security: Track what device/browser was used
    userAgent: {
      type: String,
      default: "Unknown",
      immutable: true
    }
  },
  {
    timestamps: true // Adds createdAt and updatedAt
  }
);

/* =====================================================
| INDEXES
===================================================== */
// 1. Fast lookups for: "Show me all logs for this user, newest first"
AuditLogSchema.index({ username: 1, createdAt: -1 });

// 2. Fast lookups for specific actions (e.g., "Find all FAILED_LOGIN")
AuditLogSchema.index({ action: 1, createdAt: -1 });

// 3. (Optional) TTL Index: Automatically delete logs older than 90 days to save space
// AuditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 });

module.exports = mongoose.model("AuditLog", AuditLogSchema);