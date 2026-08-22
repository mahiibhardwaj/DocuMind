require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const { extractTextFromPDF } = require("./services/pdfService");
const { extractTextFromImage } = require("./services/ocrService");
const { cleanText } = require("./services/textService");
const { generateSummary } = require("./services/geminiService");

const app = express();

// ===============================
// Middleware
// ===============================

app.use(cors());
app.use(express.json());

// ===============================
// Upload Directory
// ===============================

const uploadDirectory = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

console.log("Upload directory:", uploadDirectory);

// ===============================
// Multer Configuration
// ===============================

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

// ===============================
// File Validation
// ===============================

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/jpg",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only PDF and image files are allowed."), false);
  }
};

// ===============================
// Multer Setup
// ===============================

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

// ===============================
// Test Route
// ===============================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Document Summary Assistant API is running",
  });
});

// ===============================
// Document Upload + Processing
// ===============================

app.post("/api/summarize", upload.single("document"), async (req, res) => {
  try {
    // -------------------------------
    // Check uploaded file
    // -------------------------------

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a document.",
      });
    }

    // -------------------------------
    // Verify uploaded file
    // -------------------------------

    console.log("=================================");
    console.log("FILE RECEIVED");
    console.log("=================================");

    console.log("Original name:", req.file.originalname);
    console.log("MIME type:", req.file.mimetype);
    console.log("Size:", req.file.size);
    console.log("Multer path:", req.file.path);
    console.log("Filename:", req.file.filename);

    const filePath = path.join(
      uploadDirectory,
      req.file.filename
    );

    console.log("Absolute file path:", filePath);

    const fileExists = fs.existsSync(filePath);

    console.log("File exists:", fileExists);

    if (!fileExists) {
      return res.status(500).json({
        success: false,
        message: "Uploaded file could not be found on the server.",
      });
    }

    // -------------------------------
    // Get summary length
    // -------------------------------

    const summaryLength = req.body.summaryLength || "medium";

    const allowedLengths = ["short", "medium", "long"];

    if (!allowedLengths.includes(summaryLength)) {
      return res.status(400).json({
        success: false,
        message: "Invalid summary length.",
      });
    }

    // ===============================
    // DOCUMENT PROCESSING
    // ===============================

    let extractedText = "";

    // -------------------------------
    // PDF
    // -------------------------------

    if (req.file.mimetype === "application/pdf") {
      console.log("Processing PDF...");

      extractedText = await extractTextFromPDF(filePath);

      console.log("PDF text extracted successfully.");
    }

    // -------------------------------
    // Images
    // -------------------------------

    else if (
      req.file.mimetype === "image/png" ||
      req.file.mimetype === "image/jpeg" ||
      req.file.mimetype === "image/jpg"
    ) {
      console.log("Processing image with OCR...");

      extractedText = await extractTextFromImage(filePath);

      console.log("Image text extracted successfully.");
    }

    // -------------------------------
    // Unsupported type
    // -------------------------------

    else {
      return res.status(400).json({
        success: false,
        message: "Unsupported document type.",
      });
    }

    // ===============================
    // Check extracted text
    // ===============================

    if (!extractedText || !extractedText.trim()) {
      return res.status(400).json({
        success: false,
        message: "No readable text found in this document.",
      });
    }

    // ===============================
    // Clean Text
    // ===============================

    const cleanedText = cleanText(extractedText);

    console.log("Text cleaned successfully.");
    console.log("Original characters:", extractedText.length);
    console.log("Cleaned characters:", cleanedText.length);

    // ===============================
    // Check text length
    // ===============================

    if (cleanedText.length < 20) {
      return res.status(400).json({
        success: false,
        message: "The document does not contain enough readable text.",
      });
    }

    // ===============================
    // Gemini Summary Generation
    // ===============================

    console.log("Sending text to Gemini...");

    const summary = await generateSummary(
      cleanedText,
      summaryLength
    );

    console.log("Summary generated successfully.");

    // ===============================
    // Success Response
    // ===============================

    return res.status(200).json({
      success: true,

      message: "Document processed successfully.",

      file: {
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
      },

      summaryLength,

      text: cleanedText,

      summary: summary.summary,

      keyPoints: summary.keyPoints,

      improvementSuggestions:
        summary.improvementSuggestions,
    });
  } catch (error) {
    console.error("=================================");
    console.error("FULL ERROR");
    console.error("=================================");
    console.error(error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to process document.",
    });
  }
});

// ===============================
// Error Handler
// ===============================

app.use((err, req, res, next) => {
  console.error("SERVER ERROR:", err);

  // -------------------------------
  // Multer errors
  // -------------------------------

  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        success: false,
        message: "File size must be less than 10 MB.",
      });
    }

    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  // -------------------------------
  // Other errors
  // -------------------------------

  if (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  next();
});

// ===============================
// Start Server
// ===============================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});