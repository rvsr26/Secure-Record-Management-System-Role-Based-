const crypto = require("crypto");

const GCM_ALGORITHM = "aes-256-gcm";
const CBC_ALGORITHM = "aes-256-cbc";
const GCM_KEY_BYTES = 32;
const GCM_IV_BYTES = 12;
const GCM_TAG_BYTES = 16;
const CBC_IV_BYTES = 16;

function decodeBase64Key(value, name, requiredBytes = GCM_KEY_BYTES) {
  if (!value) {
    throw new Error(`${name} must be configured; refusing to use a hard-coded key`);
  }
  const key = Buffer.from(value, "base64");
  if (key.length !== requiredBytes || key.toString("base64").replace(/=+$/, "") !== value.replace(/=+$/, "")) {
    throw new Error(`${name} must be a base64-encoded ${requiredBytes}-byte key`);
  }
  return key;
}

function getEncryptionKey() {
  return decodeBase64Key(process.env.FILE_ENCRYPTION_KEY, "FILE_ENCRYPTION_KEY");
}

function getLegacyKey() {
  // Existing AES-CBC records need the exact pre-migration 32-byte key.
  // Configure it temporarily as LEGACY_FILE_SECRET; do not reuse it for new writes.
  const value = process.env.LEGACY_FILE_SECRET || process.env.FILE_SECRET;
  if (!value || Buffer.byteLength(value, "utf8") !== GCM_KEY_BYTES) {
    throw new Error("Legacy AES-CBC record: configure the original 32-byte LEGACY_FILE_SECRET to decrypt this record");
  }
  return Buffer.from(value, "utf8");
}

exports.encryptBuffer = (buffer) => {
  if (!Buffer.isBuffer(buffer)) throw new TypeError("encryptBuffer expects a Buffer");
  const iv = crypto.randomBytes(GCM_IV_BYTES);
  const cipher = crypto.createCipheriv(GCM_ALGORITHM, getEncryptionKey(), iv);
  const content = Buffer.concat([cipher.update(buffer), cipher.final()]);
  return {
    algorithm: GCM_ALGORITHM,
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
    content,
  };
};

/**
 * Decrypts newly written AES-GCM records and legacy AES-CBC records.
 * Records without encryptionAlgorithm are treated as legacy CBC for migration.
 */
exports.decryptBuffer = (encryptedBuffer, ivValue, authTagValue, algorithm = CBC_ALGORITHM) => {
  if (!Buffer.isBuffer(encryptedBuffer)) throw new TypeError("decryptBuffer expects a Buffer");

  if (algorithm === GCM_ALGORITHM) {
    const iv = Buffer.from(ivValue || "", "base64");
    const authTag = Buffer.from(authTagValue || "", "base64");
    if (iv.length !== GCM_IV_BYTES || authTag.length !== GCM_TAG_BYTES) {
      throw new Error("Invalid AES-GCM IV or authentication tag");
    }
    const decipher = crypto.createDecipheriv(GCM_ALGORITHM, getEncryptionKey(), iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
  }

  if (algorithm !== CBC_ALGORITHM) {
    throw new Error(`Unsupported record encryption algorithm: ${algorithm}`);
  }
  const iv = Buffer.from(ivValue || "", "hex");
  if (iv.length !== CBC_IV_BYTES) throw new Error("Invalid legacy AES-CBC IV");
  const decipher = crypto.createDecipheriv(CBC_ALGORITHM, getLegacyKey(), iv);
  return Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
};

// SHA-256 is an unkeyed checksum, not a digital signature or authenticity proof.
exports.generateFileHash = (buffer) =>
  crypto.createHash("sha256").update(buffer).digest("hex");

// HMAC is available for future server-side authenticity checks; use a key distinct
// from FILE_ENCRYPTION_KEY and keep it outside source control.
exports.generateFileHmac = (buffer) => {
  const key = decodeBase64Key(process.env.FILE_INTEGRITY_HMAC_KEY, "FILE_INTEGRITY_HMAC_KEY");
  return crypto.createHmac("sha256", key).update(buffer).digest("hex");
};

exports.verifyFileHmac = (buffer, expectedHex) => {
  const actual = Buffer.from(exports.generateFileHmac(buffer), "hex");
  const expected = Buffer.from(expectedHex || "", "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
};
