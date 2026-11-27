const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const AppError = require("../utils/AppError");

const BASE_UPLOAD_DIR = path.resolve(
  process.env.RESUME_UPLOAD_DIR || path.join(__dirname, "../uploads/resumes")
);

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_EXTENSIONS = new Set([".pdf", ".doc", ".docx"]);

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/octet-stream"
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    try {
      const userId = String(req.user?.id || "anonymous");
      const userDir = path.join(BASE_UPLOAD_DIR, userId);
      fs.mkdirSync(userDir, { recursive: true });
      cb(null, userDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safeName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    cb(null, safeName);
  }
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const mime = String(file.mimetype || "").toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(mime)) {
    return cb(
      new AppError("Only PDF, DOC, and DOCX resume files are allowed", 400),
      false
    );
  }

  cb(null, true);
};

const multerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1
  }
});

const uploadResumeFile = (req, res, next) => {
  multerUpload.single("file")(req, res, (err) => {
    if (!err) {
      return next();
    }

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return next(new AppError("Resume file size must be 5 MB or smaller", 400));
      }
      return next(new AppError(err.message || "File upload error", 400));
    }

    return next(err);
  });
};

module.exports = {
  uploadResumeFile,
  BASE_UPLOAD_DIR,
  MAX_FILE_SIZE
};
