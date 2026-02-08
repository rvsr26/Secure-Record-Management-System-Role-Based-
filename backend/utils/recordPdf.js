const crypto = require("crypto");
exports.generateRecordPdf = async (recordData) => {
  // Calculate SHA-256 hash
  const hash = crypto.createHash("sha256").update(JSON.stringify(recordData)).digest("hex");
  console.log("Hash generated: " + hash);
};