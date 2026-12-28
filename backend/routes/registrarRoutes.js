const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib'); // 📦 PDF Generation

// Middleware
const rbac = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

// Models
const User = require("../models/User");
const Request = require("../models/Request");
const Record = require("../models/Record");
const AuditLog = require("../models/AuditLog");

// Utils
const { encryptBuffer, generateFileHash } = require("../utils/cryptoUtils");

/*
|--------------------------------------------------------------------------
| 1. VIEW ALL REQUESTS (WITH BASE64 DECODING)
|--------------------------------------------------------------------------
*/
router.get("/requests", rbac(["Registrar"]), async (req, res) => {
  try {
    const requests = await Request.find().sort({ status: 1, createdAt: 1 });

    // 🔓 DECODE: Convert Base64 details back to readable text for the Dashboard
    const decodedRequests = requests.map(req => {
      const doc = req.toObject();
      try {
        // "TWVk..." -> "Medical Record"
        doc.details = Buffer.from(doc.details || "", 'base64').toString('utf-8');
      } catch (e) {
        // Fallback if not encoded
        doc.details = req.details; 
      }
      return doc;
    });

    res.json(decodedRequests);
  } catch (err) {
    console.error("Fetch Requests Error:", err);
    res.status(500).json({ message: "Failed to load requests" });
  }
});

/*
|--------------------------------------------------------------------------
| 2. APPROVE REQUEST (FILL TEMPLATE + ENCODE REF + SIGN + ENCRYPT)
|--------------------------------------------------------------------------
*/
router.post("/approve", rbac(["Registrar"]), async (req, res) => {
  try {
    const { requestId } = req.body;

    // 1. Fetch & Validate Request
    const request = await Request.findById(requestId);
    if (!request) return res.status(404).json({ message: "Request not found" });

    if (request.status !== "Pending") {
      return res.status(400).json({ message: "Request already processed" });
    }

    // 🛡️ Data Sanitization & Decoding
    const safeType = (request.recordType || "General Record").toUpperCase();
    const safeName = request.recordName || request.username;
    
    // Decode the details for PDF usage (if needed)
    let safeDetails = "";
    try {
        safeDetails = Buffer.from(request.details || "", 'base64').toString('utf-8');
    } catch (e) {
        safeDetails = request.details || "";
    }

    // 2. LOAD PDF TEMPLATE (OR CREATE NEW)
    let pdfDoc;
    const templatePath = path.join(__dirname, "../templates/certificate_base.pdf");

    if (fs.existsSync(templatePath)) {
        const existingPdfBytes = fs.readFileSync(templatePath);
        pdfDoc = await PDFDocument.load(existingPdfBytes);
    } else {
        console.warn("⚠️ Template not found. Creating blank PDF.");
        pdfDoc = await PDFDocument.create();
        pdfDoc.addPage([600, 450]); 
    }
    
    // Embed Fonts
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

    // Get First Page
    const pages = pdfDoc.getPages();
    const page = pages[0];

    // 3. DRAW TEXT ONTO PDF
    // Name
    page.drawText(safeName, { 
        x: 180, y: 280, size: 24, font: fontBold, color: rgb(0.1, 0.1, 0.1) 
    });

    // Course / Record Type
    page.drawText(safeType, { 
        x: 180, y: 230, size: 18, font: fontRegular 
    });

    // Date
    const issueDate = new Date().toLocaleDateString();
    page.drawText(issueDate, { 
        x: 450, y: 120, size: 12, font: fontRegular 
    });

    // Signature (Registrar Name)
    page.drawText(`Signed by: ${req.user.username}`, { 
        x: 100, y: 120, size: 12, font: fontBold, color: rgb(0, 0, 0.6) 
    });

    // 🛡️ ENCODING REQUIREMENT: Add Base64 Tracking Reference
    // We encode the Mongo ID to look like a secure tracking code
    const trackingCode = Buffer.from(request._id.toString()).toString('base64');
    
    page.drawText(`REF: ${trackingCode}`, { 
        x: 450, y: 400, size: 10, font: fontRegular, color: rgb(0.3, 0.3, 0.3) 
    });

    // 4. DIGITAL INTEGRITY HASH (Visible on PDF)
    const dataString = JSON.stringify({ id: request._id, name: safeName, date: issueDate });
    const digitalSignature = generateFileHash(Buffer.from(dataString));
    
    page.drawText(`DIGITAL HASH: ${digitalSignature}`, { 
        x: 50, y: 30, size: 8, font: fontRegular, color: rgb(0.5, 0.5, 0.5) 
    });

    // 5. ENCRYPT PDF (AES-256)
    // Password Protect (Name + DOB) -> Encrypt File Buffer
    // Note: If pdf-lib is updated, this locks the PDF viewing
    const userPassword = `${request.username}${request.dob || "2000-01-01"}`;
    if (typeof pdfDoc.encrypt === 'function') {
        pdfDoc.encrypt({
            userPassword: userPassword,
            ownerPassword: process.env.PDF_OWNER || "admin_secret",
            permissions: { printing: true, modifying: false, copying: false }
        });
    }

    const pdfBytes = await pdfDoc.save();
    const { algorithm, iv, authTag, content } = encryptBuffer(Buffer.from(pdfBytes));

    // 6. SAVE ENCRYPTED FILE TO DISK
    const filename = `CERT-${Date.now()}-${request._id}.enc`;
    const uploadPath = path.join(__dirname, "../uploads/records", filename);

    if (!fs.existsSync(path.dirname(uploadPath))) fs.mkdirSync(path.dirname(uploadPath), { recursive: true });
    fs.writeFileSync(uploadPath, content);

    // 7. SAVE RECORD TO DB
    await Record.create({
      userId: request.userId,
      type: safeType,
      filename: filename,
      originalName: `${safeType.replace(/\s/g, '_')}_${request.username}.pdf`,
      mimeType: "application/pdf",
      encryptionAlgorithm: algorithm,
      encryptionIV: iv,
      encryptionAuthTag: authTag,
      fileHash: digitalSignature, 
      status: "Verified"
    });

    // 8. UPDATE REQUEST STATUS
    request.status = "Approved";
    request.processedBy = req.user.username;
    request.processedAt = new Date();
    await request.save();

    await AuditLog.create({
      username: req.user.username,
      action: "REQUEST_APPROVED",
      details: `Generated PDF for ${request.username} (Ref: ${trackingCode})`
    });

    res.json({ message: "Request Approved & Secure PDF Generated" });

  } catch (err) {
    console.error("Approve Error:", err);
    res.status(500).json({ message: "Approval Failed: " + err.message });
  }
});

