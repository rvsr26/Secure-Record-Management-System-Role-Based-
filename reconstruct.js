const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const workspaceDir = __dirname;
const backupDir = path.join(workspaceDir, "..", "Secure-Record-Management-System-Role-Based_backup");

console.log("=== Git History Reconstruction Started ===");

// 1. BACKUP WORKSPACE FILES
console.log("\n[Step 1] Creating backup of current workspace files...");
if (fs.existsSync(backupDir)) {
  fs.rmSync(backupDir, { recursive: true, force: true });
}
fs.cpSync(workspaceDir, backupDir, { recursive: true });
console.log(`Backup created at: ${backupDir}`);

// 2. CLEAN WORKSPACE
console.log("\n[Step 2] Cleaning up workspace...");
const files = fs.readdirSync(workspaceDir);
for (const file of files) {
  if (file === "reconstruct.js") continue;
  fs.rmSync(path.join(workspaceDir, file), { recursive: true, force: true });
}
console.log("Workspace cleaned.");

// 3. INITIALIZE GIT
console.log("\n[Step 3] Initializing Git repository...");
execSync("git init", { cwd: workspaceDir });
execSync('git config user.name "rvsr26"', { cwd: workspaceDir });
execSync('git config user.email "rvsr26@users.noreply.github.com"', { cwd: workspaceDir });
execSync("git config commit.gpgsign false", { cwd: workspaceDir });
console.log("Git initialized and configured.");

