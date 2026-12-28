require("dotenv").config(); // Loads .env variables
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

// Import Routes
const authRoutes = require("./routes/authRoutes");
const mfaRoutes = require("./routes/mfaRoutes");
const citizenRoutes = require("./routes/citizenRoutes");
const registrarRoutes = require("./routes/registrarRoutes");
const adminRoutes = require("./routes/adminRoutes");

// Initialize App
const app = express();
const PORT = process.env.PORT || 5000;

/* =========================================================
   1. DATABASE CONNECTION
   ========================================================= */
// Uses the URI from .env, or falls back to local if missing
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/secure_rbac_mfa"; 

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected Successfully"))
  .catch((err) => {
    console.error("❌ MongoDB Connection Error:", err);
    process.exit(1); // Stop server if DB fails
  });

/* =========================================================
   2. GLOBAL MIDDLEWARE
   ========================================================= */
// Restrict browser access to explicitly configured frontend origins.
const allowedOrigins = (process.env.CORS_ORIGINS ||
  "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    // Non-browser clients do not send an Origin header.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed"));
  },
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

// Body Parsers (for JSON and Form Data)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* =========================================================
   3. STATIC FILES (UPLOADS DIRECTORY)
   ========================================================= */
// Ensure 'uploads/records' directory exists to prevent startup errors
const uploadDir = path.join(__dirname, "uploads", "records");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log("📂 Created upload directory: /uploads/records");
}

// Do not expose the uploads directory as a public static route.
 // Record downloads are served only by the authenticated ownership-checked route.

/* =========================================================
   4. ROUTES
   ========================================================= */
app.use("/auth", authRoutes);       // Login, Signup, Verify MFA
app.use("/mfa", mfaRoutes);         // Setup, Disable, Status
app.use("/citizen", citizenRoutes); // Dashboard, Profile, Requests
app.use("/registrar", registrarRoutes); // Approve Requests, Upload Records
app.use("/admin", adminRoutes);     // User Management, Audit Logs

/* =========================================================
   5. HEALTH CHECK
   ========================================================= */
app.get("/", (req, res) => {
  res.status(200).json({
    status: "Online",
    message: "🚀 Secure MFA + RBAC System is running",
    timestamp: new Date().toISOString()
  });
});

/* =========================================================
   6. ERROR HANDLING
   ========================================================= */
// 404 - Route Not Found
app.use((req, res) => {
  res.status(404).json({ 
    message: "Route not found", 
    path: req.originalUrl,
    method: req.method
  });
});

// Global Error Handler (Catches all crashes)
app.use((err, req, res, next) => {
  console.error("🔥 Server Error:", err);
  res.status(500).json({
    message: "Internal Server Error"
  });
});

/* =========================================================
   7. START SERVER
   ========================================================= */
app.listen(PORT, () => {
  console.log(`
  =============================================
  🚀 Server running on http://localhost:${PORT}
  =============================================
  `);
});