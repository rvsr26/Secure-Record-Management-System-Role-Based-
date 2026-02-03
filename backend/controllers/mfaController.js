const speakeasy = require("speakeasy");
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
};