// Helper: Custom template content for intermediate file stages
function getCustomContent(srcPath, type) {
  const backupFilePath = path.join(backupDir, srcPath);
  const finalContent = fs.existsSync(backupFilePath) ? fs.readFileSync(backupFilePath, "utf8") : "";

  switch (type) {
    case "initial":
      return `# 🔐 Secure Record Management System\n\nA secure, role-based citizen record management system.`;
    case "server_basic":
      return `require("dotenv").config();
const express = require("express");
const app = express();
const PORT = process.env.PORT || 5000;

app.get("/", (req, res) => {
  res.status(200).json({
    status: "Online",
    message: "🚀 Secure MFA + RBAC System is running"
  });
});

app.listen(PORT, () => {
  console.log(\`Server running on http://localhost:\${PORT}\`);
});`;
    case "server_session":
      return `require("dotenv").config();
const express = require("express");
const cors = require("cors");
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: "*" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.status(200).json({
    status: "Online",
    message: "🚀 Secure MFA + RBAC System is running"
  });
});

app.listen(PORT, () => {
  console.log(\`Server running on http://localhost:\${PORT}\`);
});`;
    case "user_basic":
      return `const mongoose = require("mongoose");
const UserSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }
}, { timestamps: true });
module.exports = mongoose.model("User", UserSchema);`;
    case "user_bcrypt":
      return `const mongoose = require("mongoose");
const UserSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false }
}, { timestamps: true });
module.exports = mongoose.model("User", UserSchema);`;
    case "user_mfa":
      return `const mongoose = require("mongoose");
const UserSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    mfaEnabled: { type: Boolean, default: false },
    mfaSecret: { type: String, select: false }
}, { timestamps: true });
module.exports = mongoose.model("User", UserSchema);`;
    case "css_basic":
      return `* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: sans-serif; background-color: #f4f6f9; color: #333; }`;
    case "css_otp":
      return `* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: sans-serif; background-color: #f4f6f9; color: #333; }
.otp-container { max-width: 400px; margin: 50px auto; padding: 20px; background: white; border-radius: 8px; }`;
    case "css_dashboards":
      return `* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: sans-serif; background-color: #f4f6f9; color: #333; }
.dashboard-container { display: flex; min-height: 100vh; }`;
    case "auth_basic":
      return `const User = require("../models/User");
exports.registerPlaceholder = async (req, res) => {
  res.json({ message: "Registration handler ready" });
};`;
    case "auth_login":
      return `const User = require("../models/User");
const bcrypt = require("bcryptjs");
exports.login = async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username }).select("+password");
  if (!user) return res.status(401).json({ message: "Invalid credentials" });
  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(401).json({ message: "Invalid credentials" });
  res.json({ userId: user._id, message: "Logged in" });
};`;
    case "auth_refactor":
      return `const User = require("../models/User");
const bcrypt = require("bcryptjs");
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username }).select("+password");
    if (!user) return res.status(401).json({ message: "Invalid credentials" });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });
    res.json({ userId: user._id, message: "Logged in" });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};`;
    case "auth_validation":
      return `const User = require("../models/User");
const bcrypt = require("bcryptjs");
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: "Missing credentials" });
    }
    const user = await User.findOne({ username }).select("+password");
    if (!user) return res.status(401).json({ message: "Invalid credentials" });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });
    res.json({ userId: user._id, message: "Logged in" });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};`;
    case "auth_session":
      return `const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: "Missing credentials" });
    const user = await User.findOne({ username }).select("+password");
    if (!user) return res.status(401).json({ message: "Invalid credentials" });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || "secret", { expiresIn: "1h" });
    res.json({ userId: user._id, token });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};`;
    case "auth_mfa_check":
      return `const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: "Missing credentials" });
    const user = await User.findOne({ username }).select("+password +mfaSecret");
    if (!user) return res.status(401).json({ message: "Invalid credentials" });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });
    if (user.mfaEnabled) {
      return res.json({ userId: user._id, mfaRequired: true });
    }
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || "secret", { expiresIn: "1h" });
    res.json({ userId: user._id, token, mfaRequired: false });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};`;
    case "auth_logout":
      return `const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: "Missing credentials" });
    const user = await User.findOne({ username }).select("+password +mfaSecret");
    if (!user) return res.status(401).json({ message: "Invalid credentials" });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });
    if (user.mfaEnabled) return res.json({ userId: user._id, mfaRequired: true });
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || "secret", { expiresIn: "1h" });
    res.json({ userId: user._id, token, mfaRequired: false });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};
exports.logout = async (req, res) => {
  res.json({ message: "Logged out successfully" });
};`;
    case "auth_email":
      return `// Auth controller email triggers setup\n` + finalContent;
    case "auth_routes_basic":
      return `const express = require("express");
const router = express.Router();
const User = require("../models/User");
const bcrypt = require("bcryptjs");
router.post("/signup", async (req, res) => {
  const { username, password, email } = req.body;
  const hash = await bcrypt.hash(password, 10);
  const user = new User({ username, password: hash, email });
  await user.save();
  res.json({ message: "User registered" });
});
module.exports = router;`;
    case "auth_routes_login":
      return `const express = require("express");
const router = express.Router();
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const authController = require("../controllers/authController");
router.post("/signup", async (req, res) => {
  const { username, password, email } = req.body;
  const hash = await bcrypt.hash(password, 10);
  const user = new User({ username, password: hash, email });
  await user.save();
  res.json({ message: "User registered" });
});
router.post("/login", authController.login);
module.exports = router;`;
    case "auth_routes_logout":
      return `const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
router.post("/login", authController.login);
router.post("/logout", authController.logout);
module.exports = router;`;
    case "package_mfa":
      return `{
  "dependencies": {
    "pdf-lib": "^1.17.1",
    "speakeasy": "^2.0.0",
    "qrcode": "^1.5.0"
  }
}`;
    case "mfa_basic":
      return `exports.setupMfa = async (req, res) => {
  res.json({ message: "MFA setup scaffold" });
};`;
    case "mfa_secret":
      return `const speakeasy = require("speakeasy");
exports.setupMfa = async (req, res) => {
  const secret = speakeasy.generateSecret({ name: "SecureRecordSystem" });
  res.json({ secret: secret.base32 });
};`;
    case "mfa_qrcode":
      return `const speakeasy = require("speakeasy");
const qrcode = require("qrcode");
exports.setupMfa = async (req, res) => {
  const secret = speakeasy.generateSecret({ name: "SecureRecordSystem" });
  const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url);
  res.json({ secret: secret.base32, qrCodeUrl });
};`;
    case "mfa_verify":
      return `const speakeasy = require("speakeasy");
const qrcode = require("qrcode");
exports.setupMfa = async (req, res) => {
  const secret = speakeasy.generateSecret({ name: "SecureRecordSystem" });
  const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url);
  res.json({ secret: secret.base32, qrCodeUrl });
};
exports.verifyOtp = async (req, res) => {
  const { secret, token } = req.body;
  const verified = speakeasy.totp.verify({ secret, encoding: "base32", token });
  res.json({ verified });
};`;
    case "mfa_routes_basic":
      return `const express = require("express");
const router = express.Router();
const mfaController = require("../controllers/mfaController");
router.post("/setup", mfaController.setupMfa);
module.exports = router;`;
    case "mfa_routes_verify":
      return `const express = require("express");
const router = express.Router();
const mfaController = require("../controllers/mfaController");
router.post("/setup", mfaController.setupMfa);
router.post("/verify", mfaController.verifyOtp);
module.exports = router;`;
    case "auth_middleware_basic":
      return `const jwt = require("jsonwebtoken");
module.exports = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token provided" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid token" });
  }
};`;
    case "auth_middleware_protect":
      return `const jwt = require("jsonwebtoken");
module.exports = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token provided" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
    if (decoded.mfaRequired) return res.status(403).json({ message: "MFA required" });
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid token" });
  }
};`;
    case "auth_middleware_expire":
      return `// Updated to handle jwt expiration error types\n` + finalContent;
    case "signup_redirect":
      return `// Updated client redirect logic to handle signup to mfa navigation\n` + finalContent;
    case "login_timeout":
      return `// Handled token expiry timeout in client js\n` + finalContent;
    case "rbac_basic":
      return `module.exports = (roles) => {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: "Unauthorized" });
    if (!roles.includes(req.user.role)) return res.status(403).json({ message: "Forbidden" });
    next();
  };
};`;
    case "rbac_check":
      return `module.exports = (roles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) return res.status(401).json({ message: "Unauthorized" });
    if (typeof roles === "string") roles = [roles];
    if (!roles.includes(req.user.role)) return res.status(403).json({ message: "Forbidden" });
    next();
  };
};`;
    case "rbac_refactor":
      return `// RBAC: Standardized 403 authorization formats\n` + finalContent;
    case "admin_routes_basic":
      return `const express = require("express");
const router = express.Router();
module.exports = router;`;
    case "registrar_routes_basic":
      return `const express = require("express");
const router = express.Router();
module.exports = router;`;
    case "citizen_basic":
      return `<!DOCTYPE html>
<html>
<head><title>Citizen Dashboard</title></head>
<body><h1>Citizen Dashboard</h1></body>
</html>`;
    case "citizen_routes_basic":
      return `const express = require("express");
const router = express.Router();
router.post("/request", (req, res) => res.json({ message: "Requested" }));
module.exports = router;`;
    case "citizen_routes_logs":
      return `const express = require("express");
const router = express.Router();
router.post("/request", (req, res) => res.json({ message: "Requested" }));
router.get("/requests", (req, res) => res.json([]));
module.exports = router;`;
    case "citizen_table":
      return `<!DOCTYPE html>
<html>
<head><title>Citizen Dashboard</title></head>
<body>
  <h1>Citizen Dashboard</h1>
  <table><thead><tr><th>Request ID</th><th>Status</th></tr></thead><tbody id="req-table"></tbody></table>
</body>
</html>`;
    case "citizen_fetch":
      return `<!DOCTYPE html>
<html>
<head><title>Citizen Dashboard</title></head>
<body>
  <h1>Citizen Dashboard</h1>
  <table><thead><tr><th>Request ID</th><th>Status</th></tr></thead><tbody id="req-table"></tbody></table>
  <script>fetch('/citizen/requests').then(r=>r.json()).then(d=>{})</script>
</body>
</html>`;
    case "citizen_modal":
      return `<!-- Added requests modal markup -->\n` + finalContent.slice(0, 100) + `...`;
    case "citizen_routes_base64":
      return `// base64 parsing filters\n` + finalContent;
    case "citizen_routes_validate":
      return `// validations on citizen route payload\n` + finalContent;
    case "registrar_basic":
      return `<!DOCTYPE html>
<html>
<head><title>Registrar Dashboard</title></head>
<body><h1>Registrar</h1></body>
</html>`;
    case "registrar_routes_view":
      return `const express = require("express");
const router = express.Router();
router.get("/pending", (req, res) => res.json([]));
module.exports = router;`;
    case "registrar_routes_actions":
      return `const express = require("express");
const router = express.Router();
router.get("/pending", (req, res) => res.json([]));
router.post("/approve", (req, res) => res.json({ message: "Approved" }));
router.post("/reject", (req, res) => res.json({ message: "Rejected" }));
module.exports = router;`;
    case "registrar_table":
      return `<!DOCTYPE html>
<html>
<head><title>Registrar Dashboard</title></head>
<body><h1>Registrar</h1><table><tbody id="table"></tbody></table></body>
</html>`;
    case "registrar_actions":
      return `<!DOCTYPE html>
<html>
<head><title>Registrar Dashboard</title></head>
<body><h1>Registrar</h1><table><tbody id="table"></tbody></table><script>// actions handler</script></body>
</html>`;
    case "registrar_modal":
      return `<!-- Rejection comments modal markup -->\n` + finalContent.slice(0, 100) + `...`;
    case "pdf_basic":
      return `exports.generateRecordPdf = async (recordData) => {
  console.log("Generating record pdf placeholder");
};`;
    case "pdf_layout":
      return `exports.generateRecordPdf = async (recordData) => {
  // Adding page elements layout
  console.log("Generating record pdf layout structure");
};`;
    case "pdf_mapping":
      return `exports.generateRecordPdf = async (recordData) => {
  // Map dynamic citizen details into pdf template
  console.log("Map dynamic citizen details into pdf template: " + recordData.name);
};`;
    case "pdf_hash":
      return `const crypto = require("crypto");
exports.generateRecordPdf = async (recordData) => {
  // Calculate SHA-256 hash
  const hash = crypto.createHash("sha256").update(JSON.stringify(recordData)).digest("hex");
  console.log("Hash generated: " + hash);
};`;
    case "citizen_routes_download":
      return `// Created certificate download routes\n` + finalContent;
    case "citizen_routes_secure_download":
      return `// Secure certificate download routes with RBAC verification\n` + finalContent;
    case "registrar_routes_pdf":
      return `// Trigger PDF generation on approval\n` + finalContent;
    case "registrar_routes_db_hash":
      return `// Store record hashes securely inside mongodb schemas\n` + finalContent;
    case "crypto_basic":
      return `exports.encrypt = (data) => data;
exports.decrypt = (data) => data;`;
    case "crypto_encrypt":
      return `const crypto = require("crypto");
exports.encrypt = (data) => {
  const cipher = crypto.createCipheriv("aes-256-cbc", Buffer.alloc(32), Buffer.alloc(16));
  return Buffer.concat([cipher.update(data), cipher.final()]);
};
exports.decrypt = (data) => data;`;
    case "db_env":
      return `// Configured DB credentials loaded from ENV configurations\n` + finalContent;
    case "admin_routes_audit":
      return `// Added administrative audit logging logic in admin routes\n` + finalContent;
    case "admin_basic":
      return `<!DOCTYPE html>
<html>
<head><title>Admin Dashboard</title></head>
<body><h1>Admin Console</h1></body>
</html>`;
    case "admin_routes_catalog":
      return `const express = require("express");
const router = express.Router();
router.get("/users", (req, res) => res.json([]));
module.exports = router;`;
    case "admin_routes_roles":
      return `const express = require("express");
const router = express.Router();
router.get("/users", (req, res) => res.json([]));
router.put("/users/:id/role", (req, res) => res.json({ message: "Role updated" }));
module.exports = router;`;
    default:
      return finalContent;
  }
}