/*
|--------------------------------------------------------------------------
| 3. REJECT REQUEST
|--------------------------------------------------------------------------
*/
router.post("/reject", rbac(["Registrar"]), async (req, res) => {
  try {
    const { requestId } = req.body;
    const request = await Request.findById(requestId);

    if (!request) return res.status(404).json({ message: "Request not found" });

    request.status = "Rejected";
    request.processedBy = req.user.username;
    request.processedAt = new Date();
    await request.save();

    await AuditLog.create({
      username: req.user.username,
      action: "REQUEST_REJECTED",
      details: `ID: ${requestId}`
    });

    res.json({ message: "Request rejected" });
  } catch (err) {
    res.status(500).json({ message: "Reject failed" });
  }
});

/*
|--------------------------------------------------------------------------
| 4. MANUAL UPLOAD (ENCRYPTED)
|--------------------------------------------------------------------------
*/
router.post("/upload-record", rbac(["Registrar"]), upload.single("file"), async (req, res) => {
  try {
    const { username, type } = req.body;

    if (!req.file) return res.status(400).json({ message: "No file uploaded" });
    
    // Validate User Exists
    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ message: "Citizen not found" });

    // 1. Digital Signature
    const fileHash = generateFileHash(req.file.buffer);

    // 2. Encryption
    const { algorithm, iv, authTag, content } = encryptBuffer(req.file.buffer);

    // 3. Save Encrypted Blob
    const filename = `UPLOAD-${Date.now()}.enc`;
    const uploadPath = path.join(__dirname, "../uploads/records", filename);

    if (!fs.existsSync(path.dirname(uploadPath))) fs.mkdirSync(path.dirname(uploadPath), { recursive: true });
    fs.writeFileSync(uploadPath, content);

    // 4. Create DB Entry
    await Record.create({
      userId: user._id,
      type: type,
      filename: filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      encryptionAlgorithm: algorithm,
      encryptionIV: iv,
      encryptionAuthTag: authTag,
      fileHash: fileHash,
      status: "Verified"
    });

    await AuditLog.create({
      username: req.user.username,
      action: "MANUAL_RECORD_UPLOAD",
      details: `Uploaded ${type} for ${username}`
    });

    res.json({ message: "Record encrypted and uploaded successfully" });

  } catch (err) {
    console.error("Upload Error:", err);
    res.status(500).json({ message: "Upload failed: " + err.message });
  }
});

module.exports = router;