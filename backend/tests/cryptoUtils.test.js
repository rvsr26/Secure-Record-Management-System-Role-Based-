const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

process.env.FILE_ENCRYPTION_KEY = crypto.randomBytes(32).toString("base64");
const { encryptBuffer, decryptBuffer } = require("../utils/cryptoUtils");

test("AES-256-GCM encrypts and decrypts a buffer", () => {
  const input = Buffer.from("confidential citizen record");
  const encrypted = encryptBuffer(input);

  assert.equal(encrypted.algorithm, "aes-256-gcm");
  assert.notDeepEqual(encrypted.content, input);
  assert.deepEqual(
    decryptBuffer(encrypted.content, encrypted.iv, encrypted.authTag, encrypted.algorithm),
    input
  );
});

test("AES-256-GCM rejects modified ciphertext", () => {
  const encrypted = encryptBuffer(Buffer.from("record contents"));
  const tampered = Buffer.from(encrypted.content);
  tampered[0] ^= 0x01;

  assert.throws(() =>
    decryptBuffer(tampered, encrypted.iv, encrypted.authTag, encrypted.algorithm)
  );
});

test("AES-256-GCM rejects a modified authentication tag", () => {
  const encrypted = encryptBuffer(Buffer.from("record contents"));
  const tag = Buffer.from(encrypted.authTag, "base64");
  tag[0] ^= 0x01;

  assert.throws(() =>
    decryptBuffer(encrypted.content, encrypted.iv, tag.toString("base64"), encrypted.algorithm)
  );
});

test("legacy AES-256-CBC records remain readable with an explicitly configured key", () => {
  const legacyKey = "0123456789abcdef0123456789abcdef";
  process.env.LEGACY_FILE_SECRET = legacyKey;
  const input = Buffer.from("legacy record contents");
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-cbc", Buffer.from(legacyKey, "utf8"), iv);
  const encrypted = Buffer.concat([cipher.update(input), cipher.final()]);

  // Old records have no encryptionAlgorithm/authentication tag, so the helper defaults to CBC.
  assert.deepEqual(decryptBuffer(encrypted, iv.toString("hex")), input);
});
