const mongoose = require("mongoose");

const requestSchema = new mongoose.Schema(
  {
    /* ================= REQUEST OWNER ================= */
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
      immutable: true // Request owner cannot change
    },
    
    // Cache username to avoid extra DB lookups on dashboards
    username: {
      type: String,
      required: true,
      immutable: true
    },

    /* ================= FORM DATA (FOR PDF GENERATION) ================= */
    recordType: {
      type: String, // e.g., "Birth Certificate", "Land Deed"
      required: true,
      trim: true,
      immutable: true
    },

    mode: {
      type: String,
      enum: ["New", "Update"],
      required: true,
      immutable: true
    },

    recordName: {
      type: String, // The name to appear on the certificate
      required: true,
      trim: true,
      immutable: true
    },

    // 🔑 CRITICAL: Used for Password Protection (Username + DOB)
    dob: {
      type: String, // Format: YYYY-MM-DD
      required: true,
      immutable: true
    },

    details: {
      type: String, // Additional notes from Citizen
      trim: true,
      default: "",
      immutable: true
    },

    /* ================= STATUS & TRACKING ================= */
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
      index: true
    },

    /* ================= REGISTRAR ACTION ================= */
    processedBy: {
      type: String, // Stores Registrar's Username/ID
      default: null
    },

    processedAt: {
      type: Date,
      default: null
    },

    adminComments: {
      type: String, // Reason for rejection
      trim: true,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

/* ================= INDEXES ================= */
// 1. Optimize Registrar Dashboard: "Show Pending requests, oldest first"
requestSchema.index({ status: 1, createdAt: 1 });

// 2. Optimize User History: "Show my most recent requests"
requestSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Request", requestSchema);