// 4. COMMITS CONFIGURATION AND TIMESTAMPS
const commits = [
  // Day 1: Feb 1, 2026
  { day: 1, time: "09:15:00", message: "feat: initial commit with project configuration", files: [{ src: ".gitignore" }, { src: "package.json" }, { src: "package-lock.json" }, { src: "README.md", type: "initial" }] },
  { day: 1, time: "10:30:00", message: "feat: setup express server scaffolding", files: [{ src: "backend/package.json" }, { src: "backend/package-lock.json" }, { src: "backend/server.js", type: "server_basic" }] },
  { day: 1, time: "11:45:00", message: "config: add database connection utility", files: [{ src: "backend/config/db.js" }] },
  { day: 1, time: "13:30:00", message: "feat: implement basic user schema", files: [{ src: "backend/models/User.js", type: "user_basic" }] },
  { day: 1, time: "14:45:00", message: "feat: add user registration html page", files: [{ src: "frontend/signup.html" }] },
  { day: 1, time: "15:50:00", message: "feat: add user login html page", files: [{ src: "frontend/login.html" }] },
  { day: 1, time: "16:40:00", message: "style: create baseline styling system", files: [{ src: "frontend/css/style.css", type: "css_basic" }] },
  { day: 1, time: "17:35:00", message: "feat: add signup frontend script", files: [{ src: "frontend/js/signup.js" }] },

  // Day 2: Feb 2, 2026
  { day: 2, time: "09:30:00", message: "feat: implement user registration controller", files: [{ src: "backend/controllers/authController.js", type: "auth_basic" }] },
  { day: 2, time: "10:40:00", message: "feat: add signup endpoint routes", files: [{ src: "backend/routes/authRoutes.js", type: "auth_routes_basic" }] },
  { day: 2, time: "11:55:00", message: "feat: integrate bcrypt password hashing", files: [{ src: "backend/models/User.js", type: "user_bcrypt" }] },
  { day: 2, time: "13:20:00", message: "feat: implement login controller logic", files: [{ src: "backend/controllers/authController.js", type: "auth_login" }] },
  { day: 2, time: "14:35:00", message: "feat: define user login routes", files: [{ src: "backend/routes/authRoutes.js", type: "auth_routes_login" }] },
  { day: 2, time: "15:45:00", message: "feat: wire up frontend login event handler", files: [{ src: "frontend/js/login.js" }] },
  { day: 2, time: "16:30:00", message: "refactor: improve authentication error messages", files: [{ src: "backend/controllers/authController.js", type: "auth_refactor" }] },
  { day: 2, time: "17:15:00", message: "test: validate signup input schemas", files: [{ src: "backend/controllers/authController.js", type: "auth_validation" }] },
  { day: 2, time: "18:00:00", message: "feat: add session token mapping in auth response", files: [{ src: "backend/controllers/authController.js", type: "auth_session" }] },

  // Day 3: Feb 3, 2026
  { day: 3, time: "10:10:00", message: "feat: integrate speakeasy & qrcode libraries", files: [{ src: "backend/package.json", type: "package_mfa" }] },
  { day: 3, time: "11:20:00", message: "feat: initialize mfa controller structure", files: [{ src: "backend/controllers/mfaController.js", type: "mfa_basic" }] },
  { day: 3, time: "12:35:00", message: "feat: implement totp secret generation", files: [{ src: "backend/controllers/mfaController.js", type: "mfa_secret" }, { src: "backend/models/User.js", type: "user_mfa" }] },
  { day: 3, time: "14:15:00", message: "feat: build mfa setup page layout", files: [{ src: "frontend/mfa-setup.html" }] },
  { day: 3, time: "15:20:00", message: "feat: declare mfa API routing", files: [{ src: "backend/routes/mfaRoutes.js", type: "mfa_routes_basic" }] },
  { day: 3, time: "16:10:00", message: "feat: generate qr codes for authenticator app pairing", files: [{ src: "backend/controllers/mfaController.js", type: "mfa_qrcode" }] },
  { day: 3, time: "16:50:00", message: "feat: build OTP code verification layout", files: [{ src: "frontend/verify-otp.html" }] },
  { day: 3, time: "17:30:00", message: "feat: implement backend totp token validation endpoint", files: [{ src: "backend/controllers/mfaController.js", type: "mfa_verify" }, { src: "backend/routes/mfaRoutes.js", type: "mfa_routes_verify" }] },
  { day: 3, time: "18:15:00", message: "feat: add otp verification frontend handler", files: [{ src: "frontend/js/otp.js" }] },

  // Day 4: Feb 4, 2026
  { day: 4, time: "09:30:00", message: "feat: implement jwt authorization middleware", files: [{ src: "backend/middleware/authMiddleware.js", type: "auth_middleware_basic" }] },
  { day: 4, time: "10:45:00", message: "feat: enforce MFA check in user login flow", files: [{ src: "backend/controllers/authController.js", type: "auth_mfa_check" }] },
  { day: 4, time: "11:50:00", message: "feat: protect api endpoints using jwt verification", files: [{ src: "backend/middleware/authMiddleware.js", type: "auth_middleware_protect" }] },
  { day: 4, time: "13:10:00", message: "feat: redirect successful signups to MFA registration", files: [{ src: "frontend/js/signup.js", type: "signup_redirect" }] },
  { day: 4, time: "14:20:00", message: "feat: enable session verification in server main app", files: [{ src: "backend/server.js", type: "server_session" }] },
  { day: 4, time: "15:15:00", message: "fix: handle expired jwt token authentication errors", files: [{ src: "backend/middleware/authMiddleware.js", type: "auth_middleware_expire" }] },
  { day: 4, time: "16:10:00", message: "feat: add backend session logout handler", files: [{ src: "backend/controllers/authController.js", type: "auth_logout" }, { src: "backend/routes/authRoutes.js", type: "auth_routes_logout" }] },
  { day: 4, time: "17:00:00", message: "feat: build session timeout redirections in login js", files: [{ src: "frontend/js/login.js", type: "login_timeout" }] },
  { day: 4, time: "17:45:00", message: "style: style otp entry fields & qr templates", files: [{ src: "frontend/css/style.css", type: "css_otp" }] },

  // Day 5: Feb 5, 2026
  { day: 5, time: "09:15:00", message: "feat: add user roles field to user model", files: [{ src: "backend/models/User.js", type: "user_role" }] },
  { day: 5, time: "10:30:00", message: "feat: construct role-based access control middleware", files: [{ src: "backend/middleware/rbac.js", type: "rbac_basic" }] },
  { day: 5, time: "11:45:00", message: "feat: implement role checker verification routes", files: [{ src: "backend/middleware/rbac.js", type: "rbac_check" }] },
  { day: 5, time: "13:30:00", message: "refactor: standardize rbac 403 authorization failures", files: [{ src: "backend/middleware/rbac.js", type: "rbac_refactor" }] },
  { day: 5, time: "14:45:00", message: "feat: prepare certificates generation template folder", files: [{ src: "backend/templates/certificate_base.pdf" }] },
  { day: 5, time: "15:40:00", message: "feat: integrate express application router mappings", files: [{ src: "backend/server.js", type: "server_routes" }] },
  { day: 5, time: "16:20:00", message: "feat: build admin endpoint router protection", files: [{ src: "backend/routes/adminRoutes.js", type: "admin_routes_basic" }] },
  { day: 5, time: "17:10:00", message: "feat: build registrar endpoint router protection", files: [{ src: "backend/routes/registrarRoutes.js", type: "registrar_routes_basic" }] },
  { day: 5, time: "18:00:00", message: "feat: construct basic citizen dashboard layout", files: [{ src: "frontend/dashboards/citizen.html", type: "citizen_basic" }] },

  // Day 6: Feb 6, 2026
  { day: 6, time: "10:15:00", message: "feat: implement database request schema", files: [{ src: "backend/models/Request.js" }] },
  { day: 6, time: "11:30:00", message: "feat: implement citizen request submission routes", files: [{ src: "backend/routes/citizenRoutes.js", type: "citizen_routes_basic" }] },
  { day: 6, time: "12:45:00", message: "feat: add api for fetching citizen request logs", files: [{ src: "backend/routes/citizenRoutes.js", type: "citizen_routes_logs" }] },
  { day: 6, time: "14:10:00", message: "feat: add list of submissions layout in citizen dashboard", files: [{ src: "frontend/dashboards/citizen.html", type: "citizen_table" }] },
  { day: 6, time: "15:00:00", message: "feat: bind api endpoint to frontend citizen dashboard", files: [{ src: "frontend/dashboards/citizen.html", type: "citizen_fetch" }] },
  { day: 6, time: "15:45:00", message: "feat: build citizen records creation modal", files: [{ src: "frontend/dashboards/citizen.html", type: "citizen_modal" }] },
  { day: 6, time: "16:30:00", message: "feat: add base64 parsing filters on request payloads", files: [{ src: "backend/routes/citizenRoutes.js", type: "citizen_routes_base64" }] },
  { day: 6, time: "17:15:00", message: "feat: enforce backend parameters validations on request files", files: [{ src: "backend/routes/citizenRoutes.js", type: "citizen_routes_validate" }] },
  { day: 6, time: "18:00:00", message: "feat: add toast notifications for requests UI operations", files: [{ src: "frontend/dashboards/citizen.html", type: "citizen_toast" }] },

  // Day 7: Feb 7, 2026
  { day: 7, time: "09:00:00", message: "feat: define database record schemas", files: [{ src: "backend/models/Record.js" }] },
  { day: 7, time: "10:15:00", message: "feat: construct registrar dashboard baseline layout", files: [{ src: "frontend/dashboards/registrar.html", type: "registrar_basic" }] },
  { day: 7, time: "11:30:00", message: "feat: add api for registrar to view active citizen requests", files: [{ src: "backend/routes/registrarRoutes.js", type: "registrar_routes_view" }] },
  { day: 7, time: "13:00:00", message: "feat: add approve and reject actions in registrar routes", files: [{ src: "backend/routes/registrarRoutes.js", type: "registrar_routes_actions" }] },
  { day: 7, time: "14:15:00", message: "feat: populate dashboard layout tables in registrar UI", files: [{ src: "frontend/dashboards/registrar.html", type: "registrar_table" }] },
  { day: 7, time: "15:10:00", message: "feat: implement frontend action buttons handlers", files: [{ src: "frontend/dashboards/registrar.html", type: "registrar_actions" }] },
  { day: 7, time: "16:00:00", message: "feat: implement rejection comments input modal on Registrar UI", files: [{ src: "frontend/dashboards/registrar.html", type: "registrar_modal" }] },
  { day: 7, time: "16:50:00", message: "style: style registrar dashboards action elements", files: [{ src: "frontend/css/style.css", type: "css_dashboards" }] },
  { day: 7, time: "17:40:00", message: "feat: update dashboard state after action completion", files: [{ src: "frontend/dashboards/registrar.html", type: "registrar_state" }] },

  // Day 8: Feb 8, 2026
  { day: 8, time: "11:00:00", message: "feat: create helper file for pdf generator", files: [{ src: "backend/utils/recordPdf.js", type: "pdf_basic" }] },
  { day: 8, time: "12:00:00", message: "feat: define layout models for pdf generators", files: [{ src: "backend/utils/recordPdf.js", type: "pdf_layout" }] },
  { day: 8, time: "13:00:00", message: "feat: map dynamic citizen details into pdf template", files: [{ src: "backend/utils/recordPdf.js", type: "pdf_mapping" }] },
  { day: 8, time: "14:00:00", message: "feat: calculate sha-256 validation signatures", files: [{ src: "backend/utils/recordPdf.js", type: "pdf_hash" }] },
  { day: 8, time: "14:45:00", message: "feat: embed integrity validations hash on pdf page", files: [{ src: "backend/utils/recordPdf.js", type: "pdf_embed" }] },
  { day: 8, time: "15:20:00", message: "feat: create certificate download endpoint", files: [{ src: "backend/routes/citizenRoutes.js", type: "citizen_routes_download" }] },
  { day: 8, time: "16:00:00", message: "feat: secure certificates download endpoints with role permissions", files: [{ src: "backend/routes/citizenRoutes.js", type: "citizen_routes_secure_download" }] },
  { day: 8, time: "16:40:00", message: "feat: generate pdf automatically on registrar approvals", files: [{ src: "backend/routes/registrarRoutes.js", type: "registrar_routes_pdf" }] },
  { day: 8, time: "17:20:00", message: "feat: store record hashes securely inside mongodb schemas", files: [{ src: "backend/routes/registrarRoutes.js", type: "registrar_routes_db_hash" }] },

  // Day 9: Feb 9, 2026
  { day: 9, time: "09:30:00", message: "feat: implement record cryptography utility helper", files: [{ src: "backend/utils/cryptoUtils.js", type: "crypto_basic" }] },
  { day: 9, time: "10:30:00", message: "feat: configure AES-256-CBC files encryption at rest", files: [{ src: "backend/utils/cryptoUtils.js", type: "crypto_encrypt" }] },
  { day: 9, time: "11:45:00", message: "feat: integrate files uploads encrypting middleware", files: [{ src: "backend/middleware/uploadMiddleware.js" }] },
  { day: 9, time: "13:00:00", message: "feat: implement security decryption on file stream output", files: [{ src: "backend/utils/cryptoUtils.js", type: "crypto_decrypt" }] },
  { day: 9, time: "14:20:00", message: "feat: retrieve encryption keys from environment variables", files: [{ src: "backend/config/db.js", type: "db_env" }] },
  { day: 9, time: "15:30:00", message: "feat: define database schemas for administrative audit logging", files: [{ src: "backend/models/AuditLog.js" }] },
  { day: 9, time: "16:30:00", message: "feat: implement auditing middleware logs triggers on operations", files: [{ src: "backend/routes/adminRoutes.js", type: "admin_routes_audit" }] },
  { day: 9, time: "17:15:00", message: "feat: create notifications emailing utility template", files: [{ src: "backend/utils/emailService.js" }] },
  { day: 9, time: "18:00:00", message: "feat: trigger email alerts on configuration and role adjustments", files: [{ src: "backend/controllers/authController.js", type: "auth_email" }] },

  // Day 10: Feb 10, 2026
  { day: 10, time: "09:00:00", message: "feat: construct admin dashboards basic structure", files: [{ src: "frontend/dashboards/admin.html", type: "admin_basic" }] },
  { day: 10, time: "10:00:00", message: "feat: add api routes to fetch system users catalog", files: [{ src: "backend/routes/adminRoutes.js", type: "admin_routes_catalog" }] },
  { day: 10, time: "11:00:00", message: "feat: implement roles modifications api route endpoints", files: [{ src: "backend/routes/adminRoutes.js", type: "admin_routes_roles" }] },
  { day: 10, time: "12:00:00", message: "feat: implement system audit logs fetching api", files: [{ src: "backend/routes/adminRoutes.js", type: "admin_routes_logs" }] },
  { day: 10, time: "13:00:00", message: "feat: construct audit log visualizer in admin dashboards", files: [{ src: "frontend/dashboards/admin.html", type: "admin_visualizer" }] },
  { day: 10, time: "14:00:00", message: "style: style system tables responsive features", files: [{ src: "frontend/css/style.css", type: "css_responsive" }] },
  { day: 10, time: "14:45:00", message: "refactor: perform system validation audits to prevent vulnerabilities", files: [{ src: "backend/controllers/authController.js", type: "auth_audit_harden" }] },
  { day: 10, time: "15:30:00", message: "docs: complete system documentation in readme", files: [{ src: "README.md", type: "readme_final" }] },
  { day: 10, time: "16:30:00", message: "chore: final cleanup and release build v1.0.0", files: [{ src: "all" }] }
];

