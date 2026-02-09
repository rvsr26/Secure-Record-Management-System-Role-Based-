const crypto = require("crypto");

// 🔑 MASTER KEY (In production, put this in .env)
// Must be exactly 32 characters for AES-256
const ALGORITHM = 'aes-256-cbc';
// This key encrypts your files. If you lose it, you lose the files!
const SECRET_KEY = process.env.FILE_SECRET || "12345678901234567890123456789012"; 

/*
|--------------------------------------------------------------------------
| 1. Encrypt Buffer (Used during Upload)
|--------------------------------------------------------------------------
*/
exports.encryptBuffer = (buffer) => {
  const iv = crypto.randomBytes(16); // Generate random Initialization Vector
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(SECRET_KEY), iv);
  
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  
  return {
    iv: iv.toString('hex'), // We need to store this IV in the database
    content: encrypted
  };
};

/*
|--------------------------------------------------------------------------
| 2. Decrypt Buffer (Used during Download)
|--------------------------------------------------------------------------
*/
exports.decryptBuffer = (encryptedBuffer, ivHex) => {
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(SECRET_KEY), iv);
  
  const decrypted = Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
  return decrypted;
};

/*
|--------------------------------------------------------------------------
| 3. Generate Hash (Digital Signature for Integrity)
|--------------------------------------------------------------------------
*/
exports.generateFileHash = (buffer) => {
  return crypto.createHash('sha256').update(buffer).digest('hex');
};