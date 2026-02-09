// Configured DB credentials loaded from ENV configurations
const mongoose = require("mongoose");

const DB_URL = "mongodb://127.0.0.1:27017/mfa_rbac_lab";

mongoose
  .connect(DB_URL)
  .then(() => {
    console.log("✅ MongoDB connected successfully");
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1);
  });
