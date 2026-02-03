const speakeasy = require("speakeasy");
exports.setupMfa = async (req, res) => {
  const secret = speakeasy.generateSecret({ name: "SecureRecordSystem" });
  res.json({ secret: secret.base32 });
};