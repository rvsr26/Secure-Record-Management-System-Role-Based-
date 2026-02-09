const crypto = require("crypto");
exports.encrypt = (data) => {
  const cipher = crypto.createCipheriv("aes-256-cbc", Buffer.alloc(32), Buffer.alloc(16));
  return Buffer.concat([cipher.update(data), cipher.final()]);
};
exports.decrypt = (data) => data;