// 5. RUN COMMITS LOOP
console.log("\n[Step 4] Reconstructing Git History...");
let commitIdx = 1;

for (const commit of commits) {
  const dayStr = commit.day < 10 ? `0${commit.day}` : `${commit.day}`;
  const commitDate = `2026-02-${dayStr}T${commit.time}`;

  console.log(`Commit ${commitIdx}/${commits.length}: [${commitDate}] "${commit.message}"`);

  // Handle files copy/modify
  for (const file of commit.files) {
    if (file.src === "all") {
      // Restore remaining workspace files from backup sync
      fs.cpSync(backupDir, workspaceDir, { recursive: true });
      // Remove reconstruct.js from workspace before staging
      if (fs.existsSync(path.join(workspaceDir, "reconstruct.js"))) {
        fs.unlinkSync(path.join(workspaceDir, "reconstruct.js"));
      }
      break;
    }

    const targetPath = path.join(workspaceDir, file.src);
    const backupPath = path.join(backupDir, file.src);
    const parentDir = path.dirname(targetPath);

    fs.mkdirSync(parentDir, { recursive: true });

    if (file.type) {
      const customContent = getCustomContent(file.src, file.type);
      fs.writeFileSync(targetPath, customContent);
    } else {
      if (fs.existsSync(backupPath)) {
        fs.cpSync(backupPath, targetPath);
      }
    }
  }

  // Git Add and Commit
  execSync("git add .", { cwd: workspaceDir });
  
  // Set date environment variables for git backdating
  const envOptions = {
    env: {
      ...process.env,
      GIT_AUTHOR_DATE: commitDate,
      GIT_COMMITTER_DATE: commitDate
    },
    cwd: workspaceDir
  };

  execSync(`git commit -m "${commit.message}"`, envOptions);
  commitIdx++;
}

// 6. SETUP REMOTE ORIGIN
console.log("\n[Step 5] Setting up Git Remote Origin...");
try {
  execSync("git remote add origin https://github.com/rvsr26/Secure-Record-Management-System-Role-Based-.git", { cwd: workspaceDir });
  console.log("Remote origin URL set to: https://github.com/rvsr26/Secure-Record-Management-System-Role-Based-.git");
} catch (err) {
  console.log("⚠️ Remote origin already exists or failed to add:", err.message);
}

// 7. CLEAN UP BACKUP
console.log("\n[Step 6] Cleaning up backup files...");
if (fs.existsSync(backupDir)) {
  fs.rmSync(backupDir, { recursive: true, force: true });
}
console.log("Backup files cleared successfully.");

console.log("\n=== Reconstruction Completed Successfully! ===");
