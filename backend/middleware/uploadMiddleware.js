const multer = require("multer");

/* =========================================================
| 1. STORAGE CONFIG (MEMORY)
========================================================= */
// We use memoryStorage() so we can access 'req.file.buffer'.
// This allows us to ENCRYPT the file buffer in the Controller
// before writing it to the disk.
const storage = multer.memoryStorage();

/* =========================================================
| 2. FILE FILTER (SECURITY)
========================================================= */
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    "application/pdf", 
    "image/png", 
    "image/jpeg", 
    "image/jpg"
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only PDF, PNG, and JPG are allowed."), false);
  }
};

/* =========================================================
| 3. EXPORT
========================================================= */
module.exports = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // Limit to 5 MB to prevent DoS attacks
  }
});