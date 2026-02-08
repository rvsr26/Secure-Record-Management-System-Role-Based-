const PDFDocument = require("pdfkit");

/**
 * Generate Official Citizen Record PDF
 * @param {Response} res - Express response object
 * @param {Object} record - Record document from MongoDB
 * @param {Object} user - User document (Citizen)
 */
module.exports = function generateRecordPDF(res, record, user) {
  try {
    const doc = new PDFDocument({
      margin: 50,
      size: "A4",
      bufferPages: true, // Allows us to go back and add page numbers if needed
      info: {
        Title: `Record_${record._id}`,
        Author: "Secure RBAC System",
        Subject: "Official Government Record",
      }
    });

    // 1. Handle Stream Errors (Prevents Node crash on pipe failure)
    doc.on("error", (err) => {
      console.error("PDF Stream Error:", err);
      if (!res.headersSent) {
        res.status(500).json({ message: "PDF generation failed" });
      }
    });

    // 2. Set Response Headers
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=Certificate_${record._id}.pdf`
    );

    // Pipe PDF to Response
    doc.pipe(res);

    /* ================= WATERMARK ================= */
    // Add a faint background watermark for security
    doc.save();
    doc
      .fontSize(60)
      .fillColor("gray")
      .opacity(0.1)
      .rotate(-45, { origin: [300, 300] })
      .text("OFFICIAL RECORD", 50, 300, { align: "center", width: 500 });
    doc.restore();

    /* ================= HEADER ================= */
    doc
      .fontSize(24)
      .fillColor("#2c3e50") // Dark Blue-Gray
      .text("Government Record Certificate", {
        align: "center",
        underline: false
      })
      .moveDown(0.5);

    // Draw a horizontal line
    doc
      .moveTo(50, doc.y)
      .lineTo(550, doc.y)
      .strokeColor("#2c3e50")
      .lineWidth(2)
      .stroke();
    
    doc.moveDown(1);

    doc
      .fontSize(10)
      .fillColor("gray")
      .text(`Generated via Secure MFA + RBAC System`, {
        align: "center"
      })
      .moveDown(2);

    /* ================= RECORD DETAILS ================= */
    doc.fillColor("black").fontSize(12);

    // Helper to print fields cleanly
    const printField = (label, value) => {
      doc
        .font("Helvetica-Bold")
        .text(`${label}: `, { continued: true })
        .font("Helvetica")
        .text(value || "N/A")
        .moveDown(0.5);
    };

    printField("Record ID", record._id.toString());
    printField("Citizen Name", user.username);
    printField("Record Type", record.type);
    printField("File Name", record.fileName); // Added File Name
    printField("Status", record.status);
    printField("Description", record.description || "No description provided");
    
    doc.moveDown(1);
    
    printField("Issued By", record.issuedBy);
    printField("Issued Date", new Date(record.createdAt).toLocaleString());

    doc.moveDown(3);

    /* ================= DECLARATION BOX ================= */
    doc
      .rect(50, doc.y, 500, 60) // x, y, width, height
      .fillAndStroke("#f9f9f9", "#cccccc");

    doc.fillColor("black").moveUp(3.5); // Move cursor back up into the box

    doc
      .fontSize(10)
      .text(
        "CERTIFICATION: This document certifies that the record described above " +
        "has been verified and lodged within the secure government database. " +
        "Any alteration to this document invalidates its authenticity.",
        60, // slight indentation inside box
        doc.y, 
        { align: "justify", width: 480 }
      );

    doc.moveDown(4);

    /* ================= SIGNATURE ================= */
    const signY = doc.y;
    
    doc
      .lineWidth(1)
      .moveTo(400, signY)
      .lineTo(550, signY)
      .strokeColor("black")
      .stroke();

    doc
      .fontSize(12)
      .text("Authorized Signatory", 400, signY + 5, {
        align: "center",
        width: 150
      });

    doc
      .fontSize(10)
      .fillColor("gray")
      .text("Registrar Office", 400, signY + 20, {
        align: "center",
        width: 150
      });

    /* ================= FOOTER ================= */
    const footerText = "System Generated | ID: " + record._id;
    
    doc
      .fontSize(8)
      .fillColor("gray")
      .text(footerText, 50, doc.page.height - 40, {
        align: "center",
        width: 500
      });

    // Finalize PDF
    doc.end();

  } catch (err) {
    console.error("PDF GENERATION ERROR:", err);
    if (!res.headersSent) {
      res.status(500).json({ message: "Failed to generate PDF" });
    }
  }
};