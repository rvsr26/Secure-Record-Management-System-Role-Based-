const mongoose = require("mongoose");

const recordSchema = new mongoose.Schema(
  {
    /* ================= OWNER ================= */
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    /* ================= RECORD INFO ================= */
    type: {
      type: String, // e.g., "Birth Certificate"
      required: true,
      trim: true
    },

    status: {
      type: String,
      // Updated ENUM to include "Verified" (used by your encryption logic)
      enum: ["Active", "Inactive", "Revoked", "Verified", "Pending"],
      default: "Verified",
      index: true
    },

    description: {
      type: String,
      trim: true,
      default: ""
    },

    /* ================= SECURE FILE STORAGE ================= */
    // 1. The Encrypted Filename on Disk (e.g. "CERT-1234.enc")
    filename: { 
      type: String, 
      required: true 
    },

    // 2. The Real Name shown to user (e.g. "My_Certificate.pdf")
    originalName: { 
      type: String, 
      required: true 
    },

    mimeType: {
      type: String,
      required: true
    },

    /* ================= SECURITY FIELDS (CRITICAL) ================= */
    // 🔑 AES-256 Initialization Vector (Needed to decrypt)
    encryptionAlgorithm: {
      type: String,
      enum: ["aes-256-gcm", "aes-256-cbc"],
      // Existing records without this field are treated as legacy AES-CBC.
    },

    encryptionIV: {
      type: String,
      required: true
    },

    encryptionAuthTag: {
      type: String,
      // Required for new AES-GCM records; absent only on legacy AES-CBC records.
    },

    // 📜 Digital Signature (SHA-256 Hash of original data)
    fileHash: { 
      type: String, 
      required: true 
    },

    /* ================= ISSUER ================= */
    // Made optional because the automated PDF generator handles this internally
    issuedBy: {
      type: String, 
      default: "System Registrar"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Record", recordSchema);