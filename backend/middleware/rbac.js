// RBAC: Standardized 403 authorization formats
const mongoose = require("mongoose");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");

/*
|--------------------------------------------------------------------------
| ROLE-BASED ACCESS CONTROL (RBAC)
|--------------------------------------------------------------------------
| Usage: 
|   rbac()                -> Allows ANY logged-in user (Auth only)
|   rbac(["Admin"])       -> Allows ONLY Admins
|   rbac(["Admin", "Mod"]) -> Allows Admins OR Mods
|--------------------------------------------------------------------------
*/
module.exports = (roles = []) => {
  return async (req, res, next) => {
    try {
      // Node.js automatically lowercases headers
      const userId = req.headers.userid;

      /* ================= AUTH CHECK ================= */
      if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(401).json({ message: "Unauthorized: Invalid ID" });
      }

      const user = await User.findById(userId);

      if (!user) {
        return res.status(401).json({ message: "Unauthorized: User not found" });
      }

      /* ================= ACCOUNT STATUS ================= */
      if (user.disabled) {
        await AuditLog.create({
          username: user.username,
          action: "ACCESS_BLOCKED",
          details: "Account disabled"
        });
        return res.status(403).json({ message: "Account disabled" });
      }

      /* ================= ROLE CHECK (FIXED) ================= */
      // Only check roles if the route actually requires specific ones.
      // If roles array is empty, we allow any valid user.
      if (roles.length > 0 && !roles.includes(user.role)) {
        await AuditLog.create({
          username: user.username,
          action: "ACCESS_DENIED",
          details: `User Role: ${user.role} | Required: ${roles.join(", ")}`
        });

        return res.status(403).json({ message: "Access denied" });
      }

      /* ================= SUCCESS ================= */
      req.user = user;
      next();

    } catch (err) {
      console.error("RBAC Middleware Error:", err);
      return res.status(500).json({ message: "Authorization failed" });
    }
  };
};